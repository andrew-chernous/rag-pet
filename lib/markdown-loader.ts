import fs from 'node:fs/promises';
import path from 'node:path';
import { extractTitle } from './read-title.ts';

/**
 * Raw Markdown with its first nonempty H1 and file path for citations.
 * The source is relative or absolute according to the supplied directory.
 */
export type Document = {
    content: string;
    metadata: {
        title: string;
        source: string;
    };
};

/**
 * Loads regular .md files directly inside the directory, without descending into subdirectories.
 * @throws If the directory or a file cannot be read, or any file lacks a nonempty H1.
 */
export async function loadMarkdownFiles(directory: string): Promise<Document[]> {
    const files = await fs.readdir(directory, { withFileTypes: true });
    const markdownFiles = files.filter((file) => file.isFile() && path.extname(file.name) === '.md');

    return Promise.all(markdownFiles.map(async (file) => {
        const source = path.join(directory, file.name);
        const content = await fs.readFile(source, 'utf8');
        const title = extractTitle(content);
        if (!title) throw new Error(`No level-one heading in ${source}`);
        return { content, metadata: { title, source } };
    }));
}
