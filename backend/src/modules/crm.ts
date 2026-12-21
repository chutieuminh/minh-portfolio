import { randomUUID } from 'node:crypto';
import { and, asc, count, desc, eq, inArray, isNull, max, or, sql } from 'drizzle-orm';
import { type Router } from 'express';
import { z } from 'zod';
import type { Config } from '../config.js';
import type { Database } from '../db/client.js';
import {
  customers, inquiries, inquiryAttachments, inquiryHistory, inquiryNotes, inquiryStatuses,
  iso, media, notifications, now, services,
} from '../db/schema.js';
import { type Contract, conflict, dbCode, HttpError, idParam, invalid, missing, offset, ok, paginated, pagination, parse, sha256 } from '../http.js';
import type { Analytics } from './analytics.js';
import { date, optionalText, text } from './content-schemas.js';
import type { MediaStore, Asset } from './media.js';
import type { Settings } from './settings.js';

type Status = typeof inquiryStatuses[number];
const transitions: Record<Status, Status[]> = {
  new: ['consulting', 'cancelled'],
  consulting: ['quoted', 'cancelled'],
  quoted: ['consulting', 'in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: ['consulting'],
  cancelled: ['new', 'consulting'],
};
export function validateTransition(from: Status, to: Status, comment?: string) {
  if (!transitions[from].includes(to)) throw conflict('This status transition is not allowed.');
  if ((to === 'cancelled' || from === 'cancelled' || from === 'completed') && !comment?.trim()) {
    throw invalid('Provide a reason when cancelling or reopening an inquiry.');
  }
}
const trimmedEmail = z.string().trim().toLowerCase().max(254).pipe(z.email());
const phone = z.string().trim().min(3).max(40).regex(/^[+\d ()-]+$/);
const inquiryInput = z.strictObject({
  fullName: text(120, 2), email: trimmedEmail, phone: phone.optional(),
  serviceId: z.uuid().optional(), type: z.enum(['general', 'project_brief']), brief: text(12000, 8),
  estimatedBudget: text(120).optional(), desiredTimeline: text(120).optional(),
  expectedDeadline: date.optional(),
  privacyAccepted: z.union([z.literal(true), z.literal('true')]),
  honeypot: optionalText(200).optional(),
});
const inquiryResult = z.object({ inquiryId: z.uuid(), status: z.literal('new'), receivedAt: z.iso.datetime() });
const listQuery = z.object({ ...pagination, search: text(120).optional(), status: z.enum(inquiryStatuses).optional(),
  serviceId: z.uuid().optional(), customerId: z.uuid().optional(), sort: z.enum(['newest', 'oldest']).default('newest') });
const customerQuery = z.object({ ...pagination, search: text(120).optional() });
const statusInput = z.strictObject({ status: z.enum(inquiryStatuses), note: text(3000).optional() });
const noteInput = z.strictObject({ content: text(5000) });
const customerPatch = z.strictObject({ name: text(120).optional(), email: trimmedEmail.optional(), phone: phone.nullable().optional() });
type Inquiry = typeof inquiries.$inferSelect;

export function buildCrm(db: Database, config: Config, files: MediaStore, settings: Settings, analytics: Analytics) {
  const received = (row: Pick<Inquiry, 'id' | 'createdAt'>) => ({ inquiryId: row.id, status: 'new' as const, receivedAt: iso(row.createdAt) });
  const title = sql<string | null>`JSON_UNQUOTE(JSON_EXTRACT(${services.payload}, '$.title.en'))`;
  const active = isNull(inquiries.deletedAt);
  const leadView = (row: Inquiry, serviceTitle: string | null) => ({
    id: row.id, customerId: row.customerId, customerName: row.contactName, customerEmail: row.contactEmail,
    customerPhone: row.contactPhone, serviceId: row.serviceId, serviceTitle, type: row.type,
    status: row.status, brief: row.brief, estimatedBudget: row.estimatedBudget, desiredTimeline: row.desiredTimeline,
    expectedDeadline: row.expectedDeadline, createdAt: iso(row.createdAt), updatedAt: iso(row.updatedAt),
  });
  async function lead(id: string) {
    const [entry] = await db.select({ row: inquiries, title }).from(inquiries)
      .leftJoin(services, eq(services.id, inquiries.serviceId)).where(and(active, eq(inquiries.id, id)));
    if (!entry) throw missing('Inquiry');
    const [notes, history, attachments] = await Promise.all([
      db.select().from(inquiryNotes).where(eq(inquiryNotes.inquiryId, id)).orderBy(desc(inquiryNotes.createdAt), desc(inquiryNotes.id)).limit(100),
      db.select().from(inquiryHistory).where(eq(inquiryHistory.inquiryId, id)).orderBy(desc(inquiryHistory.changedAt), desc(inquiryHistory.id)).limit(100),
      db.select({ asset: media }).from(inquiryAttachments).innerJoin(media, eq(media.id, inquiryAttachments.mediaId))
        .where(eq(inquiryAttachments.inquiryId, id)),
    ]);
    return {
      ...leadView(entry.row, entry.title),
      notes: notes.map(note => ({ ...note, createdAt: iso(note.createdAt) })),
      statusHistory: history.map(event => ({ ...event, changedAt: iso(event.changedAt) })),
      attachments: attachments.map(({ asset }) => ({
        id: asset.id, inquiryId: id, fileName: asset.fileName, mimeType: asset.mimeType,
        sizeBytes: asset.sizeBytes, visibility: 'private', uploadedAt: iso(asset.createdAt),
        url: '/api/v1/admin/inquiries/' + id + '/attachments/' + asset.id,
      })),
    };
  }
  async function recent(limit = 10) {
    const rows = await db.select({ row: inquiries, title }).from(inquiries).leftJoin(services, eq(services.id, inquiries.serviceId))
      .where(active).orderBy(desc(inquiries.createdAt), desc(inquiries.id)).limit(limit);
    return rows.map(({ row, title }) => ({ ...leadView(row, title), attachments: [], notes: [], statusHistory: [] }));
  }
  const lookup = async (key: string) => (await db.select().from(inquiries).where(eq(inquiries.idempotencyKey, key)))[0];
  function replay(row: Inquiry, hash: string) {
    if (row.payloadHash !== hash) throw conflict('Idempotency key is already bound to a different submission.');
    return received(row);
  }
  function routes(pub: Router, admin: Router, contract: Contract, limiter: import('express').RequestHandler) {
    contract.add(pub, '', 'post', '/inquiries', {
      summary: 'Submit a contact request or a service brief', body: inquiryInput, multipart: true,
      response: inquiryResult, status: 201, idempotency: true,
    }, limiter, ...files.files, async (req, res) => {
      if (!(await settings.settings()).features.contact) throw new HttpError(503, 'CONTACT_DISABLED', 'Contact form is unavailable.');
      if (!req.is(['application/json', 'multipart/form-data'])) throw new HttpError(415, 'CONTENT_TYPE', 'Use JSON or multipart form data.');
      const fields = parse(inquiryInput, req.body);
      if (fields.honeypot) throw invalid('Submission could not be accepted.');
      if (fields.type === 'project_brief' && !fields.serviceId) throw invalid('Choose a service for the project brief.');
      const rawKey = parse(z.string().min(16).max(128).regex(/^[\w-]+$/), req.get('Idempotency-Key'));
      const key = sha256(rawKey);
      const parts = (req.files ?? []) as Express.Multer.File[];
      const hash = sha256(JSON.stringify([fields, parts.map(p => [p.originalname, p.mimetype, sha256(p.buffer)])]));
      const existing = await lookup(key);
      if (existing) return ok(res, replay(existing, hash));
      if (fields.expectedDeadline && fields.expectedDeadline < new Date().toISOString().slice(0, 10)) {
        throw invalid('Expected deadline must be today or later.');
      }
      const assets: Omit<Asset, "createdAt">[] = [];
      for (const file of parts) assets.push(await files.prepare(file, 'inquiries', 'private'));
      const sessionId = await analytics.current(req);
      const id = randomUUID();
      const createdAt = now();
      try {
        await db.transaction(async tx => {
          let serviceTitle = 'General contact';
          if (fields.serviceId) {
            const [service] = await tx.select().from(services)
              .where(and(eq(services.id, fields.serviceId), eq(services.status, 'published'))).for('share');
            if (!service) throw invalid('Choose a published service.');
            const localized = service.payload.title as { en?: string } | undefined;
            serviceTitle = localized?.en ?? service.slug;
          }
          await tx.insert(customers).values({
            id: randomUUID(), name: fields.fullName, email: fields.email, phone: fields.phone ?? null,
          }).onDuplicateKeyUpdate({ set: { id: sql`${customers.id}` } });
          const [customer] = await tx.select({ id: customers.id }).from(customers).where(eq(customers.email, fields.email));
          if (!customer) throw new Error('Customer write was not visible');
          await tx.insert(inquiries).values({
            id, customerId: customer.id, serviceId: fields.serviceId ?? null, sessionId,
            type: fields.type, contactName: fields.fullName, contactEmail: fields.email, contactPhone: fields.phone ?? null,
            brief: fields.brief, estimatedBudget: fields.estimatedBudget ?? null,
            desiredTimeline: fields.desiredTimeline ?? null, expectedDeadline: fields.expectedDeadline ?? null,
            idempotencyKey: key, payloadHash: hash, createdAt,
          });
          await tx.insert(inquiryHistory).values({ id: randomUUID(), inquiryId: id, toStatus: 'new', note: '', changedAt: createdAt });
          if (assets.length) {
            await tx.insert(media).values(assets);
            await tx.insert(inquiryAttachments).values(assets.map(asset => ({ inquiryId: id, mediaId: asset.id })));
          }
          await tx.insert(notifications).values({
            id: randomUUID(), inquiryId: id, channel: 'admin', status: 'unread',
            title: 'New inquiry', message: serviceTitle,
          });
          if (config.TELEGRAM_BOT_TOKEN) await tx.insert(notifications).values({
            id: randomUUID(), inquiryId: id, channel: 'telegram', status: 'pending',
            title: 'New inquiry', message: serviceTitle, nextAttemptAt: createdAt,
          });
        });
      } catch (error) {
        if (dbCode(error) === 'ER_DUP_ENTRY') {
          const winner = await lookup(key);
          if (winner) return ok(res, replay(winner, hash));
        }
        throw error;
      }
      ok(res, received({ id, createdAt }), 201);
    });
    contract.add(admin, '/admin', 'get', '/inquiries', { summary: 'Search CRM inquiries', query: listQuery, paginated: true },
      async (req, res) => {
        const q = parse(listQuery, req.query);
        const where = and(active, q.status ? eq(inquiries.status, q.status) : undefined,
          q.serviceId ? eq(inquiries.serviceId, q.serviceId) : undefined, q.customerId ? eq(inquiries.customerId, q.customerId) : undefined,
          q.search ? or(eq(inquiries.id, q.search), sql`LOCATE(${q.search}, ${inquiries.contactEmail}) > 0`,
            sql`LOCATE(${q.search}, ${inquiries.contactName}) > 0`) : undefined);
        const order = q.sort === 'oldest' ? asc : desc;
        const [rows, totals] = await Promise.all([
          db.select({ row: inquiries, title }).from(inquiries).leftJoin(services, eq(services.id, inquiries.serviceId))
            .where(where).orderBy(order(inquiries.createdAt), order(inquiries.id)).limit(q.limit).offset(offset(q)),
          db.select({ count: count() }).from(inquiries).where(where),
        ]);
        paginated(res, rows.map(({ row, title }) => ({ ...leadView(row, title), attachments: [], notes: [], statusHistory: [] })),
          totals[0]?.count ?? 0, { page: q.page, limit: q.limit });
      });
    contract.add(admin, '/admin', 'get', '/inquiries/:id', { summary: 'Read inquiry, notes, history and private attachment metadata' },
      async (req, res) => ok(res, await lead(idParam(req))));
    contract.add(admin, '/admin', 'patch', '/inquiries/:id', { summary: 'Transition inquiry with atomic status history', body: statusInput },
      async (req, res) => {
        const id = idParam(req);
        const input = parse(statusInput, req.body);
        await db.transaction(async tx => {
          const [row] = await tx.select({ status: inquiries.status }).from(inquiries)
            .where(and(active, eq(inquiries.id, id))).for('update');
          if (!row) throw missing('Inquiry');
          validateTransition(row.status, input.status, input.note);
          await tx.update(inquiries).set({ status: input.status }).where(eq(inquiries.id, id));
          await tx.insert(inquiryHistory).values({
            id: randomUUID(), inquiryId: id, fromStatus: row.status, toStatus: input.status, note: input.note ?? '',
          });
        });
        ok(res, await lead(id));
      });
    contract.add(admin, '/admin', 'delete', '/inquiries/:id', { summary: 'Soft-delete inquiry', status: 204 },
      async (req, res) => {
        const [result] = await db.update(inquiries).set({ deletedAt: now() }).where(and(active, eq(inquiries.id, idParam(req))));
        if (!result.affectedRows) throw missing('Inquiry');
        res.status(204).end();
      });
    for (const [path, column] of [['notes', 'notes'], ['history', 'history']] as const) {
      const query = z.object(pagination);
      contract.add(admin, '/admin', 'get', '/inquiries/:id/' + path, { summary: 'List inquiry ' + path, query, paginated: true },
        async (req, res) => {
          const id = idParam(req);
          const [row] = await db.select({ id: inquiries.id }).from(inquiries).where(and(active, eq(inquiries.id, id)));
          if (!row) throw missing('Inquiry');
          const page = parse(query, req.query);
          if (column === 'notes') {
            const where = eq(inquiryNotes.inquiryId, id);
            const [rows, totals] = await Promise.all([
              db.select().from(inquiryNotes).where(where).orderBy(desc(inquiryNotes.createdAt), desc(inquiryNotes.id)).limit(page.limit).offset(offset(page)),
              db.select({ total: count() }).from(inquiryNotes).where(where),
            ]);
            paginated(res, rows.map(row => ({ ...row, createdAt: iso(row.createdAt) })), totals[0]?.total ?? 0, page);
          } else {
            const where = eq(inquiryHistory.inquiryId, id);
            const [rows, totals] = await Promise.all([
              db.select().from(inquiryHistory).where(where).orderBy(desc(inquiryHistory.changedAt), desc(inquiryHistory.id)).limit(page.limit).offset(offset(page)),
              db.select({ total: count() }).from(inquiryHistory).where(where),
            ]);
            paginated(res, rows.map(row => ({ ...row, changedAt: iso(row.changedAt) })), totals[0]?.total ?? 0, page);
          }
        });
    }
    contract.add(admin, '/admin', 'post', '/inquiries/:id/notes', { summary: 'Add owner note', body: noteInput, status: 201 },
      async (req, res) => {
        const inquiryId = idParam(req);
        const input = parse(noteInput, req.body);
        const row = { id: randomUUID(), inquiryId, content: input.content, createdAt: now() };
        await db.transaction(async tx => {
          const [exists] = await tx.select({ id: inquiries.id }).from(inquiries).where(and(active, eq(inquiries.id, inquiryId))).for('update');
          if (!exists) throw missing('Inquiry');
          await tx.insert(inquiryNotes).values(row);
        });
        ok(res, { ...row, createdAt: iso(row.createdAt) }, 201);
      });
    contract.add(admin, '/admin', 'get', '/inquiries/:id/attachments/:assetId', { summary: 'Download private inquiry attachment', binary: true },
      async (req, res) => {
        const [result] = await db.select({ asset: media }).from(inquiryAttachments)
          .innerJoin(media, eq(media.id, inquiryAttachments.mediaId)).innerJoin(inquiries, eq(inquiries.id, inquiryAttachments.inquiryId))
          .where(and(active, eq(inquiryAttachments.inquiryId, idParam(req)), eq(media.id, idParam(req, 'assetId'))));
        if (!result) throw missing('Attachment');
        await files.serve(res, result.asset);
      });
    contract.add(admin, '/admin', 'get', '/customers', { summary: 'Search customer directory', query: customerQuery, paginated: true },
      async (req, res) => {
        const q = parse(customerQuery, req.query);
        const where = q.search ? or(sql`LOCATE(${q.search}, ${customers.name}) > 0`, sql`LOCATE(${q.search}, ${customers.email}) > 0`) : undefined;
        const [rows, totals] = await Promise.all([
          db.select().from(customers).where(where).orderBy(desc(customers.createdAt), desc(customers.id)).limit(q.limit).offset(offset(q)),
          db.select({ count: count() }).from(customers).where(where),
        ]);
        const ids = rows.map(row => row.id);
        const stats = ids.length ? await db.select({ id: inquiries.customerId, count: count(), last: max(inquiries.createdAt) })
          .from(inquiries).where(and(active, inArray(inquiries.customerId, ids))).groupBy(inquiries.customerId) : [];
        const byId = new Map(stats.map(row => [row.id, row]));
        paginated(res, rows.map(row => ({
          ...row, createdAt: iso(row.createdAt), updatedAt: iso(row.updatedAt),
          inquiriesCount: byId.get(row.id)?.count ?? 0, lastInquiryAt: iso(byId.get(row.id)?.last ?? null),
        })), totals[0]?.count ?? 0, { page: q.page, limit: q.limit });
      });
    contract.add(admin, '/admin', 'patch', '/customers/:id', { summary: 'Update customer directory entry', body: customerPatch },
      async (req, res) => {
        const id = idParam(req);
        const fields = parse(customerPatch, req.body);
        if (!Object.keys(fields).length) throw invalid('Provide at least one contact field.');
        const [result] = await db.update(customers).set(fields).where(eq(customers.id, id));
        if (!result.affectedRows) throw missing('Customer');
        const [row] = await db.select().from(customers).where(eq(customers.id, id));
        ok(res, row && { ...row, createdAt: iso(row.createdAt), updatedAt: iso(row.updatedAt) });
      });
  }
  return { routes, recent };
}
