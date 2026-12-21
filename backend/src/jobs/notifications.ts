import { randomUUID } from 'node:crypto';
import { and, asc, count, desc, eq, gte, isNotNull, isNull, lt, lte, or } from 'drizzle-orm';
import { type Router } from 'express';
import { z } from 'zod';
import type { Config } from '../config.js';
import type { Database } from '../db/client.js';
import { inquiries, iso, notifications, now } from '../db/schema.js';
import { type Contract, conflict, idParam, logger, offset, paginated, pagination, parse } from '../http.js';
import { sendTelegram, TelegramFailure } from '../integrations/telegram.js';

const maxAttempts = 5;
export function nextRetry(attempt: number, failure: TelegramFailure, clock = Date.now()) {
  if (attempt >= maxAttempts || !failure.retryable) return null;
  const delay = Math.min(86_400, Math.max(15 * 2 ** (attempt - 1), failure.retryAfter ?? 0));
  return now(new Date(clock + delay * 1000));
}
const notificationView = (row: typeof notifications.$inferSelect) => ({
  id: row.id, inquiryId: row.inquiryId, channel: row.channel, title: row.title, message: row.message,
  status: row.status, attempts: row.attempts, createdAt: iso(row.createdAt),
  errorCode: row.errorCode, nextAttemptAt: iso(row.nextAttemptAt),
});
const listQuery = z.object({
  ...pagination, channel: z.enum(['admin', 'telegram']).optional(),
  status: z.enum(['unread', 'read', 'pending', 'sending', 'sent', 'failed']).optional(),
});

export function buildNotifications(db: Database, config: Config, send = sendTelegram) {
  async function processOne() {
    if (!config.TELEGRAM_BOT_TOKEN) return false;
    const clock = new Date();
    const due = now(clock);
    await db.update(notifications).set({ status: 'failed', leaseToken: null, nextAttemptAt: null, errorCode: 'lease_expired' })
      .where(and(eq(notifications.channel, 'telegram'), eq(notifications.status, 'sending'),
        lt(notifications.nextAttemptAt, due), gte(notifications.attempts, maxAttempts)));
    const claimed = await db.transaction(async tx => {
      const [row] = await tx.select().from(notifications).where(and(eq(notifications.channel, 'telegram'),
        or(eq(notifications.status, 'pending'), eq(notifications.status, 'sending')),
        lte(notifications.nextAttemptAt, due), lt(notifications.attempts, maxAttempts)))
        .orderBy(asc(notifications.nextAttemptAt), asc(notifications.id)).limit(1).for('update', { skipLocked: true });
      if (!row) return;
      const leaseToken = randomUUID();
      const attempts = row.attempts + 1;
      await tx.update(notifications).set({
        status: 'sending', attempts, leaseToken, nextAttemptAt: now(new Date(clock.getTime() + 60_000)),
      }).where(eq(notifications.id, row.id));
      return { ...row, leaseToken, attempts };
    });
    if (!claimed) return false;
    const where = and(eq(notifications.id, claimed.id), eq(notifications.leaseToken, claimed.leaseToken));
    const [lead] = await db.select({ id: inquiries.id, deletedAt: inquiries.deletedAt }).from(inquiries)
      .where(eq(inquiries.id, claimed.inquiryId));
    try {
      if (!lead || lead.deletedAt) throw new TelegramFailure('inquiry_unavailable', undefined, false);
      const link = new URL('/admin/inquiries?id=' + claimed.inquiryId, config.site).href;
      await send(config, ['New inquiry ' + claimed.inquiryId, claimed.message, iso(claimed.createdAt), link].join('\n'));
    } catch (error) {
      const failure = error instanceof TelegramFailure ? error : new TelegramFailure('unexpected_error');
      const next = nextRetry(claimed.attempts, failure);
      await db.update(notifications).set({
        status: next ? 'pending' : 'failed', errorCode: failure.code, leaseToken: null, nextAttemptAt: next,
      }).where(where);
      logger.warn({ code: failure.code, attempt: claimed.attempts }, 'telegram_send_failed');
      return true;
    }
    await db.update(notifications).set({ status: 'sent', errorCode: null, leaseToken: null, nextAttemptAt: null }).where(where);
    return true;
  }
  async function recent() {
    const rows = await db.select({ notification: notifications }).from(notifications)
      .innerJoin(inquiries, eq(inquiries.id, notifications.inquiryId)).where(isNull(inquiries.deletedAt))
      .orderBy(desc(notifications.createdAt), desc(notifications.id)).limit(10);
    return rows.map(row => notificationView(row.notification));
  }
  function routes(admin: Router, contract: Contract) {
    contract.add(admin, '/admin', 'get', '/notifications', { summary: 'List dashboard and Telegram notifications', query: listQuery, paginated: true },
      async (req, res) => {
        const q = parse(listQuery, req.query);
        const where = and(isNull(inquiries.deletedAt), q.channel ? eq(notifications.channel, q.channel) : undefined,
          q.status ? eq(notifications.status, q.status) : undefined);
        const join = eq(inquiries.id, notifications.inquiryId);
        const [rows, totals] = await Promise.all([
          db.select({ notification: notifications }).from(notifications).innerJoin(inquiries, join).where(where)
            .orderBy(desc(notifications.createdAt), desc(notifications.id)).limit(q.limit).offset(offset(q)),
          db.select({ total: count() }).from(notifications).innerJoin(inquiries, join).where(where),
        ]);
        paginated(res, rows.map(row => notificationView(row.notification)), totals[0]?.total ?? 0, { page: q.page, limit: q.limit });
      });
    contract.add(admin, '/admin', 'post', '/notifications/:id/read', { summary: 'Mark dashboard notification read', status: 204 },
      async (req, res) => {
        const [result] = await db.update(notifications).set({ status: 'read' })
          .where(and(eq(notifications.id, idParam(req)), eq(notifications.channel, 'admin')));
        if (!result.affectedRows) throw conflict('Only dashboard notifications can be marked read.');
        res.status(204).end();
      });
    contract.add(admin, '/admin', 'post', '/notifications/:id/retry', { summary: 'Queue a new delivery cycle for failed Telegram notification', status: 204 },
      async (req, res) => {
        if (!config.TELEGRAM_BOT_TOKEN) throw conflict('Telegram integration is disabled.');
        const [result] = await db.update(notifications).set({
          status: 'pending', attempts: 0, nextAttemptAt: now(), errorCode: null, leaseToken: null,
        }).where(and(eq(notifications.id, idParam(req)), eq(notifications.channel, 'telegram'), eq(notifications.status, 'failed'),
          isNotNull(notifications.errorCode)));
        if (!result.affectedRows) throw conflict('Only failed Telegram notifications can be retried.');
        res.status(204).end();
      });
  }
  return { processOne, routes, recent };
}
