import { randomUUID } from 'node:crypto';
import { and, count, desc, eq, inArray } from 'drizzle-orm';
import { type Router } from 'express';
import { z } from 'zod';
import type { Database } from '../db/client.js';
import { analytics, cvCurrent, cvVersions, iso, media, now } from '../db/schema.js';
import { type Contract, conflict, idParam, invalid, missing, offset, ok, paginated, pagination, parse } from '../http.js';
import type { Analytics } from './analytics.js';
import { locale, text } from './content-schemas.js';
import type { Asset, MediaStore } from './media.js';

const upload = z.strictObject({ locale, version: text(60) });
const query = z.object({ ...pagination, locale: locale.optional() });
type Version = typeof cvVersions.$inferSelect;
type CvRow = { cv: Version; asset: Asset; currentId: string | null };

export function buildCv(db: Database, files: MediaStore, metrics: Analytics) {
  const select = () => db.select({ cv: cvVersions, asset: media, currentId: cvCurrent.versionId }).from(cvVersions)
    .innerJoin(media, eq(media.id, cvVersions.mediaId)).leftJoin(cvCurrent, eq(cvCurrent.locale, cvVersions.locale));
  async function views(rows: CvRow[], admin = false) {
    if (!rows.length) return [];
    const totals = await db.select({ id: analytics.entityId, total: count() }).from(analytics)
      .where(and(eq(analytics.eventType, 'cv_download'), inArray(analytics.entityId, rows.map(row => row.cv.id))))
      .groupBy(analytics.entityId);
    const counts = new Map(totals.map(row => [row.id, row.total]));
    return rows.map(({ cv, asset, currentId }) => ({
      id: cv.id, locale: cv.locale, version: cv.version, fileName: asset.fileName, fileSizeBytes: asset.sizeBytes,
      isCurrent: currentId === cv.id, downloadsCount: counts.get(cv.id) ?? 0, publishedAt: iso(cv.publishedAt),
      fileUrl: admin ? '/api/v1/admin/media/' + asset.id + '/download' : '/api/v1/cv/' + cv.locale + '/view',
      downloadUrl: currentId === cv.id ? '/api/v1/cv/' + cv.locale + '/download' : null,
      ...(admin ? { status: cv.status, mediaId: asset.id, createdAt: iso(cv.createdAt) } : {}),
    }));
  }
  async function current(lang: 'en' | 'vi') {
    const [row] = await select().where(and(eq(cvCurrent.locale, lang), eq(cvCurrent.versionId, cvVersions.id), eq(cvVersions.status, 'published')));
    if (!row) throw missing('CV');
    return row;
  }
  async function change(id: string, publish: boolean) {
    await db.transaction(async tx => {
      const [target] = await tx.select({ locale: cvVersions.locale }).from(cvVersions).where(eq(cvVersions.id, id));
      if (!target) throw missing('CV version');
      await tx.insert(cvCurrent).values({ locale: target.locale }).onDuplicateKeyUpdate({ set: { locale: target.locale } });
      const [pointer] = await tx.select().from(cvCurrent).where(eq(cvCurrent.locale, target.locale)).for('update');
      const [version] = await tx.select().from(cvVersions).where(eq(cvVersions.id, id)).for('update');
      if (!pointer || !version) throw missing('CV version');
      if (publish) {
        if (pointer.versionId === id) return;
        if (version.status === 'archived') throw conflict('Archived CV versions cannot be published. Upload a new version.');
        if (pointer.versionId) await tx.update(cvVersions).set({ status: 'archived' }).where(eq(cvVersions.id, pointer.versionId));
        await tx.update(cvVersions).set({ status: 'published', publishedAt: now() }).where(eq(cvVersions.id, id));
        await tx.update(cvCurrent).set({ versionId: id }).where(eq(cvCurrent.locale, target.locale));
      } else {
        if (pointer.versionId === id) await tx.update(cvCurrent).set({ versionId: null }).where(eq(cvCurrent.locale, target.locale));
        await tx.update(cvVersions).set({ status: 'archived' }).where(eq(cvVersions.id, id));
      }
    });
    return (await views(await select().where(eq(cvVersions.id, id)), true))[0];
  }
  function routes(pub: Router, admin: Router, contract: Contract) {
    contract.add(pub, '', 'get', '/cv/:locale', { summary: 'Read current published CV metadata' }, async (req, res) => {
      const lang = parse(locale, req.params.locale);
      ok(res, (await views([await current(lang)]))[0]);
    });
    contract.add(pub, '', 'get', '/cv/:locale/view', { summary: 'View current CV PDF online', binary: true },
      async (req, res) => files.serve(res, (await current(parse(locale, req.params.locale))).asset, true));
    contract.add(pub, '', 'get', '/cv/:locale/download', { summary: 'Download current CV PDF', binary: true },
      async (req, res) => {
        const lang = parse(locale, req.params.locale);
        const row = await current(lang);
        await files.serve(res, row.asset, false, await metrics.recordDownload(req, row.cv.id, lang));
      });
    contract.add(pub, '', 'post', '/cv/:locale/generated-download', { summary: 'Record a generated online CV download', status: 204 },
      async (req, res) => {
        const lang = parse(locale, req.params.locale);
        const record = await metrics.recordDownload(req, null, lang);
        await record?.();
        res.status(204).end();
      });
    contract.add(admin, '/admin', 'get', '/cv', { summary: 'List CV versions and recorded downloads', query, paginated: true },
      async (req, res) => {
        const q = parse(query, req.query);
        const where = q.locale ? eq(cvVersions.locale, q.locale) : undefined;
        const [rows, totals] = await Promise.all([
          select().where(where).orderBy(desc(cvVersions.createdAt), desc(cvVersions.id)).limit(q.limit).offset(offset(q)),
          db.select({ count: count() }).from(cvVersions).where(where),
        ]);
        paginated(res, await views(rows, true), totals[0]?.count ?? 0, { page: q.page, limit: q.limit });
      });
    contract.add(admin, '/admin', 'post', '/cv', { summary: 'Upload a draft PDF CV', body: upload, multipart: true, multipartOnly: true, status: 201 },
      ...files.files, async (req, res) => {
        const input = parse(upload, req.body);
        const parts = req.files as Express.Multer.File[] | undefined;
        if (parts?.length !== 1 || !parts[0]) throw invalid('Upload exactly one PDF file.');
        const asset = await files.prepare(parts[0], 'cv', 'private');
        const id = randomUUID();
        await db.transaction(async tx => {
          await tx.insert(media).values(asset);
          await tx.insert(cvVersions).values({ id, ...input, mediaId: asset.id });
        });
        ok(res, (await views(await select().where(eq(cvVersions.id, id)), true))[0], 201);
      });
    contract.add(admin, '/admin', 'post', '/cv/:id/publish', { summary: 'Atomically publish a CV version for its locale' },
      async (req, res) => ok(res, await change(idParam(req), true)));
    contract.add(admin, '/admin', 'post', '/cv/:id/archive', { summary: 'Archive a CV version' },
      async (req, res) => ok(res, await change(idParam(req), false)));
  }
  return { routes };
}
