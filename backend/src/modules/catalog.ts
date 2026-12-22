import { randomUUID } from 'node:crypto';
import { and, asc, count, eq, type SQL } from 'drizzle-orm';
import { type Router } from 'express';
import { z } from 'zod';
import type { Database, Transaction } from '../db/client.js';
import { career, projectSkills, services, skillGroups, skills } from '../db/schema.js';
import { type Contract, idParam, invalid, missing, offset, ok, paginated, pagination, parse } from '../http.js';
import { certInput, educationInput, experienceInput, groupInput, locale, serviceInput, skillInput } from './content-schemas.js';
import { type MediaStore, publicMediaUrl } from './media.js';

const qPublic = z.object({ locale: locale.default('en'), ...pagination });
const kindSchemas = { experiences: experienceInput, education: educationInput, certifications: certInput };
type Kind = keyof typeof kindSchemas;
const dateOrder = (start: string | null, end: string | null) => {
  if (start && end && start > end) throw invalid('End date must be on or after start date.');
};
type Row = Record<string, unknown> & { id: string };
type Repo<S extends z.ZodObject> = {
  schema: S;
  list: (scope: boolean, page: { limit: number; page: number }) => Promise<[Row[], number]>;
  one: (id: string, tx: Transaction) => Promise<Row | undefined>;
  save: (id: string, data: z.output<S>, tx: Transaction, create: boolean) => Promise<unknown>;
  remove: (id: string, tx: Database | Transaction) => Promise<number>;
};
const pageOnly = z.object(pagination);
const rawObject = z.record(z.string(), z.unknown());

function attachCrud<S extends z.ZodObject>(router: Router, contract: Contract, db: Database, resource: string, repo: Repo<S>) {
  const base = '/' + resource;
  const batch = z.strictObject({
    items: z.array(z.strictObject({ id: z.uuid().optional(), data: z.record(z.string(), z.unknown()) })).max(100),
    removeIds: z.array(z.uuid()).max(100).default([]),
  });
  contract.add(router, '/admin', 'put', base, { summary: 'Apply an atomic batch of ' + resource + ' edits', body: batch.extend({
    items: z.array(z.strictObject({ id: z.uuid().optional(), data: repo.schema })).max(100),
  }) },
    async (req, res) => {
      const { items, removeIds } = parse(batch, req.body);
      const editedIds = items.flatMap(item => item.id ? [item.id] : []);
      if (new Set([...editedIds, ...removeIds]).size !== editedIds.length + removeIds.length) {
        throw invalid('Each resource ID may appear only once in a batch.');
      }
      const result = await db.transaction(async tx => {
        const saved = [];
        for (const item of items) {
          if (item.id && !await repo.one(item.id, tx)) throw missing(resource + ' item');
          saved.push(await repo.save(item.id ?? randomUUID(), parse(repo.schema, item.data), tx, !item.id));
        }
        for (const id of removeIds) {
          if (!await repo.remove(id, tx)) throw missing(resource + ' item');
        }
        return saved;
      });
      ok(res, result);
    });
  contract.add(router, '/admin', 'get', base, { summary: 'List ' + resource, query: pageOnly, paginated: true },
    async (req, res) => {
      const page = parse(pageOnly, req.query);
      const [data, total] = await repo.list(false, page);
      paginated(res, data, total, page);
    });
  contract.add(router, '/admin', 'get', base + '/:id', { summary: 'Read ' + resource + ' item' },
    async (req, res) => {
      const row = await db.transaction(tx => repo.one(idParam(req), tx));
      if (!row) throw missing();
      ok(res, row);
    });
  contract.add(router, '/admin', 'post', base, { summary: 'Create ' + resource + ' item', body: repo.schema, status: 201 },
    async (req, res) => {
      const data = parse(repo.schema, req.body);
      const saved = await db.transaction(tx => repo.save(randomUUID(), data, tx, true));
      ok(res, saved, 201);
    });
  contract.add(router, '/admin', 'patch', base + '/:id', { summary: 'Update ' + resource + ' item', body: repo.schema.partial() },
    async (req, res) => {
      const id = idParam(req);
      const patch = parse(rawObject, req.body);
      const saved = await db.transaction(async tx => {
        const existing = await repo.one(id, tx);
        if (!existing) throw missing();
        const input = Object.fromEntries(Object.keys(repo.schema.shape).filter(key => key in existing).map(key => [key, existing[key]]));
        return repo.save(id, parse(repo.schema, { ...input, ...patch }), tx, false);
      });
      ok(res, saved);
    });
  contract.add(router, '/admin', 'delete', base + '/:id', { summary: 'Remove or archive ' + resource + ' item', status: 204 },
    async (req, res) => {
      if (!await repo.remove(idParam(req), db)) throw missing();
      res.status(204).end();
    });
}

