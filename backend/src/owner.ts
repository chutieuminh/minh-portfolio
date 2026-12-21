import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { readConfig } from './config.js';
import { createDatabase } from './db/client.js';
import { admins, adminSessions } from './db/schema.js';
import { hashPassword } from './modules/auth.js';

const provision = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  name: z.string().trim().min(1).max(120),
  password: z.string().min(16).max(256),
});
try {
  const input = provision.parse({
    email: process.env.OWNER_EMAIL,
    name: process.env.OWNER_NAME,
    password: readFileSync(0, 'utf8').replace(/\r?\n$/, ''),
  });
  const { db, pool } = createDatabase(readConfig().DATABASE_URL, 1);
  try {
    const record = { email: input.email, name: input.name, hash: await hashPassword(input.password) };
    await db.transaction(async tx => {
      await tx.insert(admins).values({ id: 1, ...record }).onDuplicateKeyUpdate({ set: record });
      await tx.delete(adminSessions).where(eq(adminSessions.adminId, 1));
    });
    console.info('Owner provisioned. Existing sessions revoked.');
  } finally { await pool.end(); }
} catch {
  console.error('Owner provisioning failed. Check OWNER_EMAIL, OWNER_NAME, stdin password (16–256 characters), and database.');
  process.exitCode = 1;
}
