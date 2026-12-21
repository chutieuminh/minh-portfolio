import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../src/config.js';
import { nextRetry } from '../src/jobs/notifications.js';
import { TelegramFailure } from '../src/integrations/telegram.js';
import { buildGitHub } from '../src/integrations/github.js';
import { conversion, dateRange } from '../src/modules/analytics.js';
import { validateTransition } from '../src/modules/crm.js';
import { detectMime } from '../src/modules/media.js';
import { date, githubUrl, profileInput, webUrl } from '../src/modules/content-schemas.js';

test('CRM rejects invalid transitions and requires cancellation and reopen reasons', () => {
  assert.throws(() => validateTransition('new', 'completed'), { status: 409 });
  assert.throws(() => validateTransition('quoted', 'cancelled'), { status: 422 });
  assert.throws(() => validateTransition('completed', 'consulting', '   '), { status: 422 });
  assert.doesNotThrow(() => validateTransition('cancelled', 'new', 'Customer resumed the project.'));
  assert.doesNotThrow(() => validateTransition('new', 'consulting'));
});

test('conversion and UTC boundaries use Vietnam calendar dates', () => {
  assert.equal(conversion(0, 0), null);
  assert.equal(conversion(1, 3), 33.33);
  assert.deepEqual(dateRange({ range: 'today', interval: 'daily' }, Date.parse('2026-12-18T17:01:00Z')), {
    startDate: '2026-12-19', endDate: '2026-12-19',
    from: '2026-12-18 17:00:00.000', to: '2026-12-19 17:00:00.000',
  });
  assert.throws(() => dateRange({ range: 'custom', from: '2024-01-01', to: '2026-01-01', interval: 'daily' }));
});

test('file signatures, date and link validators reject unsafe or invalid input', () => {
  assert.equal(detectMime(Buffer.from('%PDF-1.4\n%%EOF\n')), 'application/pdf');
  assert.equal(detectMime(Buffer.from('%PDF-1.4\n<script>')), undefined);
  assert.equal(detectMime(Buffer.from('MZ')), undefined);
  assert.equal(detectMime(Buffer.from('RIFF\x00\x00\x00\x00WEBP\x00')), 'image/webp');
  assert.equal(detectMime(Buffer.from('\x00\x00\x00\x18ftypisom')), 'video/mp4');
  assert.equal(detectMime(Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f])), 'video/webm');
  assert.equal(date.safeParse('2026-02-29').success, false);
  assert.equal(webUrl.safeParse('javascript:alert(1)').success, false);
  assert.equal(webUrl.safeParse('https://user:pass@example.test').success, false);
  assert.equal(webUrl.safeParse('https://example.test/demo').success, true);
  assert.equal(webUrl.safeParse('').success, false);
  assert.equal(githubUrl.safeParse('').success, false);
  assert.equal(profileInput.safeParse({
    fullName: 'Trần Ngọc Minh', initials: 'TNM',
    title: { en: 'Full-stack Web Developer', vi: 'Lập trình viên Web Full-stack' },
    headline: { en: 'Headline', vi: 'Tiêu đề' },
    shortBio: { en: 'Short bio', vi: 'Giới thiệu ngắn' },
    longBio: { en: '', vi: '' },
    location: { en: 'Hanoi, Vietnam', vi: 'Hà Nội, Việt Nam' },
    availability: 'open_to_work',
    availabilityNote: { en: '', vi: '' },
    focusAreas: { en: '', vi: '' },
    email: 'trnminh131@gmail.com', phone: '', githubUrl: '', githubUsername: 'chutieuminh', linkedinUrl: '',
  }).success, true);
});

test('Telegram backoff honors retry-after, terminal errors and retry limit', () => {
  assert.equal(nextRetry(1, new TelegramFailure('network_error'), 0), '1970-01-01 00:00:15.000');
  assert.equal(nextRetry(2, new TelegramFailure('rate_limited', 61), 0), '1970-01-01 00:01:01.000');
  assert.equal(nextRetry(5, new TelegramFailure('network_error'), 0), null);
  assert.equal(nextRetry(1, new TelegramFailure('denied', undefined, false), 0), null);
});

test('GitHub failure falls back and concurrent refresh is shared', async () => {
  let calls = 0;
  const get = buildGitHub('owner-user', async () => { calls++; return new Response('{}', { status: 429 }); });
  const [first, second] = await Promise.all([get(), get()]);
  assert.equal(first.available, false);
  assert.equal(first.publicRepos, null);
  assert.deepEqual(first, second);
  assert.equal(calls, 3);
  await get();
  assert.equal(calls, 3);
});

test('production requires HTTPS and a specific proxy IP', () => {
  const env = { NODE_ENV: 'production', DATABASE_URL: 'mysql://user:pass@db/portfolio' };
  assert.throws(() => readConfig(env));
  assert.throws(() => readConfig({ ...env, SITE_URL: 'https://example.test', TRUST_PROXY: '1' }));
  assert.equal(readConfig({ ...env, SITE_URL: 'https://example.test', TRUST_PROXY: '172.20.0.4' }).production, true);
});
