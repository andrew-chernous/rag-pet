import type { EmbeddedChunk } from '../embed-chunks.ts';
import type { Db } from './client.ts';
import { chunks } from './schema.ts';

/**
 * Stores a passage and returns its UUID. The parent document determines the source, not chunk metadata.
 * @throws If the insert fails, including a missing document or incorrect vector dimension.
 */
export async function saveChunk(db: Pick<Db, 'insert'>, documentId: string, chunk: EmbeddedChunk): Promise<string> {
    const [row] = await db
        .insert(chunks)
        .values({
            documentId,
            content: chunk.content,
            headingPath: chunk.metadata.headingPath,
            chunkIndex: chunk.metadata.chunkIndex,
            embedding: chunk.embedding,
        })
        .returning({ id: chunks.id });

    return row.id;
}
