import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { loadMarkdownFiles } from './markdown-loader.ts';
import { extractTitle, readTitle } from './read-title.ts';

await test('only LF and CRLF delimit Markdown lines', () => {
    assert.strictEqual(extractTitle('Intro\r# Not a heading\n# Alpha\u2028Beta'), 'Alpha\u2028Beta');
});

await test('keeps distinct sources for identical titles and skips non-Markdown entries', async (t) => {
    const directory = await fs.mkdtemp(path.join(tmpdir(), 'markdown-loader-'));
    t.after(() => fs.rm(directory, { recursive: true, force: true }));
    const react = path.join(directory, 'react.md');
    const next = path.join(directory, 'next.md');
    await fs.writeFile(react, '# Installation\nReact');
    await fs.writeFile(next, '## Intro\r\n#   \r\n# Installation  \r\nNext');
    await fs.writeFile(path.join(directory, 'notes.txt'), 'Not Markdown');
    await fs.mkdir(path.join(directory, 'folder.md'));

    const documents = await loadMarkdownFiles(directory);
    assert.deepStrictEqual(new Set(documents), new Set([
        { content: '# Installation\nReact', metadata: { title: 'Installation', source: react } },
        { content: '## Intro\r\n#   \r\n# Installation  \r\nNext', metadata: { title: 'Installation', source: next } },
    ]));
});

await test('reports the source path when a Markdown file has no nonempty H1', async (t) => {
    const directory = await fs.mkdtemp(path.join(tmpdir(), 'markdown-loader-'));
    t.after(() => fs.rm(directory, { recursive: true, force: true }));
    const source = path.join(directory, 'missing.md');
    await fs.writeFile(source, '#   \n## Subtitle');

    const error = { message: `No level-one heading in ${source}` };
    await assert.rejects(readTitle(source), error);
    await assert.rejects(loadMarkdownFiles(directory), error);
});
