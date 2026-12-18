import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { chunks, documents } from './db/schema.ts';
import { EMBEDDING_DIMENSIONS } from './embedding-model.ts';
import { FakeEmbeddingProvider } from './embedding-provider.ts';
import { ingestDirectory } from './ingest-directory.ts';

await test('rescans replace stale passages and prune missing files only after a complete scan', async (t) => {
    const testUrl = process.env.TEST_DATABASE_URL;
    if (!testUrl) return t.skip('Set TEST_DATABASE_URL to a migrated test database');

    const directory = await mkdtemp(join(tmpdir(), 'ingest-'));
    t.after(() => rm(directory, { recursive: true, force: true }));

    // Keep temp tables on one connection and forbid fallback to the shared index on reconnect.
    const url = new URL(testUrl);
    url.searchParams.set('options', '-c search_path=pg_temp');
    const pool = new Pool({ connectionString: url.href, max: 1 });
    t.after(() => pool.end());
    const db = drizzle(pool);
    await pool.query('CREATE TEMP TABLE documents (LIKE public.documents INCLUDING ALL)');
    await pool.query(`CREATE TEMP TABLE chunks (
        LIKE public.chunks INCLUDING ALL,
        FOREIGN KEY (document_id) REFERENCES pg_temp.documents(id) ON DELETE CASCADE
    )`);

    const routes = join(directory, 'routes.md');
    const redirects = join(directory, 'redirects.md');
    const vector = Array.from({ length: EMBEDDING_DIMENSIONS }, (_, index) => index);
    const provider = new FakeEmbeddingProvider(new Map([
        ['Keep', vector], ['Remove', vector], ['Redirect', vector],
    ]));
    // Each fixture section fits in one passage.
    const maxChunkSize = 100;
    const scan = () => ingestDirectory(db, directory, provider, maxChunkSize);
    const passages = () => db.select().from(chunks).orderBy(chunks.content);
    const sources = () => db.select().from(documents).orderBy(documents.source);
    const zero = { created: 0, updated: 0, skipped: 0, deleted: 0, failed: 0 };

    await writeFile(routes, '# Routes\nKeep\n## Old\nRemove');
    await writeFile(redirects, '# Redirects\nRedirect');
    assert.deepEqual(await scan(), { ...zero, created: 2 });
    const initial = await passages();
    assert.deepEqual(initial.map(row => row.content), ['Keep', 'Redirect', 'Remove']);
    assert.deepEqual(await scan(), { ...zero, skipped: 2 });
    assert.deepEqual(await passages(), initial);

    await writeFile(routes, '# Routes\nKeep');
    assert.deepEqual(await scan(), { ...zero, updated: 1, skipped: 1 });
    const updated = await passages();
    assert.deepEqual(updated.map(row => row.content), ['Keep', 'Redirect']);
    assert.deepEqual(updated.find(row => row.content === 'Redirect'), initial.find(row => row.content === 'Redirect'));

    const indexed = await sources();
    // No embedding fixture for this revision: keep the previous version searchable.
    await writeFile(routes, '# Routes\nUnavailable');
    assert.deepEqual(await scan(), { ...zero, failed: 1, skipped: 1 });
    assert.deepEqual(await sources(), indexed);
    assert.deepEqual(await passages(), updated);

    await rm(routes);
    await writeFile(redirects, 'Missing title');
    await assert.rejects(scan(), /No level-one heading/);
    assert.deepEqual(await sources(), indexed);
    assert.deepEqual(await passages(), updated);

    await writeFile(redirects, '# Redirects\nRedirect');
    assert.deepEqual(await scan(), { ...zero, deleted: 1, skipped: 1 });
    assert.deepEqual(await sources(), indexed.filter(row => row.source === redirects));
    assert.deepEqual(await passages(), initial.filter(row => row.content === 'Redirect'));
});
