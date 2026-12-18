import type { EmbeddedChunk } from '../embed-chunks.ts';
import type { Db } from './client.ts';
import { saveChunk } from './save-chunk.ts';
import { documents } from './schema.ts';

/**
 * Creates a document and its prepared passages atomically, returning the document UUID.
 * The checksum and passages must come from the same revision of the source.
 * @throws If the source already exists or any database operation fails.
 */
export async function createDocumentWithChunks(
    db: Db,
    source: string,
    checksum: string,
    chunks: readonly EmbeddedChunk[],
): Promise<string> {
    return await db.transaction(async (transaction) => {
        const [document] = await transaction
            .insert(documents)
            .values({ source, checksum })
            .returning({ id: documents.id });

        for (const chunk of chunks) {
            await saveChunk(transaction, document.id, chunk);
        }

        return document.id;
    });
}
