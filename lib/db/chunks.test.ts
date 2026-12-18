import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { eq } from 'drizzle-orm';
import { documentChecksum } from '../document-checksum.ts';
import { EMBEDDING_DIMENSIONS } from '../embedding-model.ts';
import { createDb } from './client.ts';
import { getChunk } from './get-chunk.ts';
import { saveChunk } from './save-chunk.ts';
import { documents } from './schema.ts';

await test('preserves the passage, heading path and vector after reconnecting', async (t) => {
    const testUrl = process.env.TEST_DATABASE_URL;
    if (!testUrl) {
        return t.skip('Set TEST_DATABASE_URL to a migrated test database');
    }

    const chunk = {
        content: 'Dynamic segments',
        metadata: { source: `routes-${randomUUID()}.md`, headingPath: ['Routing', 'Segments'], chunkIndex: 1 },
        // Distinct small integers survive pgvector's float32 conversion exactly.
        embedding: Array.from({ length: EMBEDDING_DIMENSIONS }, (_, index) => index),
    };

    let id: string;
    const writer = createDb(testUrl);
    try {
        const [document] = await writer.db
            .insert(documents)
            .values({ source: chunk.metadata.source, checksum: documentChecksum(chunk.content) })
            .returning({ id: documents.id });

        t.after(async () => {
            const cleanup = createDb(testUrl);
            try {
                await cleanup.db.delete(documents).where(eq(documents.id, document.id));
            } finally {
                await cleanup.pool.end();
            }
        });

        id = await saveChunk(writer.db, document.id, chunk);
    } finally {
        await writer.pool.end();
    }

    const reader = createDb(testUrl);
    try {
        assert.deepEqual(await getChunk(reader.db, id), chunk);
    } finally {
        await reader.pool.end();
    }
});
