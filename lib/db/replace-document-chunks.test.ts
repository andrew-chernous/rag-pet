import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { eq, inArray } from 'drizzle-orm';
import { documentChecksum } from '../document-checksum.ts';
import { EMBEDDING_DIMENSIONS } from '../embedding-model.ts';
import { createDb } from './client.ts';
import { replaceDocumentChunks } from './replace-document-chunks.ts';
import { saveChunk } from './save-chunk.ts';
import { chunks, documents } from './schema.ts';

function passage(source: string, content: string, chunkIndex = 0) {
    return {
        content,
        metadata: { source, headingPath: ['Routing'], chunkIndex },
        embedding: Array.from({ length: EMBEDDING_DIMENSIONS }, (_, index) => index),
    };
}

await test('replaces only the target document and rolls back a failed second insert', async (t) => {
    const testUrl = process.env.TEST_DATABASE_URL;
    if (!testUrl) return t.skip('Set TEST_DATABASE_URL to a migrated test database');

    const { db, pool } = createDb(testUrl);
    const source = `routes-${randomUUID()}.md`;
    const otherSource = `redirects-${randomUUID()}.md`;
    const original = 'Old route';
    const other = 'Redirect';
    t.after(async () => {
        try {
            await db.delete(documents).where(inArray(documents.source, [source, otherSource]));
        } finally {
            await pool.end();
        }
    });

    const [target] = await db.insert(documents).values({ source, checksum: documentChecksum(original) }).returning();
    const [neighbor] = await db.insert(documents)
        .values({ source: otherSource, checksum: documentChecksum(other) }).returning();
    await saveChunk(db, target.id, passage(source, original));
    await saveChunk(db, neighbor.id, passage(otherSource, other));

    async function snapshot(id: string) {
        const [document] = await db.select().from(documents).where(eq(documents.id, id));
        const rows = await db.select().from(chunks).where(eq(chunks.documentId, id)).orderBy(chunks.chunkIndex);
        return { document, rows };
    }

    const untouched = await snapshot(neighbor.id);
    const replacement = passage(source, 'New route');
    const checksum = documentChecksum(replacement.content);
    await replaceDocumentChunks(db, target.id, checksum, [replacement]);

    const committed = await snapshot(target.id);
    assert.equal(committed.document.checksum, checksum);
    assert.deepEqual(committed.rows.map(row => row.content), [replacement.content]);
    assert.deepEqual(await snapshot(neighbor.id), untouched);

    const first = passage(source, 'Temporary route');
    const invalid = { ...passage(source, 'Invalid vector', 1), embedding: [1] };
    await assert.rejects(
        replaceDocumentChunks(db, target.id, documentChecksum('Temporary route\nInvalid vector'), [first, invalid]),
        (error: unknown) => error instanceof Error && error.cause instanceof Error
            && error.cause.message === `expected ${EMBEDDING_DIMENSIONS} dimensions, not ${invalid.embedding.length}`,
    );
    assert.deepEqual(await snapshot(target.id), committed);
    assert.deepEqual(await snapshot(neighbor.id), untouched);
});
