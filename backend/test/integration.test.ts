import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { and, eq, sql } from 'drizzle-orm';
import { buildApp } from '../src/app.js';
import { readConfig } from '../src/config.js';
import { createDatabase } from '../src/db/client.js';
import { admins, adminSessions, cvCurrent, inquiries, notifications, now } from '../src/db/schema.js';
import { TelegramFailure } from '../src/integrations/telegram.js';
import { hashPassword } from '../src/modules/auth.js';

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl || !/^\/portfolio_test(?:_[a-z0-9]+)?$/.test(new URL(dbUrl).pathname) || process.env.NODE_ENV !== 'test') {
  throw new Error('Integration tests require NODE_ENV=test and a dedicated portfolio_test database.');
}
const { db, pool } = createDatabase(dbUrl);
const root = await mkdtemp(join(tmpdir(), 'portfolio-test-'));
const origin = 'http://localhost:3001';
const config = readConfig({
  NODE_ENV: 'test', DATABASE_URL: dbUrl, SITE_URL: origin, UPLOAD_DIR: root,
  ANALYTICS_ENABLED: 'true', TELEGRAM_BOT_TOKEN: '123:local-test-token', TELEGRAM_CHAT_ID: '-123',
});
const sent: string[] = [];
const runtime = buildApp(db, config, {
  telegram: async (_config, message) => {
    sent.push(message);
    if (sent.length === 1) throw new TelegramFailure('network_error');
  },
});
const username = 'owner@example.test';
const password = 'local-test-owner-password';
let base = '';
let cookie = '';
let visit = '';
let inquiryId = '';
let projectId = '';
let publishedSlug = '';
let server: ReturnType<typeof runtime.app.listen>;
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- assertions inspect heterogeneous API fixtures.
type Data = Record<string, any>;
async function call(path: string, options: { method?: string; body?: unknown; cookie?: string; origin?: string; key?: string; redirect?: RequestRedirect } = {}) {
  const body = options.body;
  const response = await fetch(base + path, {
    method: options.method ?? 'GET', redirect: options.redirect,
    headers: {
      Origin: options.origin ?? origin, 'User-Agent': 'Mozilla/5.0 Windows',
      ...(options.cookie ? { Cookie: options.cookie } : {}),
      ...(options.key ? { 'Idempotency-Key': options.key } : {}),
      ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  const type = response.headers.get('content-type') ?? '';
  const envelope = type.startsWith('application/json') ? await response.json() as Data : null;
  if (!envelope) await response.arrayBuffer();
  return { response, status: response.status, data: envelope?.data as Data, envelope };
}
const owner = (path: string, method = 'GET', body?: unknown) => call('/api/v1/admin' + path, { method, body, cookie });
const bilingual = (en: string, vi = en) => ({ en, vi });
const pdf = (locale: string, version: string, mime = 'application/pdf', content = '%PDF-1.4\n%%EOF\n') => {
  const form = new FormData();
  form.set('locale', locale); form.set('version', version);
  form.append('files', new Blob([content], { type: mime }), 'test.pdf');
  return form;
};

before(async () => {
  await runtime.media.init();
  await db.insert(admins).values({ id: 1, email: username, name: 'Test Owner', hash: await hashPassword(password) })
    .onDuplicateKeyUpdate({ set: { email: username, hash: await hashPassword(password) } });
  server = runtime.app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No server address');
  base = 'http://127.0.0.1:' + address.port;
});
after(async () => {
  if (server) await new Promise<void>(resolve => server.close(() => resolve()));
  await pool.end();
  await rm(root, { recursive: true, force: true });
});

test('readiness, contract, protected routes, CSRF, login and session expiry', async () => {
  assert.equal((await call('/readyz')).status, 200);
  const spec = await call('/api/v1/openapi.json');
  assert.equal(spec.envelope?.openapi, '3.1.0');
  assert.ok(spec.envelope?.paths['/admin/projects/{id}']);
  assert.equal((await call('/api/v1/admin/dashboard')).status, 401);
  const body = { email: username, password };
  assert.equal((await call('/api/v1/admin/auth/login', { method: 'POST', body, origin: 'https://untrusted.test' })).status, 403);
  assert.equal((await owner('/auth/login', 'POST', { ...body, password: 'wrong' })).status, 401);
  let result = await owner('/auth/login', 'POST', body);
  assert.equal(result.status, 200);
  assert.equal(result.data.user.role, 'owner');
  assert.equal(result.data.user.hash, undefined);
  const header = result.response.headers.get('Set-Cookie') ?? '';
  assert.match(header, /HttpOnly/i);
  assert.match(header, /SameSite=Strict/i);
  cookie = header.split(';')[0] ?? '';
  assert.equal((await owner('/auth/session')).status, 200);
  await db.update(adminSessions).set({ expiresAt: '2000-01-01 00:00:00.000' });
  assert.equal((await owner('/auth/session')).status, 401);
  result = await owner('/auth/login', 'POST', body);
  cookie = result.response.headers.get('Set-Cookie')?.split(';')[0] ?? '';
  assert.equal((await owner('/auth/session')).status, 200);
  const dashboard = await owner('/dashboard?range=custom&from=2000-01-01&to=2000-01-01');
  assert.equal(dashboard.status, 200);
  assert.equal(dashboard.data.kpis.conversionRate, null);
});

test('catalog persistence, project drafts, public media and redirects', async () => {
  const group = await owner('/skill-groups', 'POST', { name: bilingual('Frameworks'), description: bilingual('') });
  assert.equal(group.status, 201);
  const skill = await owner('/skills', 'POST', { groupId: group.data.id, name: 'Express' });
  assert.equal(skill.status, 201);
  const form = new FormData();
  form.set('folder', 'projects'); form.set('visibility', 'public');
  form.append('files', new Blob([Buffer.from('89504e470d0a1a0a0000000d494844520000000049454e44ae426082', 'hex')], { type: 'image/png' }), 'thumb.png');
  const asset = await owner('/media', 'POST', form);
  assert.equal(asset.status, 201);
  const caseStudy = {
    overview: bilingual('Architecture overview'), businessProblem: bilingual(''), objectives: [],
    myRole: bilingual(''), coreFeatures: [], systemArchitecture: bilingual(''),
    developmentChallenges: [], solutions: [], results: [],
  };
  const slug = 'test-project-' + randomUUID();
  const created = await owner('/projects', 'POST', {
    slug, title: bilingual('Project Alpha', 'Dự án Alpha'), summary: bilingual('Summary'), category: 'Backend',
    role: bilingual('Maintainer'), year: '2026', caseStudy, skillIds: [skill.data.id], thumbnailId: asset.data.id,
  });
  assert.equal(created.status, 201);
  projectId = created.data.id;
  assert.equal((await call('/api/v1/projects/' + slug)).status, 404);
  assert.equal((await call('/api/v1/media/' + asset.data.id)).status, 404);
  assert.equal((await owner('/projects/' + projectId, 'PATCH', { featured: true })).status, 422);
  assert.equal((await owner('/projects/' + projectId, 'PATCH', { status: 'published', featured: true })).status, 200);
  assert.equal((await call('/api/v1/projects/' + slug)).data.project.title.vi, 'Dự án Alpha');
  assert.equal((await call('/api/v1/media/' + asset.data.id)).status, 200);
  publishedSlug = slug + '-new';
  assert.equal((await owner('/projects/' + projectId, 'PATCH', { slug: publishedSlug })).status, 200);
  assert.equal((await call('/api/v1/projects/' + slug, { redirect: 'manual' })).status, 308);
  assert.equal((await call('/api/v1/projects?locale=vi&tech=Express&search=Alpha')).envelope?.meta.total, 1);
});

test('idempotent lead, rollback on invalid relationship, private attachment and Telegram retry', async () => {
  const page = await call('/api/v1/analytics/events', { method: 'POST', body: { eventType: 'page_view', route: '/contact', locale: 'en' } });
  assert.equal(page.status, 204);
  visit = page.response.headers.get('Set-Cookie')?.split(';')[0] ?? '';
  assert.match(visit, /^portfolio_visit=/);
  const projectEvent = { eventType: 'project_view', entityId: projectId, route: '/projects/' + publishedSlug, locale: 'en' };
  assert.equal((await call('/api/v1/analytics/events', {
    method: 'POST', cookie: visit, body: projectEvent,
  })).status, 204);
  assert.equal((await call('/api/v1/analytics/events', {
    method: 'POST', cookie: visit, body: { ...projectEvent, entityId: randomUUID() },
  })).status, 422);
  const body = { fullName: 'Test Client', email: 'client@example.test', type: 'general', brief: 'Private brief content only for owner.', privacyAccepted: true };
  const invalidId = randomUUID();
  const invalidLead = await call('/api/v1/inquiries', { method: 'POST', body: { ...body, serviceId: invalidId }, key: randomUUID() });
  assert.equal(invalidLead.status, 422);
  const form = () => {
    const f = new FormData();
    for (const [key, value] of Object.entries(body)) f.set(key, String(value));
    f.append('files', new Blob(['%PDF-1.4\n%%EOF\n'], { type: 'application/pdf' }), 'brief.pdf');
    return f;
  };
  const key = randomUUID();
  const outcomes = await Promise.all([1, 2].map(() => call('/api/v1/inquiries', { method: 'POST', body: form(), key, cookie: visit })));
  assert.deepEqual(outcomes.map(result => result.status).sort(), [200, 201]);
  inquiryId = outcomes[0]?.data.inquiryId;
  assert.equal(outcomes[1]?.data.inquiryId, inquiryId);
  assert.deepEqual(Object.keys(outcomes[0]?.data ?? {}).sort(), ['inquiryId', 'receivedAt', 'status']);
  const [row] = await db.select().from(inquiries).where(eq(inquiries.id, inquiryId));
  assert.equal(row?.status, 'new');
  const detail = await owner('/inquiries/' + inquiryId);
  assert.equal(detail.status, 200);
  const asset = detail.data.attachments[0];
  assert.equal((await call('/api/v1/media/' + asset.id)).status, 404);
  assert.equal((await call(asset.url)).status, 401);
  assert.equal((await call(asset.url, { cookie })).status, 200);
  assert.equal(await runtime.notifications.processOne(), true);
  const where = and(eq(notifications.inquiryId, inquiryId), eq(notifications.channel, 'telegram'));
  const [failed] = await db.select().from(notifications).where(where);
  assert.equal(failed?.status, 'pending');
  assert.equal(failed?.attempts, 1);
  await db.update(notifications).set({ nextAttemptAt: now(new Date(Date.now() - 3000)) }).where(where);
  assert.equal(await runtime.notifications.processOne(), true);
  const [done] = await db.select().from(notifications).where(where);
  assert.equal(done?.status, 'sent');
  assert.equal(done?.attempts, 2);
  assert.ok(sent.every(message => !message.includes(body.brief) && !message.includes(body.email)));
  assert.equal((await owner('/inquiries/' + inquiryId, 'PATCH', { status: 'completed' })).status, 409);
  assert.equal((await owner('/inquiries/' + inquiryId, 'PATCH', { status: 'cancelled' })).status, 422);
  assert.equal((await owner('/inquiries/' + inquiryId, 'PATCH', { status: 'consulting' })).status, 200);
  assert.equal((await owner('/inquiries/' + inquiryId + '/notes', 'POST', { content: 'Owner follow-up.' })).status, 201);
  assert.equal((await owner('/inquiries/' + inquiryId)).data.statusHistory.length, 2);
  const dashboard = await owner('/dashboard?range=today&interval=weekly');
  assert.equal(dashboard.status, 200);
  assert.equal(dashboard.data.kpis.sessions, 1);
  assert.equal(dashboard.data.kpis.projectViews, 1);
  assert.equal(dashboard.data.kpis.conversionRate, 100);
});

test('CV validation and concurrent publication leave one pointer; downloads count after stream completion', async () => {
  assert.equal((await owner('/cv', 'POST', pdf('vi', 'bad', 'application/pdf', '<script>'))).status, 415);
  const variants = await Promise.all([1, 2].map(n => owner('/cv', 'POST', pdf('vi', 'test-' + n + '-' + randomUUID()))));
  assert.ok(variants.every(result => result.status === 201));
  const publishing = await Promise.all(variants.map(result => owner('/cv/' + result.data.id + '/publish', 'POST')));
  assert.ok(publishing.every(result => result.status === 200));
  const rows = await db.select().from(cvCurrent).where(eq(cvCurrent.locale, 'vi'));
  assert.equal(rows.length, 1);
  assert.ok(variants.some(entry => entry.data.id === rows[0]?.versionId));
  await db.transaction(async tx => {
    await tx.update(cvCurrent).set({ versionId: null }).where(eq(cvCurrent.locale, 'vi'));
    tx.rollback();
  }).catch(() => undefined);
  assert.equal((await call('/api/v1/cv/vi')).data.id, rows[0]?.versionId);
  assert.equal((await call('/api/v1/cv/vi/view', { cookie: visit })).status, 200);
  assert.equal((await call('/api/v1/cv/vi')).data.downloadsCount, 0);
  assert.equal((await call('/api/v1/cv/vi/download', { cookie: visit })).status, 200);
  for (let i = 0; i < 10; i++) {
    if ((await call('/api/v1/cv/vi')).data.downloadsCount === 1) break;
    await sleep(30);
  }
  assert.equal((await call('/api/v1/cv/vi')).data.downloadsCount, 1);
  assert.equal((await owner('/auth/logout', 'POST')).status, 204);
  assert.equal((await owner('/auth/session')).status, 401);
  await db.execute(sql`SELECT 1`);
});
