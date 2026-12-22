import { setTimeout as sleep } from 'node:timers/promises';
import cors from 'cors';
import { asc, sql } from 'drizzle-orm';
import express, { type ErrorRequestHandler, Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import multer from 'multer';
import { getAbsoluteFSPath } from 'swagger-ui-dist';
import type { Config } from './config.js';
import type { Database } from './db/client.js';
import { admins, iso, projects, seo } from './db/schema.js';
import { createContract, dbCode, HttpError, logger, missing, ok, parse, requestLog } from './http.js';
import { buildGitHub } from './integrations/github.js';
import { buildNotifications } from './jobs/notifications.js';
import { buildAnalytics, dashboardQuery } from './modules/analytics.js';
import { buildAuth } from './modules/auth.js';
import { buildCatalog } from './modules/catalog.js';
import { buildCrm } from './modules/crm.js';
import { buildCv } from './modules/cv.js';
import { buildMedia } from './modules/media.js';
import { buildProjects, publishedProject } from './modules/projects.js';
import { buildSettings } from './modules/settings.js';

const limit = (hits: number, windowMs: number) => rateLimit({
  limit: hits, windowMs, legacyHeaders: false, standardHeaders: 'draft-8',
  handler: (_req, _res, next) => next(new HttpError(429, 'RATE_LIMIT', 'Too many requests. Try again later.')),
});
const errors: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  let problem: HttpError;
  if (error instanceof HttpError) problem = error;
  else if (error instanceof multer.MulterError) {
    problem = new HttpError(error.code === 'LIMIT_UNEXPECTED_FILE' ? 422 : 413, 'UPLOAD_LIMIT', 'File or multipart field limit exceeded.');
  } else if (error?.type === 'entity.too.large') problem = new HttpError(413, 'BODY_LIMIT', 'Request body is too large.');
  else if (error?.type === 'entity.parse.failed' || error instanceof URIError) problem = new HttpError(400, 'BAD_REQUEST', 'Malformed request.');
  else if (error?.status === 415) problem = new HttpError(415, 'CONTENT_TYPE', 'Unsupported request encoding.');
  else if (typeof error?.message === 'string' && /^(?:Multipart:|Unexpected end of form|Malformed part header)/.test(error.message)) {
    problem = new HttpError(400, 'BAD_MULTIPART', 'Malformed multipart request.');
  } else {
    const code = dbCode(error);
    if (code === 'ER_DUP_ENTRY') {
      problem = new HttpError(409, 'CONFLICT', 'A record with this unique value (such as name or slug) already exists.');
    } else if (code === 'ER_ROW_IS_REFERENCED_2') {
      problem = new HttpError(409, 'CONFLICT', 'This item is currently in use by another record and cannot be deleted.');
    } else if (code === 'ER_NO_REFERENCED_ROW_2') {
      problem = new HttpError(422, 'INVALID_RELATION', 'A referenced resource does not exist.');
    } else if (['ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT', 'ECONNREFUSED', 'ETIMEDOUT', 'PROTOCOL_CONNECTION_LOST'].includes(code ?? '')) {
      problem = new HttpError(503, 'TEMPORARILY_UNAVAILABLE', 'Retry the operation shortly.');
    } else {
      problem = new HttpError(500, 'INTERNAL_ERROR', 'Unexpected server error.');
    }
    if (problem.status >= 500) logger.error({ requestId: res.getHeader('X-Request-Id'), code }, 'request_failed');
  }
  res.status(problem.status).json({
    success: false, error: { code: problem.code, message: problem.message, ...(problem.details ? { details: problem.details } : {}) },
  });
};

