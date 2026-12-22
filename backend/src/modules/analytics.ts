import { randomUUID } from 'node:crypto';
import { parseCookie } from 'cookie';
import { and, count, desc, eq, gte, isNull, lt, sql, type SQL } from 'drizzle-orm';
import { type Request, type Response, type Router } from 'express';
import { z } from 'zod';
import type { Config } from '../config.js';
import type { Database } from '../db/client.js';
import { analytics, inquiries, now, projects, projectTranslations, services, trafficSessions } from '../db/schema.js';
import { type Contract, invalid, parse, sha256 } from '../http.js';
import type { Auth } from './auth.js';
import { date, locale, routePath, text } from './content-schemas.js';
import { publishedProject } from './projects.js';
import type { Settings } from './settings.js';

const thirtyMinutes = 30 * 60_000;
const day = 86_400_000;
const vietnamOffset = 7 * 3_600_000;
const analyticsBody = z.strictObject({
  eventType: z.enum(['page_view', 'project_view', 'cta_click', 'cv_download']),
  entityId: z.uuid().optional(), route: routePath, locale,
  referrer: z.string().max(2048).optional(),
  utmSource: text(80).regex(/^[a-z\d_.-]+$/i).optional(),
});
export const dashboardQuery = z.object({
  range: z.enum(['today', '7d', '30d', 'custom']).default('7d'),
  from: date.optional(), to: date.optional(),
  interval: z.enum(['daily', 'weekly', 'monthly']).default('daily'),
});
export function dateRange(q: z.output<typeof dashboardQuery>, clock = Date.now()) {
  const today = new Date(clock + vietnamOffset).toISOString().slice(0, 10);
  const startDate = q.range === 'custom' ? q.from : new Date(
    Date.parse(today) - (q.range === 'today' ? 0 : q.range === '7d' ? 6 : 29) * day,
  ).toISOString().slice(0, 10);
  const endDate = q.range === 'custom' ? q.to : today;
  if (!startDate || !endDate) throw invalid('Custom range requires from and to.');
  const start = Date.parse(startDate) - vietnamOffset;
  const end = Date.parse(endDate) - vietnamOffset + day;
  if (start >= end || end - start > 366 * day) throw invalid('Choose a date range of at most 366 days.');
  return { from: now(new Date(start)), to: now(new Date(end)), startDate, endDate };
}
export const conversion = (leadSessions: number, sessions: number) =>
  sessions ? Math.round(leadSessions / sessions * 10000) / 100 : null;

