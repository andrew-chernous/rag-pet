import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanMarkdown } from './clean-markdown.ts';

await test('removes standalone Home links but preserves inline links and fenced examples', () => {
    const example = '```md\r\n  [Home](/)  \r\n\r\n```';
    const content = `  [Home](/)\nSee [Home](/)\n${example}\n[Home](/)\n`;
    assert.strictEqual(cleanMarkdown(content), `See [Home](/)\n${example}\n`);
});

await test('removes navigation only when it occupies a whole line outside code', () => {
    const navigation = [
        '[Home](/docs)',
        '[Previous](/docs/start)',
        '[Next](/docs/routing)',
        '[Back to top](#)',
        '[Edit this page on GitHub](https://github.com/example)',
    ].join('\n');
    const example = `\`\`\`md\n${navigation}\n\`\`\``;
    const body = ['[Authentication](/auth)', 'See [Next](/docs)', '[Next](/docs) for details', example].join('\n');
    assert.strictEqual(cleanMarkdown(`${navigation}\n${body}\n${navigation}`), body);
});

await test('removes a final Home link without leaving a partial CRLF', () => {
    assert.strictEqual(cleanMarkdown('Title\r\n[Home](/)'), 'Title');
});

await test('keeps deeply indented backticks inside a fenced example', () => {
    const example = '```md\r\n    ```\r\n[Home](/)\r\n```';
    assert.strictEqual(cleanMarkdown(`${example}\r\n[Home](/)`), example);
});

await test('inline backticks do not open a fenced block', () => {
    assert.strictEqual(cleanMarkdown('```inline code```\n[Home](/)'), '```inline code```');
});

await test('only a bare fence at least as long as the opener ends the example', () => {
    const example = '````md\n```\n[Home](/)\n````js\n[Home](/)\n`````';
    assert.strictEqual(cleanMarkdown(`${example}\n[Home](/)`), example);
});