export function buildApp(db: Database, config: Config, integrations: { telegram?: Parameters<typeof buildNotifications>[2] } = {}) {
  const app = express();
  const pub = Router();
  const admin = Router();
  const contract = createContract();
  const auth = buildAuth(db, config);
  const media = buildMedia(db, config);
  const settings = buildSettings(db, config, media);
  const metrics = buildAnalytics(db, config, auth, settings);
  const crm = buildCrm(db, config, media, settings, metrics);
  const notifications = buildNotifications(db, config, integrations.telegram);
  let githubUsername = config.GITHUB_USERNAME;
  let github = buildGitHub(githubUsername);
  let draining = false;
  app.disable('x-powered-by');
  if (config.trustedProxy) app.set('trust proxy', config.trustedProxy);
  app.use(helmet({
    strictTransportSecurity: config.production ? { maxAge: 31536000 } : false,
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: config.production ? [] : null } },
  }), requestLog);
  app.use(cors({
    origin: (origin, callback) => callback(null, Boolean(origin && config.origins.has(origin))),
    credentials: true, methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Idempotency-Key'],
  }));
  app.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.get('/healthz', (_req, res) => res.status(draining ? 503 : 200).json({ status: draining ? 'draining' : 'ok' }));
  app.get('/readyz', async (_req, res) => {
    try {
      if (draining) throw new Error('Not ready');
      await Promise.race([
        db.select({ id: admins.id }).from(admins).limit(1),
        sleep(2000, undefined, { ref: false }).then(() => { throw new Error('Readiness timeout'); }),
      ]);
      res.json({ status: 'ready' });
    } catch { res.status(503).json({ status: 'unavailable' }); }
  });
  const versioned = Router();
  versioned.use(limit(600, 60_000), auth.checkOrigin, express.json({ limit: '96kb' }));
  versioned.get('/openapi.json', (_req, res) => res.json(contract.document(config.production)));
  versioned.get('/docs', (_req, res) => res.type('html').send(
    '<!doctype html><html lang="en"><title>Portfolio API</title><link rel="stylesheet" href="./docs-assets/swagger-ui.css">' +
    '<div id="swagger-ui"></div><script src="./docs-assets/swagger-ui-bundle.js"></script><script src="./docs-init.js"></script></html>',
  ));
  versioned.get('/docs-init.js', (_req, res) => res.type('application/javascript').send(
    'SwaggerUIBundle({url:"./openapi.json",dom_id:"#swagger-ui",validatorUrl:null,withCredentials:true});',
  ));
  versioned.use('/docs-assets', express.static(getAbsoluteFSPath(), { index: false, redirect: false }));
  admin.use((_req, res, next) => { res.set('X-Robots-Tag', 'noindex, nofollow'); next(); });
  auth.routes(admin, contract);
  media.routes(pub, admin, contract);
  settings.routes(pub, admin, contract);
  buildProjects(db, media, settings).routes(pub, admin, contract);
  buildCatalog(db, media).routes(pub, admin, contract);
  crm.routes(pub, admin, contract, limit(12, 15 * 60_000));
  buildCv(db, media, metrics).routes(pub, admin, contract);
  metrics.routes(pub, contract, limit(180, 60_000));
  notifications.routes(admin, contract);
  contract.add(pub, '', 'get', '/github', { summary: 'Read cached public GitHub activity' },
    async (_req, res) => {
      const { features } = await settings.settings();
      if (!features.github) return ok(res, await github(false));

      const username = config.GITHUB_USERNAME || (await settings.getProfile())?.githubUsername || undefined;
      if (username !== githubUsername) {
        githubUsername = username;
        github = buildGitHub(username);
      }
      ok(res, await github());
    });
  contract.add(pub, '', 'get', '/sitemap', { summary: 'List indexable public page URLs' }, async (_req, res) => {
    const [rows, overrides] = await Promise.all([
      db.select({ slug: projects.slug, updatedAt: projects.updatedAt }).from(projects).where(publishedProject).orderBy(asc(projects.slug)),
      db.select({ route: seo.route, locale: seo.locale }).from(seo).where(sql`JSON_EXTRACT(${seo.payload}, '$.noIndex') = true`),
    ]);
    const blocked = new Set(
      overrides.map(row => {
        const normalizedRoute = row.route.replace(/^\/(en|vi)(?=\/|$)/, '') || '/';
        return row.locale + ':' + normalizedRoute;
      }),
    );
    const entries = [
      ...['/', '/about', '/projects', '/experience', '/services', '/contact', '/resume'].map(path => ({ path, lastModified: null })),
      ...rows.map(row => ({ path: '/projects/' + row.slug, lastModified: iso(row.updatedAt) })),
    ].flatMap(row => {
      const languages: Record<string, string> = {};
      if (!blocked.has('en:' + row.path)) languages.en = new URL(row.path, config.site).href;
      if (!blocked.has('vi:' + row.path)) languages.vi = new URL(row.path + '?lang=vi', config.site).href;
      return Object.values(languages).map(url => ({ ...row, url, languages }));
    });
    ok(res, entries);
  });
  contract.add(admin, '/admin', 'get', '/dashboard', { summary: 'Real traffic, conversion and CRM KPIs', query: dashboardQuery },
    async (req, res) => {
      const q = parse(dashboardQuery, req.query);
      const [stats, recentInquiries, updates] = await Promise.all([metrics.dashboard(q), crm.recent(), notifications.recent()]);
      ok(res, { ...stats, recentInquiries, notifications: updates });
    });
  versioned.use('/admin', admin);
  versioned.use(pub);
  app.use('/api/v1', versioned);
  app.use((_req, _res, next) => next(missing('Endpoint')));
  app.use(errors);
  return { app, media, notifications, drain: () => { draining = true; }, contract };
}
