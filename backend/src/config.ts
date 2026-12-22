import { isIP } from 'node:net';
import { z } from 'zod';

const optional = z.preprocess(value => value === '' ? undefined : value, z.string().optional());
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  BIND_HOST: z.string().refine(host => isIP(host) !== 0).default('0.0.0.0'),
  DATABASE_URL: z.url({ protocol: /^mysql$/ }),
  SITE_URL: z.url({ protocol: /^https?$/ }).default('http://localhost:3001'),
  CORS_ORIGINS: optional,
  TRUST_PROXY: optional,
  UPLOAD_DIR: z.string().min(1).default('./uploads'),
  ANALYTICS_ENABLED: z.enum(['true', 'false']).default('false'),
  ANALYTICS_RETENTION_DAYS: z.coerce.number().int().min(7).max(365).default(90),
  GITHUB_USERNAME: z.preprocess(v => v === '' ? undefined : v,
    z.string().regex(/^[a-z\d](?:[a-z\d-]{0,38})$/i).optional()),
  TELEGRAM_BOT_TOKEN: optional,
  TELEGRAM_CHAT_ID: optional,
  CLAMD_HOST: optional,
  CLAMD_PORT: z.coerce.number().int().min(1).max(65535).default(3310),
});
export function readConfig(input: NodeJS.ProcessEnv = process.env) {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new Error('Invalid environment keys: ' + parsed.error.issues.map(i => i.path.join('.')).join(', '));
  const env = parsed.data;
  const production = env.NODE_ENV === 'production';
  const site = new URL(env.SITE_URL);
  const origins = new Set([site.origin, ...(env.CORS_ORIGINS ?? '').split(',').map(s => s.trim()).filter(Boolean)]);
  const trustedProxy = env.TRUST_PROXY;
  if (site.pathname !== '/' || site.search || site.hash || site.username || site.password ||
    [...origins].some(origin => {
      try {
        const url = new URL(origin);
        return url.origin !== origin || !['http:', 'https:'].includes(url.protocol) || (production && url.protocol !== 'https:');
      } catch { return true; }
    }) || (trustedProxy && !isIP(trustedProxy)) || (production && !trustedProxy)) {
    throw new Error('Invalid site origin, CORS origin or proxy address');
  }
  if (Boolean(env.TELEGRAM_CHAT_ID) !== Boolean(env.TELEGRAM_BOT_TOKEN) ||
      (env.TELEGRAM_BOT_TOKEN && !/^\d+:[\w-]+$/.test(env.TELEGRAM_BOT_TOKEN)) ||
      (env.TELEGRAM_CHAT_ID && !/^-?\d+$/.test(env.TELEGRAM_CHAT_ID))) {
    throw new Error('Invalid Telegram configuration');
  }
  return { ...env, production, site, origins, trustedProxy, analytics: env.ANALYTICS_ENABLED === 'true' && env.NODE_ENV !== 'development' };
}
export type Config = ReturnType<typeof readConfig>;
