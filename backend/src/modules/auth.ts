import { randomBytes } from 'node:crypto';
import { Algorithm, hash, verify } from '@node-rs/argon2';
import { and, eq, gt, sql } from 'drizzle-orm';
import { parseCookie } from 'cookie';
import { type Request, type RequestHandler, type Router } from 'express';
import { z } from 'zod';
import type { Config } from '../config.js';
import type { Database } from '../db/client.js';
import { admins, adminSessions, authThrottle, now } from '../db/schema.js';
import { type Contract, HttpError, ok, parse, sha256 } from '../http.js';

const sessionSeconds = 8 * 60 * 60;
export const loginBody = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(1).max(256),
});
const ownerResponse = z.object({ user: z.object({
  id: z.string(), email: z.email(), name: z.string(), role: z.literal('owner'),
}) });
export const hashPassword = (password: string) => hash(password, {
  algorithm: Algorithm.Argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1,
});
const unauthorized = () => new HttpError(401, 'UNAUTHORIZED', 'Authentication required or credentials invalid.');

export function buildAuth(db: Database, config: Config) {
  const cookieName = config.production ? '__Host-portfolio_owner' : 'portfolio_owner';
  const options = { httpOnly: true, secure: config.production, sameSite: 'strict' as const, path: '/' };
  const cookie = (req: Request) => parseCookie(req.headers.cookie ?? '')[cookieName];
  function tokenHash(req: Request) {
    const token = cookie(req);
    return token && /^[\w-]{43}$/.test(token) ? sha256(token) : undefined;
  }
  async function session(req: Request) {
    const id = tokenHash(req);
    if (!id) return;
    const [row] = await db.select({ id: admins.id, email: admins.email, name: admins.name })
      .from(adminSessions).innerJoin(admins, eq(admins.id, adminSessions.adminId))
      .where(and(eq(adminSessions.id, id), gt(adminSessions.expiresAt, now()))).limit(1);
    if (row) return { ...row, id: String(row.id), role: 'owner' as const };
  }
  const requireOwner: RequestHandler = async (req, res, next) => {
    const user = await session(req);
    if (!user) throw unauthorized();
    res.locals.owner = user;
    next();
  };
  const checkOrigin: RequestHandler = (req, _res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const origin = req.get('Origin');
      if (!origin || !config.origins.has(origin) || req.get('Sec-Fetch-Site') === 'cross-site') {
        throw new HttpError(403, 'ORIGIN_DENIED', 'Request origin is not allowed.');
      }
    }
    next();
  };
  let dummyHash: Promise<string> | undefined;
  let activeLogins = 0;
  async function checkThrottle(scope: string, limit: number) {
    const bucket = Math.floor(Date.now() / 900_000);
    const key = sha256(scope + ':' + bucket);
    await db.insert(authThrottle).values({ key, hits: 1, expiresAt: now(new Date((bucket + 1) * 900_000)) })
      .onDuplicateKeyUpdate({ set: { hits: sql`${authThrottle.hits} + 1` } });
    const [row] = await db.select({ hits: authThrottle.hits }).from(authThrottle).where(eq(authThrottle.key, key));
    if ((row?.hits ?? 0) > limit) throw new HttpError(429, 'LOGIN_RATE_LIMIT', 'Try again in a few minutes.');
  }
  function routes(router: Router, contract: Contract) {
    contract.add(router, '/admin', 'post', '/auth/login', { summary: 'Sign in as owner', body: loginBody, response: ownerResponse },
      async (req, res) => {
        const input = parse(loginBody, req.body);
        await checkThrottle('ip:' + req.ip, 8);
        await checkThrottle('owner', 80);
        if (activeLogins >= 3) throw new HttpError(429, 'LOGIN_BUSY', 'Try again shortly.');
        activeLogins++;
        try {
          const [admin] = await db.select().from(admins).where(eq(admins.id, 1));
          const storedHash = admin?.hash ?? await (dummyHash ??= hashPassword(randomBytes(32).toString('base64url')));
          const valid = await verify(storedHash, input.password);
          if (!valid || !admin || admin.email !== input.email) throw unauthorized();
          const token = randomBytes(32).toString('base64url');
          await db.transaction(async tx => {
            // Serialize credential rotation and sign-in.
            const [current] = await tx.select().from(admins).where(eq(admins.id, admin.id)).for('update');
            if (current?.hash !== admin.hash || current.email !== admin.email) throw unauthorized();
            const previous = tokenHash(req);
            if (previous) await tx.delete(adminSessions).where(eq(adminSessions.id, previous));
            await tx.insert(adminSessions).values({
              id: sha256(token), adminId: admin.id, expiresAt: now(new Date(Date.now() + sessionSeconds * 1000)),
            });
          });
          res.cookie(cookieName, token, { ...options, maxAge: sessionSeconds * 1000 });
          ok(res, { user: { id: String(admin.id), email: admin.email, name: admin.name, role: 'owner' } });
        } finally { activeLogins--; }
      });
    router.use(requireOwner);
    contract.add(router, '/admin', 'get', '/auth/session', { summary: 'Current owner session', response: ownerResponse },
      (_req, res) => ok(res, { user: res.locals.owner }));
    contract.add(router, '/admin', 'post', '/auth/logout', { summary: 'End current owner session', status: 204 },
      async (req, res) => {
        const current = tokenHash(req);
        if (current) await db.delete(adminSessions).where(eq(adminSessions.id, current));
        res.clearCookie(cookieName, options).status(204).end();
      });
  }
  return { routes, session, checkOrigin };
}
export type Auth = ReturnType<typeof buildAuth>;
