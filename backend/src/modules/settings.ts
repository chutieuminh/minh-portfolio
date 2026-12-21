import { randomUUID } from 'node:crypto';
import { and, asc, count, eq, isNull } from 'drizzle-orm';
import { type Router } from 'express';
import { z } from 'zod';
import type { Config } from '../config.js';
import type { Database, DatabaseWriter, Transaction } from '../db/client.js';
import { projects, seo, singleton } from '../db/schema.js';
import { type Contract, idParam, invalid, missing, offset, ok, paginated, pagination, parse } from '../http.js';
import { locale, profileInput, routePath, seoInput, settingsInput } from './content-schemas.js';
import { type MediaStore, publicMediaUrl, uploadLimits } from './media.js';

export function buildSettings(db: Database, config: Config, media: MediaStore) {
  async function getSetting(key: string, reader: DatabaseWriter = db) {
    const [row] = await reader.select().from(singleton).where(eq(singleton.key, key)).limit(1);
    return row?.payload;
  }
  async function settings(reader: DatabaseWriter = db) {
    return settingsInput.parse(await getSetting('settings', reader) ?? { siteName: 'Trần Ngọc Minh' });
  }
  async function getProfile(admin = false) {
    const data = await getSetting('profile');
    if (!data) return null;
    const { avatarId, ...publicFields } = profileInput.parse(data);
    return {
      id: 'profile', ...publicFields, ...(admin ? { avatarId } : {}),
      avatarUrl: avatarId ? publicMediaUrl(avatarId) : null, websiteDomain: config.site.hostname,
    };
  }
  async function getSettings(admin = false) {
    const { logoId, faviconId, privacyRetentionDays, ...safe } = await settings();
    return {
      ...safe, domain: config.site.hostname, locales: ['en', 'vi'], analyticsEnabled: config.analytics,
      logoUrl: logoId ? publicMediaUrl(logoId) : null, faviconUrl: faviconId ? publicMediaUrl(faviconId) : null,
      maxUploadSizeMb: uploadLimits.maxSize / 1024 ** 2, allowedUploadTypes: uploadLimits.allowedMime,
      ...(admin ? { logoId, faviconId, privacyRetentionDays, telegramEnabled: Boolean(config.TELEGRAM_BOT_TOKEN),
        telegramStatus: config.TELEGRAM_BOT_TOKEN ? 'configured' : 'not_configured' } : {}),
    };
  }
  async function publicRoute(path: string) {
    const base = path.replace(/^\/(en|vi)(?=\/|$)/, '') || '/';
    if (['/', '/about', '/projects', '/experience', '/services', '/contact', '/resume'].includes(base)) return true;
    const match = base.match(/^\/projects\/([^/]+)$/);
    if (!match?.[1]) return false;
    const [project] = await db.select({ id: projects.id }).from(projects)
      .where(and(eq(projects.slug, match[1]), eq(projects.status, 'published'), isNull(projects.deletedAt))).limit(1);
    return Boolean(project);
  }
  const seoView = (row: typeof seo.$inferSelect, admin = false) => {
    const { imageId, ...rest } = seoInput.parse({ ...row.payload, route: row.route, locale: row.locale, imageId: row.imageId });
    return { ...rest, id: row.id, ...(admin ? { imageId } : {}), ogImage: imageId ? publicMediaUrl(imageId) : null };
  };
  async function saveSeo(input: z.output<typeof seoInput>, id: string, tx: Transaction) {
    const { route, locale, imageId, ...payload } = input;
    if (input.canonicalUrl && new URL(input.canonicalUrl).origin !== config.site.origin) {
      throw invalid('Canonical URL must use the website origin.');
    }
    await media.requireImage(imageId, tx);
    await tx.insert(seo).values({ id, route, locale, imageId, payload })
      .onDuplicateKeyUpdate({ set: { imageId, payload } });
    const [row] = await tx.select().from(seo).where(and(eq(seo.route, route), eq(seo.locale, locale)));
    if (!row) throw missing('SEO entry');
    return seoView(row, true);
  }
  function routes(pub: Router, admin: Router, contract: Contract) {
    const localeQuery = z.object({ locale: locale.default('en') });
    const seoQuery = z.object({ route: routePath, locale: locale.default('en') });
    contract.add(pub, '', 'get', '/profile', { summary: 'Read published owner profile', query: localeQuery },
      async (req, res) => { parse(localeQuery, req.query); ok(res, await getProfile()); });
    contract.add(admin, '/admin', 'get', '/profile', { summary: 'Read owner profile for editing' },
      async (_req, res) => ok(res, await getProfile(true)));
    contract.add(admin, '/admin', 'put', '/profile', { summary: 'Replace bilingual owner profile', body: profileInput },
      async (req, res) => {
        const input = parse(profileInput, req.body);
        await db.transaction(async tx => {
          await media.requireImage(input.avatarId, tx);
          await tx.insert(singleton).values({ key: 'profile', mediaId: input.avatarId, payload: input })
            .onDuplicateKeyUpdate({ set: { payload: input, mediaId: input.avatarId } });
        });
        ok(res, await getProfile(true));
      });
    contract.add(pub, '', 'get', '/settings', { summary: 'Read public website settings' },
      async (_req, res) => ok(res, await getSettings()));
    contract.add(admin, '/admin', 'get', '/settings', { summary: 'Read owner website settings' },
      async (_req, res) => ok(res, await getSettings(true)));
    contract.add(admin, '/admin', 'put', '/settings', { summary: 'Replace website settings', body: settingsInput },
      async (req, res) => {
        const input = parse(settingsInput, req.body);
        await db.transaction(async tx => {
          await media.requireImage(input.logoId, tx);
          await media.requireImage(input.faviconId, tx);
          await tx.insert(singleton).values([
            { key: 'settings', payload: input, mediaId: input.logoId },
          ]).onDuplicateKeyUpdate({ set: { payload: input, mediaId: input.logoId } });
          await tx.insert(singleton).values({ key: 'favicon', payload: {}, mediaId: input.faviconId })
            .onDuplicateKeyUpdate({ set: { mediaId: input.faviconId } });
        });
        ok(res, await getSettings(true));
      });
    contract.add(pub, '', 'get', '/seo', { summary: 'Read SEO for a public route', query: seoQuery },
      async (req, res) => {
        const input = parse(seoQuery, req.query);
        if (!await publicRoute(input.route)) throw missing('Page');
        const [row] = await db.select().from(seo).where(and(eq(seo.route, input.route), eq(seo.locale, input.locale)));
        ok(res, row ? seoView(row) : null);
      });
    const page = z.object(pagination);
    contract.add(admin, '/admin', 'get', '/seo', { summary: 'List SEO entries', query: page, paginated: true },
      async (req, res) => {
        const q = parse(page, req.query);
        const [rows, totals] = await Promise.all([
          db.select().from(seo).orderBy(asc(seo.route), asc(seo.locale)).limit(q.limit).offset(offset(q)),
          db.select({ count: count() }).from(seo),
        ]);
        paginated(res, rows.map(row => seoView(row, true)), totals[0]?.count ?? 0, q);
      });
    contract.add(admin, '/admin', 'put', '/seo', { summary: 'Upsert SEO by route and locale', body: seoInput },
      async (req, res) => {
        const input = parse(seoInput, req.body);
        ok(res, await db.transaction(tx => saveSeo(input, randomUUID(), tx)));
      });
    const seoBatch = z.array(seoInput).max(100);
    contract.add(admin, '/admin', 'put', '/seo/batch', { summary: 'Upsert SEO overrides atomically', body: seoBatch },
      async (req, res) => {
        const entries = parse(seoBatch, req.body);
        const data = await db.transaction(async tx => {
          const result = [];
          for (const entry of entries) result.push(await saveSeo(entry, randomUUID(), tx));
          return result;
        });
        ok(res, data);
      });
    contract.add(admin, '/admin', 'delete', '/seo/:id', { summary: 'Delete SEO override', status: 204 },
      async (req, res) => {
        const [result] = await db.delete(seo).where(eq(seo.id, idParam(req)));
        if (!result.affectedRows) throw missing('SEO entry');
        res.status(204).end();
      });
  }
  return { routes, settings, getSettings, getProfile, publicRoute };
}
export type Settings = ReturnType<typeof buildSettings>;
