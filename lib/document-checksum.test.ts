import assert from 'node:assert/strict';
import { test } from 'node:test';
import { documentChecksum } from './document-checksum.ts';

await test('identical document text produces the same checksum', () => {
    const content = '# Routes\nDynamic segments';
    assert.strictEqual(documentChecksum(content), documentChecksum(content));
});

await test('changing one letter changes the checksum', () => {
    assert.notStrictEqual(documentChecksum('hello'), documentChecksum('Hello'));
});

await test('returns the 64 hexadecimal characters of the SHA-256 digest', () => {
    const expected = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';
    assert.strictEqual(documentChecksum('hello'), expected);
});
