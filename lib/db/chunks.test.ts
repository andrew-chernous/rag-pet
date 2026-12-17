import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eq } from 'drizzle-orm';
import { EMBEDDING_DIMENSIONS } from '../embedding-model.ts';
import { createDb } from './client.ts';
import { getChunk } from './get-chunk.ts';
import { saveChunk } from './save-chunk.ts';
import { chunks } from './schema.ts';

await test('preserves the passage, heading path and vector after reconnecting', async (t) => {
    const testUrl = process.env.TEST_DATABASE_URL;
    if (!testUrl) {
        return t.skip('Set TEST_DATABASE_URL to a migrated test database');
    }

    const chunk = {
        content: 'Dynamic segments',
        metadata: { source: 'routes.md', headingPath: ['Routing', 'Segments'], chunkIndex: 1 },
        // Distinct small integers survive pgvector's float32 conversion exactly.
        embedding: Array.from({ length: EMBEDDING_DIMENSIONS }, (_, index) => index),
    };

    let id: string | undefined;
    t.after(async () => {
        if (!id) return;
        const cleanup = createDb(testUrl);
        try {
            await cleanup.db.delete(chunks).where(eq(chunks.id, id));
        } finally {
            await cleanup.pool.end();
        }
    });

    const writer = createDb(testUrl);
    try {
        id = await saveChunk(writer.db, chunk);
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
