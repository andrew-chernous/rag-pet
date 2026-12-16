import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OpenRouterEmbeddingProvider } from './openrouter-embedding-provider.ts';

await test('restores input order when OpenRouter returns reversed indices', async (t) => {
    const previousKey = process.env.OPENROUTER_API_KEY;
    process.env.OPENROUTER_API_KEY = 'offline-test';
    t.after(() => {
        if (previousKey === undefined) delete process.env.OPENROUTER_API_KEY;
        else process.env.OPENROUTER_API_KEY = previousKey;
    });

    const first = [1, 0];
    const second = [0, 1];
    t.mock.method(globalThis, 'fetch', async () => Response.json({
        object: 'list',
        model: 'openai/text-embedding-3-small',
        data: [
            { object: 'embedding', index: 1, embedding: second },
            { object: 'embedding', index: 0, embedding: first },
        ],
        usage: { prompt_tokens: 2, total_tokens: 2 },
    }));

    const provider = new OpenRouterEmbeddingProvider();
    assert.deepEqual(await provider.embed(['Hello', 'World']), [first, second]);
});
