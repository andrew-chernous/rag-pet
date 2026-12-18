import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { eq, inArray } from 'drizzle-orm';
import { documentChecksum } from '../document-checksum.ts';
import { EMBEDDING_DIMENSIONS } from '../embedding-model.ts';
import { createDb } from './client.ts';
import { createDocumentWithChunks } from './create-document-with-chunks.ts';
import { chunks, documents } from './schema.ts';

function passage(source: string, content: string, chunkIndex = 0) {
    return {
        content,
        metadata: { source, headingPath: ['Routing'], chunkIndex },
        embedding: Array.from({ length: EMBEDDING_DIMENSIONS }, (_, index) => index),
    };
}

await test('commits the document with its chunks and rolls back a failed chunk insert', async (t) => {
    const testUrl = process.env.TEST_DATABASE_URL;
    if (!testUrl) return t.skip('Set TEST_DATABASE_URL to a migrated test database');

    const { db, pool } = createDb(testUrl);
    const source = `routes-${randomUUID()}.md`;
    const failedSource = `redirects-${randomUUID()}.md`;
    t.after(async () => {
        try {
            await db.delete(documents).where(inArray(documents.source, [source, failedSource]));
        } finally {
            await pool.end();
        }
    });

    const passages = [passage(source, 'Dynamic segments'), passage(source, 'Static segments', 1)];
    const checksum = documentChecksum(passages.map(chunk => chunk.content).join('\n'));
    const documentId = await createDocumentWithChunks(db, source, checksum, passages);

    const [document] = await db.select().from(documents).where(eq(documents.id, documentId));
    assert.deepEqual({ source: document.source, checksum: document.checksum }, { source, checksum });
    const rows = await db.select().from(chunks).where(eq(chunks.documentId, documentId)).orderBy(chunks.chunkIndex);
    assert.deepEqual(rows.map(row => row.content), passages.map(chunk => chunk.content));

    const first = passage(failedSource, `Temporary route ${randomUUID()}`);
    const invalid = { ...passage(failedSource, 'Invalid vector', 1), embedding: [1] };
    await assert.rejects(
        createDocumentWithChunks(db, failedSource, documentChecksum(`${first.content}\n${invalid.content}`), [first, invalid]),
        (error: unknown) => error instanceof Error && error.cause instanceof Error
            && error.cause.message === `expected ${EMBEDDING_DIMENSIONS} dimensions, not ${invalid.embedding.length}`,
    );

    assert.deepEqual(await db.select().from(documents).where(eq(documents.source, failedSource)), []);
    assert.deepEqual(await db.select().from(chunks).where(eq(chunks.content, first.content)), []);
});
