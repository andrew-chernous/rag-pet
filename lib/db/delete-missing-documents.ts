import { notInArray, sql } from 'drizzle-orm';
import type { Db } from './client.ts';
import { documents } from './schema.ts';

/**
 * Deletes sources absent from a successful full scan of the entire index.
 * An empty list clears the index. Never pass partial results or a fallback after a scan error.
 * @returns The number of deleted documents, excluding cascaded chunks.
 * @throws If the database rejects the deletion.
 */
export async function deleteMissingDocuments(
    db: Pick<Db, 'delete'>,
    existingSources: readonly string[],
): Promise<number> {
    // Bind one array to avoid PostgreSQL's parameter limit on large scans.
    const sources = sql`(SELECT unnest(${sql.param(existingSources)}::text[]))`;
    const result = await db.delete(documents).where(notInArray(documents.source, sources));
    return result.rowCount ?? 0;
}
