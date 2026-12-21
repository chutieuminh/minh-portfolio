import { createConnection } from 'mysql2/promise';
import { drizzle } from 'drizzle-orm/mysql2';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import { readConfig } from './config.js';

try {
  const connection = await createConnection(readConfig().DATABASE_URL);
  try {
    const [rows] = await connection.query('SELECT GET_LOCK(?, 30) AS locked', ['portfolio_schema_migration']);
    if (!Array.isArray(rows) || !(rows[0] as { locked?: number } | undefined)?.locked) {
      throw new Error('Migration lock unavailable');
    }
    await migrate(drizzle(connection), { migrationsFolder: './migrations' });
    console.info('Database migration complete');
  } finally {
    await connection.end();
  }
} catch (error) {
  console.error('Database migration failed', error instanceof Error ? error.name : '');
  process.exitCode = 1;
}