export function buildAnalytics(db: Database, config: Config, auth: Auth, settings: Settings) {
  const cookieName = config.production ? '__Host-portfolio_visit' : 'portfolio_visit';
  async function eligible(req: Request) {
    const ua = req.get('user-agent') ?? '';
    return config.analytics && req.get('Sec-GPC') !== '1' && req.get('DNT') !== '1' && ua.length > 0 &&
      !/bot|crawler|spider|headless|preview|curl|wget/i.test(ua) && !await auth.session(req);
  }
  async function current(req: Request) {
    const id = parseCookie(req.headers.cookie ?? '')[cookieName];
    if (!id || !z.uuid().safeParse(id).success || !await eligible(req)) return null;
    const [row] = await db.select({ id: trafficSessions.id }).from(trafficSessions).where(and(
      eq(trafficSessions.id, id), gte(trafficSessions.lastSeenAt, now(new Date(Date.now() - thirtyMinutes))),
    ));
    return row?.id ?? null;
  }
  function sourceFor(data: { utmSource?: string; referrer?: string }) {
    if (data.utmSource) return data.utmSource.toLowerCase();
    try {
      const url = new URL(data.referrer ?? '');
      if (['https:', 'http:'].includes(url.protocol) && url.origin !== config.site.origin) return url.hostname.slice(0, 100);
    } catch { /* Missing or malformed referrer. */ }
    return 'direct';
  }
  const setVisitCookie = (res: Response, id: string) => res.cookie(cookieName, id, {
    httpOnly: true, secure: config.production, path: '/', sameSite: 'lax', maxAge: thirtyMinutes,
  });
  async function event(req: Request, res: Response) {
    const input = parse(analyticsBody, req.body);
    if (input.eventType === 'cv_download') throw invalid('CV downloads are recorded by the download endpoint.');
    if (!await eligible(req) || !await settings.publicRoute(input.route)) return;
    let entityId: string | null = null;
    if (input.eventType === 'project_view') {
      const routeSlug = input.route.match(/^(?:\/(?:en|vi))?\/projects\/([a-z\d-]+)$/)?.[1];
      if (!routeSlug) throw invalid('Project view requires a project route.');
      const [project] = await db.select({ id: projects.id }).from(projects)
        .where(and(publishedProject, eq(projects.slug, routeSlug)));
      if (!project || (input.entityId && input.entityId !== project.id)) throw invalid('Project does not match the route.');
      entityId = project.id;
    }
    let sessionId = await current(req);
    const timestamp = now();
    if (!sessionId) {
      if (input.eventType !== 'page_view') return;
      sessionId = randomUUID();
      const bucket = Math.floor(Date.now() / 10_000);
      const ua = req.get('user-agent') ?? '';
      const device = /ipad|tablet/i.test(ua) ? 'tablet' : /mobile|android|iphone/i.test(ua) ? 'mobile'
        : /windows|macintosh|linux/i.test(ua) ? 'desktop' : 'unknown';
      // The session cookie is an opaque server-generated identifier. No raw IP or user agent is persisted.
      await db.transaction(async tx => {
        await tx.insert(trafficSessions).values({ id: sessionId!, source: sourceFor(input), device, lastSeenAt: timestamp });
        await tx.insert(analytics).values({
          id: randomUUID(), eventType: input.eventType, sessionId, route: input.route, locale: input.locale,
          dedupeKey: sha256([sessionId, input.eventType, input.route, entityId, bucket].join(':')),
        });
      });
    } else {
      const bucket = Math.floor(Date.now() / 10_000);
      await db.transaction(async tx => {
        await tx.update(trafficSessions).set({ lastSeenAt: timestamp }).where(eq(trafficSessions.id, sessionId!));
        const id = randomUUID();
        await tx.insert(analytics).values({
          id, eventType: input.eventType, sessionId, entityId, route: input.route, locale: input.locale,
          dedupeKey: sha256([sessionId, input.eventType, input.route, entityId, bucket].join(':')),
        }).onDuplicateKeyUpdate({ set: { id: sql`${analytics.id}` } });
      });
    }
    setVisitCookie(res, sessionId);
  }
  async function recordDownload(req: Request, id: string | null, lang: 'en' | 'vi') {
    if (req.method !== (id === null ? 'POST' : 'GET') || !await eligible(req)) return undefined;
    const sessionId = await current(req);
    return async () => {
      await db.insert(analytics).values({
        id: randomUUID(), eventType: 'cv_download', sessionId, entityId: id, locale: lang, route: '/resume',
        dedupeKey: sessionId ? sha256('cv:' + sessionId + ':' + (id ?? 'generated:' + lang) + ':' + Math.floor(Date.now() / 30_000)) : null,
      }).onDuplicateKeyUpdate({ set: { id: sql`${analytics.id}` } });
    };
  }
  async function dashboard(q: z.output<typeof dashboardQuery>) {
    const period = dateRange(q);
    const between = (column: typeof analytics.createdAt | typeof trafficSessions.createdAt | typeof inquiries.createdAt) =>
      and(gte(column, period.from), lt(column, period.to));
    const eventWindow = between(analytics.createdAt);
    const sessionWindow = between(trafficSessions.createdAt);
    const leadWindow = and(between(inquiries.createdAt), isNull(inquiries.deletedAt));
    const bucket = (column: SQL) => {
      const local = sql`DATE_ADD(${column}, INTERVAL 7 HOUR)`;
      if (q.interval === 'weekly') return sql<string>`DATE_FORMAT(DATE_SUB(DATE(${local}), INTERVAL WEEKDAY(${local}) DAY), '%Y-%m-%d')`;
      if (q.interval === 'monthly') return sql<string>`DATE_FORMAT(${local}, '%Y-%m-01')`;
      return sql<string>`DATE_FORMAT(${local}, '%Y-%m-%d')`;
    };
    const dayEvent = bucket(sql`${analytics.createdAt}`);
    const daySession = bucket(sql`${trafficSessions.createdAt}`);
    const dayLead = bucket(sql`${inquiries.createdAt}`);
    const [
      totals, sessionTotals, converted, leadTotals, byStatus, sourceRows, deviceRows, countryRows,
      projectRows, serviceRows, eventSeries, sessionSeries, leadSeries,
    ] = await Promise.all([
      db.select({ type: analytics.eventType, total: count() }).from(analytics).where(eventWindow).groupBy(analytics.eventType),
      db.select({ count: count() }).from(trafficSessions).where(sessionWindow),
      db.select({ count: sql<number>`COUNT(DISTINCT ${inquiries.sessionId})`.mapWith(Number) }).from(inquiries)
        .innerJoin(trafficSessions, eq(inquiries.sessionId, trafficSessions.id)).where(and(leadWindow, sessionWindow)),
      db.select({ count: count() }).from(inquiries).where(leadWindow),
      db.select({ status: inquiries.status, count: count() }).from(inquiries).where(leadWindow).groupBy(inquiries.status),
      db.select({ source: trafficSessions.source, sessions: count() }).from(trafficSessions)
        .where(sessionWindow).groupBy(trafficSessions.source).orderBy(desc(count())).limit(25),
      db.select({ device: trafficSessions.device, sessions: count() }).from(trafficSessions).where(sessionWindow).groupBy(trafficSessions.device),
      db.select({ country: trafficSessions.country, sessions: count() }).from(trafficSessions)
        .where(sessionWindow).groupBy(trafficSessions.country).orderBy(desc(count())).limit(25),
      db.select({ slug: projects.slug, title: projectTranslations.title, views: count() }).from(analytics)
        .innerJoin(projects, eq(analytics.entityId, projects.id))
        .innerJoin(projectTranslations, and(eq(projectTranslations.projectId, projects.id), eq(projectTranslations.locale, 'en')))
        .where(and(eventWindow, eq(analytics.eventType, 'project_view')))
        .groupBy(projects.slug, projectTranslations.title).orderBy(desc(count()), projects.slug).limit(10),
      db.select({ serviceId: services.id, title: sql<string>`JSON_UNQUOTE(JSON_EXTRACT(${services.payload}, '$.title.en'))`,
        inquiries: count() }).from(inquiries).innerJoin(services, eq(inquiries.serviceId, services.id)).where(leadWindow)
        .groupBy(services.id, services.payload).orderBy(desc(count()), services.id).limit(10),
      db.select({ date: dayEvent, count: count() }).from(analytics)
        .where(and(eventWindow, eq(analytics.eventType, 'page_view'))).groupBy(dayEvent),
      db.select({ date: daySession, count: count() }).from(trafficSessions).where(sessionWindow).groupBy(daySession),
      db.select({ date: dayLead, count: count() }).from(inquiries).where(leadWindow).groupBy(dayLead),
    ]);
    const countFor = (type: typeof analytics.$inferSelect.eventType) => totals.find(row => row.type === type)?.total ?? 0;
    const sessions = sessionTotals[0]?.count ?? 0;
    const rows = new Map<string, { date: string; pageViews: number; sessions: number; leads: number }>();
    for (let time = Date.parse(period.startDate); time <= Date.parse(period.endDate); time += day) {
      const timeDate = new Date(time);
      if (q.interval === 'weekly') timeDate.setUTCDate(timeDate.getUTCDate() - (timeDate.getUTCDay() + 6) % 7);
      if (q.interval === 'monthly') timeDate.setUTCDate(1);
      const date = timeDate.toISOString().slice(0, 10);
      rows.set(date, { date, pageViews: 0, sessions: 0, leads: 0 });
    }
    for (const [values, field] of [[eventSeries, 'pageViews'], [sessionSeries, 'sessions'], [leadSeries, 'leads']] as const) {
      for (const value of values) {
        const row = rows.get(value.date);
        if (row) row[field] = value.count;
      }
    }
    return {
      range: q.range, interval: q.interval, from: period.startDate, to: period.endDate, timezone: 'Asia/Ho_Chi_Minh',
      kpis: { pageViews: countFor('page_view'), sessions, projectViews: countFor('project_view'), cvDownloads: countFor('cv_download'),
        newLeads: leadTotals[0]?.count ?? 0, conversionRate: conversion(converted[0]?.count ?? 0, sessions) },
      trafficSeries: [...rows.values()], trafficSources: sourceRows, devices: deviceRows, countries: countryRows,
      popularProjects: projectRows, popularServices: serviceRows, leadsByStatus: byStatus,
    };
  }
  function routes(pub: Router, contract: Contract, limiter: import('express').RequestHandler) {
    contract.add(pub, '', 'post', '/analytics/events', { summary: 'Record a first-party browser event', body: analyticsBody, status: 204 },
      limiter, async (req, res) => { await event(req, res); res.status(204).end(); });
  }
  return { routes, current, recordDownload, dashboard };
}
export type Analytics = ReturnType<typeof buildAnalytics>;
