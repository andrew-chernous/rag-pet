import type { EmbeddedChunk } from '../embed-chunks.ts';
import type { Db } from './client.ts';
import { chunks } from './schema.ts';

/**
 * Inserts a new passage with its source metadata and returns the generated UUID.
 * @throws If the insert fails, including when the vector has the wrong dimension.
 */
export async function saveChunk(db: Db, chunk: EmbeddedChunk): Promise<string> {
    const [row] = await db
        .insert(chunks)
        .values({
            content: chunk.content,
            source: chunk.metadata.source,
            headingPath: chunk.metadata.headingPath,
            chunkIndex: chunk.metadata.chunkIndex,
            embedding: chunk.embedding,
        })
        .returning({ id: chunks.id });

    return row.id;
}
