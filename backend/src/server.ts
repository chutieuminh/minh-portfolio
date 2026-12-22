import { createServer } from 'node:http';
import { buildApp } from './app.js';
import { readConfig } from './config.js';
import { createDatabase } from './db/client.js';
import { logger } from './http.js';
import { startJobs } from './jobs/maintenance.js';

try {
  const config = readConfig();
  const { db, pool } = createDatabase(config.DATABASE_URL);
  const { app, media, notifications, drain } = buildApp(db, config);
  await media.init();
  const server = createServer({
    requestTimeout: 45_000, headersTimeout: 12_000, keepAliveTimeout: 6500, maxHeaderSize: 16 * 1024,
  }, app);
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(config.PORT, config.BIND_HOST, resolve);
  });
  logger.info({ port: config.PORT }, 'server_listening');
  const stopJobs = startJobs(db, config, media, notifications.processOne);
  let stopping = false;
  async function shutdown(signal: string) {
    if (stopping) return;
    stopping = true;
    drain();
    logger.info({ signal }, 'server_draining');
    const deadline = setTimeout(() => process.exit(1), 20000);
    deadline.unref();
    try {
      await Promise.all([stopJobs(), new Promise<void>(resolve => server.close(() => resolve()))]);
      await pool.end();
    } catch (error) {
      logger.error({ name: error instanceof Error ? error.name : undefined }, 'shutdown_failed');
      process.exitCode = 1;
    } finally {
      clearTimeout(deadline);
    }
  }
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => void shutdown(signal));
} catch (error) {
  logger.fatal({ name: error instanceof Error ? error.name : undefined }, 'startup_failed');
  process.exit(1);
}
