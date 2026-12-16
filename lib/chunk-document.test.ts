import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chunkDocument } from './chunk-document.ts';

const metadata = { title: 'NestJS', source: 'nestjs.md' };

await test('flushes text under its own heading before replacing siblings or parents', () => {
    const content = [
        '# NestJS',
        '## Controllers',
        'Handle requests.',
        '### Routing',
        '#### Wildcards',
        'Match paths.',
        '### Request Object',
        'Read headers.',
        '## Providers',
        'Inject services.',
    ].join('\n');

    const chunks = chunkDocument({ content, metadata }, content.length);
    assert.deepStrictEqual(chunks.map(chunk => chunk.content), [
        'Handle requests.', 'Match paths.', 'Read headers.', 'Inject services.',
    ]);
    assert.deepStrictEqual(chunks.map(chunk => chunk.metadata.headingPath), [
        ['NestJS', 'Controllers'],
        ['NestJS', 'Controllers', 'Routing', 'Wildcards'],
        ['NestJS', 'Controllers', 'Request Object'],
        ['NestJS', 'Providers'],
    ]);
    assert.deepStrictEqual(chunks.map(chunk => chunk.metadata.chunkIndex), [0, 1, 2, 3]);
});

await test('keeps the final sentence and independent paths for every part of a long nested section', () => {
    const body = 'First part.Next part.🚀 Done.';
    const content = `# NestJS\n## Controllers\n### Routing\n\n${body}\n`;
    const maxChunkSize = 'First part.'.length;
    const chunks = chunkDocument({ content, metadata }, maxChunkSize);

    assert.deepStrictEqual(chunks.map(chunk => chunk.content), ['First part.', 'Next part.🚀', ' Done.']);
    assert.strictEqual(chunks.map(chunk => chunk.content).join(''), body);
    for (const [chunkIndex, chunk] of chunks.entries()) {
        assert.deepStrictEqual(chunk.metadata, {
            source: metadata.source,
            headingPath: ['NestJS', 'Controllers', 'Routing'],
            chunkIndex,
        });
    }
    assert.notStrictEqual(chunks[0].metadata.headingPath, chunks[1].metadata.headingPath);
});

await test('removes closing heading markers without losing literal hashes', () => {
    const content = '# NestJS\n## C# ##  \nBody';
    const chunks = chunkDocument({ content, metadata }, content.length);
    assert.deepStrictEqual(chunks[0].metadata.headingPath, ['NestJS', 'C#']);
});

await test('keeps Unicode line separators within a heading like the document loader', () => {
    const title = 'Alpha\u2028Beta';
    const content = `# ${title}\n## Child\nBody`;
    const chunks = chunkDocument({ content, metadata: { ...metadata, title } }, content.length);
    assert.deepStrictEqual(chunks[0].metadata.headingPath, [title, 'Child']);
});

await test('skips missing levels and retains heading-like lines inside fenced examples', () => {
    const example = '```md\n# Example\n```';
    const content = ['# NestJS', '### First', '```md', '# Example', '```', '### Second', 'Text'].join('\r\n');
    const chunks = chunkDocument({ content, metadata }, content.length);
    assert.deepStrictEqual(chunks.map(chunk => chunk.metadata.headingPath), [
        ['NestJS', 'First'],
        ['NestJS', 'Second'],
    ]);
    assert.strictEqual(chunks[0].content, example);
});

await test('keeps introductory text without inventing a parent and skips blank sections', () => {
    const content = 'Intro\n# NestJS\n\n## Empty\n  ';
    assert.deepStrictEqual(chunkDocument({ content, metadata }, content.length), [
        { content: 'Intro', metadata: { source: metadata.source, headingPath: [], chunkIndex: 0 } },
    ]);
});

await test('rejects invalid limits even before reading a nonempty section', () => {
    for (const limit of [0, -10, 1.5, NaN, Infinity]) {
        assert.throws(() => chunkDocument({ content: '', metadata }, limit), RangeError);
    }
});
