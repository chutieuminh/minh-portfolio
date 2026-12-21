import { eq } from 'drizzle-orm';
import { readConfig } from './config.js';
import { createDatabase } from './db/client.js';
import { services, singleton } from './db/schema.js';

const config = readConfig();
if (config.NODE_ENV !== 'development' || process.env.ALLOW_DEV_SEED !== 'true') {
  throw new Error('Seed requires NODE_ENV=development and ALLOW_DEV_SEED=true.');
}
const { db, pool } = createDatabase(config.DATABASE_URL, 1);
try {
  await db.insert(singleton).values({ key: 'settings', payload: { siteName: 'Trần Ngọc Minh (Development)' } })
    .onDuplicateKeyUpdate({ set: { key: "settings" } });
  const trainingServices = [
    ['website-design', 'Website Design', 'Thiết kế website'],
    ['web-development', 'Web Development', 'Phát triển website'],
    ['website-deployment', 'Website Deployment', 'Triển khai website'],
    ['website-maintenance', 'Website Maintenance', 'Bảo trì website'],
  ] as const;
  for (const [index, [slug, en, vi]] of trainingServices.entries()) {
    const [exists] = await db.select({ id: services.id }).from(services).where(eq(services.slug, slug));
    if (!exists) await db.insert(services).values({
      id: '11111111-1111-4111-8111-' + String(index + 1).padStart(12, '0'),
      slug, status: 'draft', sortOrder: index,
      payload: { title: { en, vi }, summary: { en, vi }, description: { en, vi },
        deliverables: [], processSteps: [], ctaUrl: '/contact' },
    });
  }
  console.info('Development seed complete');
} finally { await pool.end(); }
