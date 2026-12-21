import { randomUUID } from 'node:crypto';
import { and, asc, count, desc, eq, inArray, isNull, ne, or, sql, type SQL } from 'drizzle-orm';
import { type Router } from 'express';
import { z } from 'zod';
import type { Database, DatabaseWriter } from '../db/client.js';
import { analytics, iso, now, projectMedia, projects, projectSkills, projectSlugs, projectTranslations, publication, skills } from '../db/schema.js';
import { type Contract, conflict, idParam, invalid, missing, offset, ok, paginated, pagination, parse } from '../http.js';
import { category, locale, projectInput, projectState, slug, text } from './content-schemas.js';
import { type MediaStore, publicMediaUrl } from './media.js';
import type { Settings } from './settings.js';

export const publishedProject = and(eq(projects.status, 'published'), isNull(projects.deletedAt));
const query = z.object({
  ...pagination, locale: locale.default('en'), search: text(120).optional(),
  tech: text(80).optional(), category: z.union([category, z.literal('all')]).optional(),
  status: z.union([z.enum(publication), z.literal('all')]).optional(),
  projectState: projectState.optional(), featured: z.enum(['true', 'false']).optional(),
  sort: z.enum(['display', 'newest', 'recently_updated']).default('display'),
});
type Project = typeof projects.$inferSelect;
type Input = z.output<typeof projectInput>;

