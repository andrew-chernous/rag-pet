import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FakeEmbeddingProvider } from './embedding-provider.ts';

await test('matches vectors by text in either input order', async () => {
    const hello = [0.1, 0.2];
    const world = [0.3, 0.4];
    const provider = new FakeEmbeddingProvider(new Map([
        ['Hello', hello],
        ['World', world],
    ]));

    assert.deepEqual(await provider.embed(['World', 'Hello']), [world, hello]);
    assert.deepEqual(await provider.embed(['Hello', 'World']), [hello, world]);
});

await test('rejects a batch with a missing fixture', async () => {
    const provider = new FakeEmbeddingProvider(new Map());
    await assert.rejects(provider.embed(['Unknown']), /Missing embedding fixture/);
});
