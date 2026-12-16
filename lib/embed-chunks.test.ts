import assert from 'node:assert/strict';
import { test } from 'node:test';
import { embedChunks } from './embed-chunks.ts';
import { FakeEmbeddingProvider } from './embedding-provider.ts';

const routes = {
    content: 'Dynamic segments',
    metadata: { source: 'routes.md', headingPath: ['Routes'], chunkIndex: 0 },
};
const redirects = {
    content: 'Redirect to a URL',
    metadata: { source: 'redirects.md', headingPath: ['Redirects'], chunkIndex: 0 },
};

await test('pairs each chunk with its vector in input order across documents', async () => {
    const routeVector = [1, 0];
    const redirectVector = [0, 1];
    const provider = new FakeEmbeddingProvider(new Map([
        [routes.content, routeVector],
        [redirects.content, redirectVector],
    ]));

    assert.deepEqual(await embedChunks([redirects, routes], provider), [
        { ...redirects, embedding: redirectVector },
        { ...routes, embedding: routeVector },
    ]);
});

await test('rejects incomplete batches instead of attaching missing vectors', async () => {
    const provider = { embed: async () => [ [1, 0] ] };
    await assert.rejects(embedChunks([routes, redirects], provider), /Expected 2 embeddings, received 1/);
});
