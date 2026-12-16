import { nextFenceLength } from './clean-markdown.ts';
import type { Document } from './markdown-loader.ts';

/**
 * A passage with its source path, outermost-to-innermost headings and zero-based document index.
 */
export type Chunk = {
    content: string;
    metadata: {
        source: string;
        headingPath: string[];
        chunkIndex: number;
    };
};

/**
 * Splits Markdown sections into non-overlapping passages bounded by maxChunkSize Unicode code points.
 * Normalizes CRLF to LF, skips boundary blank lines and gives introductory text an empty heading path.
 * @throws RangeError if maxChunkSize is not a positive integer.
 */
export function chunkDocument(document: Document, maxChunkSize: number): Chunk[] {
    if (!Number.isInteger(maxChunkSize) || maxChunkSize <= 0) {
        throw new RangeError('maxChunkSize must be a positive integer');
    }

    const chunks: Chunk[] = [];
    const headingsByLevel: string[] = [];
    const sectionLines: string[] = [];
    let fenceLength = 0;

    function flushSection() {
        // Trim only blank lines so indentation on the first line of code survives.
        while (sectionLines.length && !sectionLines[sectionLines.length - 1].trim()) {
            sectionLines.pop();
        }
        const characters = Array.from(sectionLines.join('\n'));
        sectionLines.length = 0;

        for (let i = 0; i < characters.length; i += maxChunkSize) {
            chunks.push({
                content: characters.slice(i, i + maxChunkSize).join(''),
                metadata: {
                    source: document.metadata.source,
                    headingPath: headingsByLevel.filter(Boolean),
                    chunkIndex: chunks.length,
                },
            });
        }
    }

    // Markdown supports six heading levels and up to three leading spaces.
    const headingPattern = /^ {0,3}(#{1,6})[ \t]+(\S[^\n]*)$/;
    for (const line of document.content.split(/\r?\n/)) {
        fenceLength = nextFenceLength(line, fenceLength);
        const match = fenceLength ? null : headingPattern.exec(line);
        if (!match) {
            if (sectionLines.length || line.trim()) sectionLines.push(line);
            continue;
        }

        flushSection();
        const [, hashes, title] = match;
        // Keep a slot for each level, even when a document jumps from H1 to H3.
        headingsByLevel.length = hashes.length - 1;
        // Closing hashes are optional, but only whitespace-separated ones are markup.
        headingsByLevel.push(title.trim().replace(/[ \t]+#+$/, ''));
    }

    flushSection();
    return chunks;
}
