import { eq } from 'drizzle-orm';
import type { Db } from './client.ts';
import { documents } from './schema.ts';

export interface DocumentSummary {
    id: string;
    source: string;
    checksum: string;
}

/**
 * Finds a document by source, or returns undefined when none is indexed.
 * @throws If the database query fails.
 */
export async function getDocumentBySource(db: Db, source: string): Promise<DocumentSummary | undefined> {
    const [document] = await db
        .select({
            id: documents.id,
            source: documents.source,
            checksum: documents.checksum,
        })
        .from(documents)
        .where(eq(documents.source, source));
    return document;
}
