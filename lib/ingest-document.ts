import { chunkDocument } from './chunk-document.ts';
import { cleanMarkdown } from './clean-markdown.ts';
import type { Db } from './db/client.ts';
import { createDocumentWithChunks } from './db/create-document-with-chunks.ts';
import { getDocumentBySource } from './db/get-document-by-source.ts';
import { replaceDocumentChunks } from './db/replace-document-chunks.ts';
import { documentChecksum } from './document-checksum.ts';
import { embedChunks } from './embed-chunks.ts';
import type { EmbeddingProvider } from './embedding-provider.ts';
import type { Document } from './markdown-loader.ts';

export type IngestionStatus = 'created' | 'updated' | 'skipped';

/**
 * Indexes one document, skipping sources whose cleaned text is unchanged.
 * The checksum and passages both derive from the same cleaned revision.
 * @throws If embedding or any database operation fails.
 */
export async function ingestDocument(
    db: Db,
    document: Document,
    provider: EmbeddingProvider,
    maxChunkSize: number,
): Promise<IngestionStatus> {
    const content = cleanMarkdown(document.content);
    const checksum = documentChecksum(content);

    const existing = await getDocumentBySource(db, document.metadata.source);
    if (existing?.checksum === checksum) return 'skipped';

    const chunks = chunkDocument({ ...document, content }, maxChunkSize);
    const embedded = await embedChunks(chunks, provider);

    if (!existing) {
        await createDocumentWithChunks(db, document.metadata.source, checksum, embedded);
        return 'created';
    }

    await replaceDocumentChunks(db, existing.id, checksum, embedded);
    return 'updated';
}
