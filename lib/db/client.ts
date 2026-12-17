import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

/**
 * Drizzle handle for queries that share a caller-managed pool.
 */
export type Db = ReturnType<typeof createDb>['db'];

/**
 * Creates an independent pool. The caller must close it with pool.end().
 * An explicit URL lets integration tests connect without changing the application environment.
 * @throws If the supplied URL or its DATABASE_URL default is missing or empty.
 */
export function createDb(databaseUrl = process.env.DATABASE_URL) {
    if (!databaseUrl) {
        throw new Error('A database URL is required');
    }

    const pool = new Pool({ connectionString: databaseUrl });
    const db = drizzle(pool);

    return { db, pool };
}
