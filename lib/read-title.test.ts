import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { readTitle } from './read-title.ts';

const dynamicRoutesFixture = path.join(import.meta.dirname, '../fixtures/dynamic-routes.md');
const redirectsFixture = path.join(import.meta.dirname, '../fixtures/redirects.md');

await test('should return the level-one heading when reading dynamic-routes.md', async () => {
    const title = await readTitle(dynamicRoutesFixture);
    assert.strictEqual(title, 'My First RAG Application');
});

await test('should return the level-one heading when reading redirects.md', async () => {
    const title = await readTitle(redirectsFixture);
    assert.strictEqual(title, 'Redirects');
});
