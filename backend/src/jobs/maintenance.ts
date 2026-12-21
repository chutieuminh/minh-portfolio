import { lt } from 'drizzle-orm';
import type { Config } from '../config.js';
import type { Database } from '../db/client.js';
import { adminSessions, analytics, authThrottle, now, trafficSessions } from '../db/schema.js';
import { logger } from '../http.js';
import type { MediaStore } from '../modules/media.js';

export function startJobs(db: Database, config: Config, media: MediaStore, processOne: () => Promise<boolean>) {
  let telegramRun: Promise<void> | undefined;
  let upkeepRun: Promise<void> | undefined;
  const telegram = setInterval(() => {
    telegramRun ??= (async () => {
      for (let i = 0; i < 8; i++) if (!await processOne()) break;
    })().catch(() => logger.error('telegram_worker_failed')).finally(() => { telegramRun = undefined; });
  }, 3000);
  async function maintain() {
    const cutoff = now(new Date(Date.now() - config.ANALYTICS_RETENTION_DAYS * 86_400_000));
    await db.delete(adminSessions).where(lt(adminSessions.expiresAt, now())).limit(500);
    await db.delete(authThrottle).where(lt(authThrottle.expiresAt, now())).limit(500);
    await db.delete(analytics).where(lt(analytics.createdAt, cutoff)).limit(1000);
    await db.delete(trafficSessions).where(lt(trafficSessions.lastSeenAt, cutoff)).limit(500);
    await media.cleanOrphans();
  }
  function upkeep() {
    upkeepRun ??= maintain().catch(() => logger.error('maintenance_failed')).finally(() => { upkeepRun = undefined; });
  }
  upkeep();
  const maintenance = setInterval(upkeep, 15 * 60_000);
  telegram.unref();
  maintenance.unref();
  return async () => {
    clearInterval(telegram);
    clearInterval(maintenance);
    await Promise.allSettled([telegramRun, upkeepRun]);
  };
}
