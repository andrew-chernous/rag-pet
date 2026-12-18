import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sql } from 'drizzle-orm';
import { documentChecksum } from '../document-checksum.ts';
import { EMBEDDING_DIMENSIONS } from '../embedding-model.ts';
import { createDb } from './client.ts';
import { deleteMissingDocuments } from './delete-missing-documents.ts';
import { chunks, documents } from './schema.ts';

await test('a full scan removes only missing documents and their chunks, even for an empty collection', async (t) => {
    const testUrl = process.env.TEST_DATABASE_URL;
    if (!testUrl) return t.skip('Set TEST_DATABASE_URL to a migrated test database');

    const { db, pool } = createDb(testUrl);
    t.after(() => pool.end());

    await db.transaction(async (transaction) => {
        // Shadow the shared index on this connection so even an empty scan cannot clear other tests' data.
        await transaction.execute(sql`CREATE TEMP TABLE documents (LIKE public.documents INCLUDING ALL) ON COMMIT DROP`);
        await transaction.execute(sql`CREATE TEMP TABLE chunks (
            LIKE public.chunks INCLUDING ALL,
            FOREIGN KEY (document_id) REFERENCES pg_temp.documents(id) ON DELETE CASCADE
        ) ON COMMIT DROP`);

        const sources = ['A.md', 'B.md', 'C.md'];
        const rows = await transaction.insert(documents)
            .values(sources.map(source => ({ source, checksum: documentChecksum(source) })))
            .returning();
        const embedding = Array.from({ length: EMBEDDING_DIMENSIONS }, (_, index) => index);
        await transaction.insert(chunks).values(rows.flatMap(({ id, source }) =>
            [0, 1].map(chunkIndex => ({ documentId: id, content: source, chunkIndex, embedding })),
        ));

        const remaining = ['A.md', 'C.md'];
        assert.equal(await deleteMissingDocuments(transaction, remaining), 1);
        const kept = await transaction.select().from(documents).orderBy(documents.source);
        assert.deepEqual(kept.map(row => row.source), remaining);
        const passages = await transaction.select({ content: chunks.content }).from(chunks).orderBy(chunks.content);
        assert.deepEqual(passages.map(row => row.content), ['A.md', 'A.md', 'C.md', 'C.md']);

        assert.equal(await deleteMissingDocuments(transaction, remaining), 0);
        assert.equal(await deleteMissingDocuments(transaction, []), remaining.length);
        assert.deepEqual(await transaction.select().from(documents), []);
        assert.deepEqual(await transaction.select().from(chunks), []);
    });
});