export function buildCatalog(db: Database, assets: MediaStore) {
  const groupView = (row: typeof skillGroups.$inferSelect) => ({
    ...row.payload, id: row.id, sortOrder: row.sortOrder, visible: row.visible,
  });
  const skillView = ({ id, name, groupId, sortOrder, visible }: typeof skills.$inferSelect) =>
    ({ id, name, groupId, sortOrder, visible });
  const serviceView = (row: typeof services.$inferSelect) => ({
    ...row.payload, id: row.id, slug: row.slug, status: row.status, visible: row.status === 'published', sortOrder: row.sortOrder,
  });
  const careerView = (row: typeof career.$inferSelect) => {
    const { startDate, endDate, mediaId } = row;
    const period = row.payload.period || (startDate ? startDate + (endDate ? ' – ' + endDate : '') : '');
    return {
      ...row.payload, id: row.id, startDate, endDate, sortOrder: row.sortOrder, visible: row.visible,
      ...(row.kind === 'experiences' ? {} : { mediaId }),
      ...(row.kind === 'certifications' ? { fileUrl: mediaId ? publicMediaUrl(mediaId) : null } : { period }),
    };
  };
  const groups: Repo<typeof groupInput> = {
    schema: groupInput,
    async list(pub, page) {
      const where = pub ? eq(skillGroups.visible, true) : undefined;
      const [rows, totals] = await Promise.all([
        db.select().from(skillGroups).where(where).orderBy(asc(skillGroups.sortOrder), asc(skillGroups.id)).limit(page.limit).offset(offset(page)),
        db.select({ count: count() }).from(skillGroups).where(where),
      ]);
      return [rows.map(groupView), totals[0]?.count ?? 0];
    },
    async one(id, tx) {
      const [row] = await tx.select().from(skillGroups).where(eq(skillGroups.id, id)).for('update');
      return row && groupView(row);
    },
    async save(id, { visible, sortOrder, ...payload }, tx, create) {
      const fields = { visible, sortOrder, payload };
      if (create) await tx.insert(skillGroups).values({ id, ...fields });
      else await tx.update(skillGroups).set(fields).where(eq(skillGroups.id, id));
      return { id, visible, sortOrder, ...payload };
    },
    async remove(id, writer) { return (await writer.delete(skillGroups).where(eq(skillGroups.id, id)))[0].affectedRows; },
  };
  const skillRepo: Repo<typeof skillInput> = {
    schema: skillInput,
    async list(_pub, page) {
      const [rows, totals] = await Promise.all([
        db.select().from(skills).orderBy(asc(skills.sortOrder), asc(skills.id)).limit(page.limit).offset(offset(page)),
        db.select({ count: count() }).from(skills),
      ]);
      return [rows.map(skillView), totals[0]?.count ?? 0];
    },
    async one(id, tx) {
      const [row] = await tx.select().from(skills).where(eq(skills.id, id)).for('update');
      return row && skillView(row);
    },
    async save(id, fields, tx, create) {
      if (create) await tx.insert(skills).values({ id, ...fields });
      else await tx.update(skills).set(fields).where(eq(skills.id, id));
      return { id, ...fields };
    },
    async remove(id, writer) { return (await writer.delete(skills).where(eq(skills.id, id)))[0].affectedRows; },
  };
  const serviceRepo: Repo<typeof serviceInput> = {
    schema: serviceInput,
    async list(pub, page) {
      const where = pub ? eq(services.status, 'published') : undefined;
      const [rows, totals] = await Promise.all([
        db.select().from(services).where(where).orderBy(asc(services.sortOrder), asc(services.id)).limit(page.limit).offset(offset(page)),
        db.select({ count: count() }).from(services).where(where),
      ]);
      return [rows.map(serviceView), totals[0]?.count ?? 0];
    },
    async one(id, tx) {
      const [row] = await tx.select().from(services).where(eq(services.id, id)).for('update');
      return row && serviceView(row);
    },
    async save(id, { slug, status, sortOrder, ...payload }, tx, create) {
      const fields = { slug, status, sortOrder, payload };
      if (create) await tx.insert(services).values({ id, ...fields });
      else await tx.update(services).set(fields).where(eq(services.id, id));
      return { id, slug, status, sortOrder, visible: status === 'published', ...payload };
    },
    async remove(id, writer) { return (await writer.update(services).set({ status: 'archived' }).where(eq(services.id, id)))[0].affectedRows; },
  };
  function careerRepo(kind: Kind, schema: typeof kindSchemas[Kind]): Repo<typeof kindSchemas[Kind]> {
    const match = (id: string) => and(eq(career.id, id), eq(career.kind, kind));
    return {
      schema,
      async list(pub, page) {
        const where = and(eq(career.kind, kind), pub ? eq(career.visible, true) : undefined);
        const [rows, totals] = await Promise.all([
          db.select().from(career).where(where).orderBy(asc(career.sortOrder), asc(career.id)).limit(page.limit).offset(offset(page)),
          db.select({ count: count() }).from(career).where(where),
        ]);
        return [rows.map(careerView), totals[0]?.count ?? 0];
      },
      async one(id, tx) {
        const [row] = await tx.select().from(career).where(match(id)).for('update');
        return row && careerView(row);
      },
      async save(id, data, tx, create) {
        const { visible, sortOrder, endDate, ...rest } = data;
        const startDate = 'startDate' in rest ? rest.startDate : rest.issueDate;
        const mediaId = 'mediaId' in rest ? rest.mediaId : null;
        dateOrder(startDate, endDate);
        if (mediaId) {
          const asset = await assets.get(mediaId, tx);
          if (asset.visibility !== 'public' || !['certifications', 'general'].includes(asset.folder)) {
            throw invalid('Choose a public certification asset.');
          }
        }
        const fields = { visible, sortOrder, payload: rest, startDate, endDate, mediaId };
        if (create) await tx.insert(career).values({ id, kind, ...fields });
        else await tx.update(career).set(fields).where(match(id));
        return { id, ...data };
      },
      async remove(id, writer) { return (await writer.delete(career).where(match(id)))[0].affectedRows; },
    };
  }
  function routes(pub: Router, admin: Router, contract: Contract) {
    attachCrud(admin, contract, db, 'skill-groups', groups);
    attachCrud(admin, contract, db, 'skills', skillRepo);
    attachCrud(admin, contract, db, 'services', serviceRepo);
    const tree = z.strictObject({
      groups: z.array(z.strictObject({
        id: z.uuid().optional(), data: groupInput,
        skills: z.array(z.strictObject({ id: z.uuid().optional(), data: skillInput.omit({ groupId: true }) })).max(100),
      })).max(50),
      removeGroupIds: z.array(z.uuid()).max(50).default([]),
      removeSkillIds: z.array(z.uuid()).max(100).default([]),
    });
    contract.add(admin, '/admin', 'put', '/skill-tree', { summary: 'Save groups and skills in one transaction', body: tree },
      async (req, res) => {
        const input = parse(tree, req.body);
        const groupIds = input.groups.flatMap(g => (g.id ? [g.id] : []));
        const skillIds = input.groups.flatMap(g => g.skills.flatMap(s => (s.id ? [s.id] : [])));
        const unique = (values: string[]) => new Set(values).size === values.length;
        if (
          !unique(groupIds) ||
          !unique(input.removeGroupIds) ||
          !unique(skillIds) ||
          !unique(input.removeSkillIds) ||
          groupIds.some(id => input.removeGroupIds.includes(id)) ||
          skillIds.some(id => input.removeSkillIds.includes(id))
        ) {
          throw invalid('Duplicate or conflicting group/skill IDs.');
        }

        const result = await db.transaction(async tx => {
          const removable = new Map<string, string>();
          for (const id of input.removeSkillIds) {
            const existing = await skillRepo.one(id, tx) as { id: string; name: string } | undefined;
            if (!existing) throw missing('Skill');
            removable.set(existing.name.toLowerCase(), existing.id);
          }

          // Delete skills that are not being reused by a new skill with the same name
          // BEFORE updating/inserting, so renaming an existing skill to a removed name doesn't 409.
          const newSkillNames = new Set(
            input.groups.flatMap(g => g.skills.filter(s => !s.id).map(s => s.data.name.toLowerCase())),
          );
          for (const [lowerName, id] of [...removable.entries()]) {
            if (!newSkillNames.has(lowerName)) {
              await tx.delete(projectSkills).where(eq(projectSkills.skillId, id));
              if (!await skillRepo.remove(id, tx)) throw missing('Skill');
              removable.delete(lowerName);
            }
          }

          const saved = [];
          for (const group of input.groups) {
            const groupId = group.id ?? randomUUID();
            if (group.id && !await groups.one(groupId, tx)) throw missing('Skill group');
            const record = await groups.save(groupId, group.data, tx, !group.id) as Row;
            const children = [];
            for (const item of group.skills) {
              const movedId = !item.id ? removable.get(item.data.name.toLowerCase()) : undefined;
              const skillId = item.id ?? movedId ?? randomUUID();
              if (movedId) removable.delete(item.data.name.toLowerCase());
              if (item.id && !await skillRepo.one(skillId, tx)) throw missing('Skill');
              children.push(await skillRepo.save(skillId, { ...item.data, groupId }, tx, !item.id && !movedId));
            }
            saved.push({ ...record, skills: children });
          }
          for (const id of removable.values()) {
            await tx.delete(projectSkills).where(eq(projectSkills.skillId, id));
            if (!await skillRepo.remove(id, tx)) throw missing('Skill');
          }
          for (const id of input.removeGroupIds) {
            if (!await groups.remove(id, tx)) throw missing('Skill group');
          }
          return saved;
        });
        ok(res, result);
      });
    for (const kind of Object.keys(kindSchemas) as Kind[]) {
      const repo = careerRepo(kind, kindSchemas[kind]);
      attachCrud(admin, contract, db, kind, repo);
      contract.add(pub, '', 'get', '/' + kind, { summary: 'List visible ' + kind, query: qPublic, paginated: true },
        async (req, res) => {
          const { page, limit } = parse(qPublic, req.query);
          const [rows, total] = await repo.list(true, { page, limit });
          paginated(res, rows, total, { page, limit });
        });
    }
    contract.add(pub, '', 'get', '/services', { summary: 'List published services', query: qPublic, paginated: true },
      async (req, res) => {
        const { page, limit } = parse(qPublic, req.query);
        const [rows, total] = await serviceRepo.list(true, { page, limit });
        paginated(res, rows, total, { page, limit });
      });
    contract.add(pub, '', 'get', '/skills', { summary: 'List visible skill groups and their skills', query: qPublic, paginated: true },
      async (req, res) => {
        const { page, limit } = parse(qPublic, req.query);
        const [rows, total] = await groups.list(true, { page, limit });
        const condition: SQL = eq(skills.visible, true);
        const all = rows.length === 0 ? [] : await db.select({ skill: skills }).from(skills)
          .innerJoin(skillGroups, and(eq(skillGroups.id, skills.groupId), eq(skillGroups.visible, true)))
          .where(condition).orderBy(asc(skills.sortOrder), asc(skills.id));
        const byGroup = new Map<string, ReturnType<typeof skillView>[]>();
        for (const { skill } of all) {
          const list = byGroup.get(skill.groupId) ?? [];
          list.push(skillView(skill));
          byGroup.set(skill.groupId, list);
        }
        paginated(res, rows.map(group => ({ ...group, skills: byGroup.get(group.id) ?? [] })), total, { page, limit });
      });
  }
  return { routes };
}
