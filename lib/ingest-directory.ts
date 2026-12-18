import type { Db } from './db/client.ts';
import { deleteMissingDocuments } from './db/delete-missing-documents.ts';
import type { EmbeddingProvider } from './embedding-provider.ts';
import { ingestDocument } from './ingest-document.ts';
import { loadMarkdownFiles } from './markdown-loader.ts';

/** Document counts for one full scan. Deleted sources are not part of the scanned file count. */
export type IngestionReport = {
    created: number;
    updated: number;
    skipped: number;
    deleted: number;
    failed: number;
};

/**
 * Synchronizes an entire index with one directory of Markdown files, excluding subdirectories.
 * Use a stable directory path and do not overlap runs. An empty scan clears the index.
 * Failed documents stay in the source list so their previous passages survive.
 * @throws If scanning or deleting missing sources fails. Individual ingestion failures are counted instead.
 */
export async function ingestDirectory(
    db: Db,
    directory: string,
    provider: EmbeddingProvider,
    maxChunkSize: number,
): Promise<IngestionReport> {
    const documents = await loadMarkdownFiles(directory);
    const sources = documents.map(document => document.metadata.source);
    const report: IngestionReport = { created: 0, updated: 0, skipped: 0, deleted: 0, failed: 0 };

    for (const document of documents) {
        try {
            const status = await ingestDocument(db, document, provider, maxChunkSize);
            report[status]++;
        } catch {
            report.failed++;
        }
    }

    report.deleted = await deleteMissingDocuments(db, sources);
    return report;
}
