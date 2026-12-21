import { drizzle } from 'drizzle-orm/mysql2';
import { createPool } from 'mysql2/promise';

export function createDatabase(url: string, connectionLimit = 10) {
  const pool = createPool({
    uri: url, connectionLimit, queueLimit: 40, connectTimeout: 5000,
    enableKeepAlive: true, timezone: 'Z',
  });
  return { db: drizzle(pool), pool };
}
export type Database = ReturnType<typeof createDatabase>['db'];
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
export type DatabaseWriter = Database | Transaction;
