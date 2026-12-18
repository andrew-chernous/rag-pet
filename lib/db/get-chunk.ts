import { eq } from 'drizzle-orm';
import type { EmbeddedChunk } from '../embed-chunks.ts';
import type { Db } from './client.ts';
import { chunks, documents } from './schema.ts';

/**
 * Restores a passage and its source metadata, or returns undefined for an unknown UUID.
 * @throws If the UUID is invalid or the database query fails.
 */
export async function getChunk(db: Db, id: string): Promise<EmbeddedChunk | undefined> {
    const [row] = await db
        .select({
            content: chunks.content,
            source: documents.source,
            headingPath: chunks.headingPath,
            chunkIndex: chunks.chunkIndex,
            embedding: chunks.embedding,
        })
        .from(chunks)
        .innerJoin(documents, eq(chunks.documentId, documents.id))
        .where(eq(chunks.id, id));
    if (!row) return undefined;

    return {
        content: row.content,
        metadata: {
            source: row.source,
            headingPath: row.headingPath,
            chunkIndex: row.chunkIndex,
        },
        embedding: row.embedding,
    };
}
