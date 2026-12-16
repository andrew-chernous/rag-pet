import fs from 'node:fs/promises';

/**
 * Returns the first nonempty heading prefixed with "# ", or undefined if absent.
 */
export function extractTitle(content: string): string | undefined {
    return /(?:^|\n)# ([^\n]*\S[^\n]*)/.exec(content)?.[1]?.trim();
}

/**
 * Reads the first nonempty level-one heading from a UTF-8 Markdown file.
 * @throws If the file cannot be read or has no such heading.
 */
export async function readTitle(filePath: string): Promise<string> {
    const content = await fs.readFile(filePath, 'utf8');
    const title = extractTitle(content);
    if (!title) throw new Error(`No level-one heading in ${filePath}`);
    return title;
}