export function buildProjects(db: Database, assets: MediaStore, settings: Settings) {
  async function views(rows: Project[], admin: boolean, writer: DatabaseWriter = db) {
    if (!rows.length) return [];
    const ids = rows.map(p => p.id);
    const [translations, stack, gallery, eventCounts] = await Promise.all([
      writer.select().from(projectTranslations).where(inArray(projectTranslations.projectId, ids)),
      writer.select({ projectId: projectSkills.projectId, skillId: skills.id, name: skills.name }).from(projectSkills)
        .innerJoin(skills, eq(skills.id, projectSkills.skillId)).where(inArray(projectSkills.projectId, ids))
        .orderBy(asc(skills.sortOrder), asc(skills.id)),
      writer.select().from(projectMedia).where(inArray(projectMedia.projectId, ids)).orderBy(asc(projectMedia.sortOrder), asc(projectMedia.id)),
      writer.select({ id: analytics.entityId, total: count() }).from(analytics)
        .where(and(eq(analytics.eventType, 'project_view'), inArray(analytics.entityId, ids))).groupBy(analytics.entityId),
    ]);
    const counts = new Map(eventCounts.map(row => [row.id, row.total]));
    return rows.map(row => {
      const texts = translations.filter(t => t.projectId === row.id);
      const en = texts.find(t => t.locale === 'en');
      const vi = texts.find(t => t.locale === 'vi');
      const tech = stack.filter(t => t.projectId === row.id);
      return {
        ...row.payload, id: row.id, slug: row.slug, category: row.category, status: row.status,
        projectState: row.projectState, featured: row.featured, sortOrder: row.sortOrder,
        title: { en: en?.title ?? '', vi: vi?.title ?? '' }, summary: { en: en?.summary ?? '', vi: vi?.summary ?? '' },
        techStack: tech.map(t => t.name), thumbnailUrl: row.thumbnailId ? publicMediaUrl(row.thumbnailId) : null,
        viewsCount: counts.get(row.id) ?? 0, updatedAt: iso(row.updatedAt), publishedAt: iso(row.publishedAt),
        ...(admin ? { skillIds: tech.map(t => t.skillId), thumbnailId: row.thumbnailId } : {}),
        media: gallery.filter(item => item.projectId === row.id).map(item => ({
          ...item.payload, id: item.id, projectId: row.id, sortOrder: item.sortOrder, type: item.type,
          url: item.assetId ? publicMediaUrl(item.assetId) : item.externalUrl,
          ...(admin ? { assetId: item.assetId } : {}),
        })),
      };
    });
  }
  async function list(input: z.output<typeof query>, publicOnly: boolean, reader: DatabaseWriter = db) {
    const fields: (SQL | undefined)[] = [publicOnly ? publishedProject : isNull(projects.deletedAt)];
    if (input.status && input.status !== 'all') fields.push(eq(projects.status, input.status));
    if (input.category && input.category !== 'all') fields.push(eq(projects.category, input.category));
    if (input.featured !== undefined) fields.push(eq(projects.featured, input.featured === 'true'));
    if (input.projectState) fields.push(eq(projects.projectState, input.projectState));
    if (input.search) fields.push(inArray(projects.id, reader.select({ id: projectTranslations.projectId }).from(projectTranslations)
      .where(and(eq(projectTranslations.locale, input.locale),
        or(sql`LOCATE(${input.search}, ${projectTranslations.title}) > 0`,
          sql`LOCATE(${input.search}, ${projectTranslations.summary}) > 0`)))));
    if (input.tech) fields.push(inArray(projects.id, reader.select({ id: projectSkills.projectId }).from(projectSkills)
      .innerJoin(skills, eq(skills.id, projectSkills.skillId)).where(eq(skills.name, input.tech))));
    const where = and(...fields);
    const orderBy = input.sort === 'newest' ? desc(projects.createdAt)
      : input.sort === 'recently_updated' ? desc(projects.updatedAt) : asc(projects.sortOrder);
    const maxFeatured = publicOnly && input.featured === 'true'
      ? (await settings.settings(reader)).featuredProjectsLimit : Number.POSITIVE_INFINITY;
    const page = { page: input.page, limit: input.limit };
    const remaining = Math.min(input.limit, maxFeatured - offset(page));
    const [rows, totals] = await Promise.all([
      remaining > 0 ? reader.select().from(projects).where(where).orderBy(orderBy, asc(projects.id))
        .limit(remaining).offset(offset(page)) : [],
      reader.select({ total: count() }).from(projects).where(where),
    ]);
    return { data: await views(rows, !publicOnly, reader), total: Math.min(totals[0]?.total ?? 0, maxFeatured), page };
  }
  async function save(input: Input, id: string, previousSlug?: string, writer: DatabaseWriter = db) {
    if (input.featured && input.status !== 'published') throw invalid('Only published projects can be featured.');
    if (input.status === 'published' && (!input.caseStudy.overview.en || !input.caseStudy.overview.vi)) {
      throw invalid('Both case study overviews are required for publication.');
    }
    const { title, summary, skillIds, media, slug, category, status, projectState, featured, sortOrder, thumbnailId, ...payload } = input;
    const relations = Array.from(new Set(skillIds));
    const [reserved] = await writer.select().from(projectSlugs).where(eq(projectSlugs.slug, slug));
    if (reserved && reserved.projectId !== id) throw conflict('Slug is already reserved.');
    if (relations.length) {
      const found = await writer.select({ id: skills.id }).from(skills).where(inArray(skills.id, relations));
      if (found.length !== relations.length) throw invalid('One or more technologies do not exist.');
    }
    const imageIds = new Set([thumbnailId, ...media.filter(item => item.type === 'image').map(item => item.assetId)]);
    for (const imageId of imageIds) await assets.requireImage(imageId, writer);
    const videoIds = new Set(media.filter(item => item.type === 'video' && item.assetId).map(item => item.assetId));
    for (const videoId of videoIds) await assets.requireVideo(videoId, writer);
    const fields = { slug, category, status, projectState, featured, sortOrder, thumbnailId, payload };
    if (previousSlug === undefined) {
      await writer.insert(projects).values({ id, ...fields, publishedAt: status === 'published' ? now() : null });
    } else {
      await writer.update(projects).set({ ...fields,
        ...(status === 'published' ? { publishedAt: sql`coalesce(${projects.publishedAt}, CURRENT_TIMESTAMP(3))` } : {}),
      }).where(eq(projects.id, id));
      await writer.delete(projectSkills).where(eq(projectSkills.projectId, id));
      await writer.delete(projectMedia).where(eq(projectMedia.projectId, id));
      await writer.delete(projectTranslations).where(eq(projectTranslations.projectId, id));
    }
    if (!reserved) await writer.insert(projectSlugs).values({ slug, projectId: id });
    await writer.insert(projectTranslations).values((['en', 'vi'] as const).map(locale =>
      ({ projectId: id, locale, title: title[locale], summary: summary[locale] })));
    if (relations.length) await writer.insert(projectSkills).values(relations.map(skillId => ({ projectId: id, skillId })));
    if (media.length) await writer.insert(projectMedia).values(media.map(({ assetId, url, type, sortOrder, ...payload }) =>
      ({ id: randomUUID(), projectId: id, assetId, externalUrl: url, type, sortOrder, payload })));
    const [row] = await writer.select().from(projects).where(eq(projects.id, id));
    if (!row) throw missing('Project');
    return (await views([row], true, writer))[0];
  }
  function routes(pub: Router, admin: Router, contract: Contract) {
    contract.add(pub, '', 'get', '/projects', { summary: 'Search published projects', query, paginated: true }, async (req, res) => {
      const input = parse(query, req.query);
      const found = await db.transaction(tx => list(input, true, tx), { isolationLevel: 'repeatable read', accessMode: 'read only' });
      paginated(res, found.data, found.total, found.page);
    });
    const detailQuery = z.object({ locale: locale.default('en') });
    contract.add(pub, '', 'get', '/projects/:slug', { summary: 'Read published case study and related projects', query: detailQuery },
      async (req, res) => {
        parse(detailQuery, req.query);
        const value = parse(slug, req.params.slug);
        const result = await db.transaction(async tx => {
          const [row] = await tx.select({ project: projects }).from(projectSlugs)
            .innerJoin(projects, eq(projects.id, projectSlugs.projectId))
            .where(and(eq(projectSlugs.slug, value), publishedProject));
          if (!row) throw missing('Project');
          const current = row.project;
          if (current.slug !== value) return { redirect: current.slug };
          const candidateSkills = tx.select({ id: projectSkills.projectId }).from(projectSkills)
            .where(inArray(projectSkills.skillId, tx.select({ id: projectSkills.skillId }).from(projectSkills)
              .where(eq(projectSkills.projectId, current.id))));
          const related = await tx.select().from(projects).where(and(publishedProject, ne(projects.id, current.id),
            or(eq(projects.category, current.category), inArray(projects.id, candidateSkills))))
            .orderBy(asc(projects.sortOrder), asc(projects.id)).limit(4);
          const [detail, ...relatedProjects] = await views([current, ...related], false, tx);
          return { project: detail, related: relatedProjects };
        }, { isolationLevel: 'repeatable read', accessMode: 'read only' });
        if (result.redirect) {
          const lang = req.query.locale === 'vi' ? '?locale=vi' : '';
          res.redirect(308, '/api/v1/projects/' + result.redirect + lang);
          return;
        }
        ok(res, { project: result.project, related: result.related });
      });
    contract.add(admin, '/admin', 'get', '/projects', { summary: 'Search projects in all publication states', query, paginated: true },
      async (req, res) => {
        const found = await list(parse(query, req.query), false);
        paginated(res, found.data, found.total, found.page);
      });
    contract.add(admin, '/admin', 'get', '/projects/:id', { summary: 'Read project for editing' }, async (req, res) => {
      const [row] = await db.select().from(projects).where(and(eq(projects.id, idParam(req)), isNull(projects.deletedAt)));
      if (!row) throw missing('Project');
      ok(res, (await views([row], true))[0]);
    });
    contract.add(admin, '/admin', 'post', '/projects', { summary: 'Create bilingual project', body: projectInput, status: 201 },
      async (req, res) => {
        const body = parse(projectInput, req.body);
        ok(res, await db.transaction(tx => save(body, randomUUID(), undefined, tx)), 201);
      });
    contract.add(admin, '/admin', 'patch', '/projects/:id', { summary: 'Edit or publish project', body: projectInput.partial() },
      async (req, res) => {
        const id = idParam(req);
        const patch = parse(z.record(z.string(), z.unknown()), req.body);
        const data = await db.transaction(async tx => {
          const [row] = await tx.select().from(projects).where(and(eq(projects.id, id), isNull(projects.deletedAt))).for('update');
          if (!row) throw missing('Project');
          const [existing] = await views([row], true, tx);
          if (!existing) throw missing('Project');
          const base: Record<string, unknown> = Object.fromEntries(Object.keys(projectInput.shape).filter(key => key in existing)
            .map(key => [key, existing[key as keyof typeof existing]]));
          base.media = existing.media.map(item => ({
            type: item.type, ...(item.assetId ? { assetId: item.assetId } : { url: item.url }),
            caption: (item as Record<string, unknown>).caption, alt: (item as Record<string, unknown>).alt, sortOrder: item.sortOrder,
          }));
          if ('status' in patch && patch.status !== 'published' && !('featured' in patch)) base.featured = false;
          return save(parse(projectInput, { ...base, ...patch }), id, row.slug, tx);
        });
        ok(res, data);
      });
    contract.add(admin, '/admin', 'delete', '/projects/:id', { summary: 'Soft-delete project', status: 204 },
      async (req, res) => {
        const [result] = await db.update(projects).set({ status: 'archived', featured: false, deletedAt: now() })
          .where(and(eq(projects.id, idParam(req)), isNull(projects.deletedAt)));
        if (!result.affectedRows) throw missing('Project');
        res.status(204).end();
      });
  }
  return { routes };
}
