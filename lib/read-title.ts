import fs from 'node:fs/promises';

export async function readTitle(filePath: string): Promise<string> {
    const file = await fs.readFile(filePath, 'utf8');
    for (const line of file.split(/\r?\n/)) {
        if (!line.startsWith('# ')) continue;
        const title = line.slice('# '.length).trim();
        if (title) return title;
    }

    throw new Error(`No level-one heading in ${filePath}`);
}
