import { eq } from 'drizzle-orm';
import type { EmbeddedChunk } from '../embed-chunks.ts';
import type { Db } from './client.ts';
import { saveChunk } from './save-chunk.ts';
import { chunks, documents } from './schema.ts';

/**
 * Replaces an existing document's passages and checksum atomically.
 * Supply embeddings and a checksum from the same revision. An empty list clears all passages.
 * @throws If the document is missing or a database operation fails.
 */
export async function replaceDocumentChunks(
    db: Db,
    documentId: string,
    checksum: string,
    replacements: readonly EmbeddedChunk[],
): Promise<void> {
    await db.transaction(async (transaction) => {
        const target = eq(documents.id, documentId);
        // Serialize replacements even when the document has no chunks to lock.
        const [document] = await transaction.select({ id: documents.id }).from(documents).where(target).for('update');
        if (!document) throw new Error(`Document not found: ${documentId}`);

        await transaction.delete(chunks).where(eq(chunks.documentId, documentId));
        for (const chunk of replacements) {
            await saveChunk(transaction, documentId, chunk);
        }
        await transaction.update(documents).set({ checksum }).where(target);
    });
}
