const navigationPatterns = [
    /^\[Home\]\([^()\s]+\)$/,
    /^\[Previous\]\([^()\s]+\)$/,
    /^\[Next\]\([^()\s]+\)$/,
    /^\[Back to top\]\([^()\s]+\)$/,
    /^\[Edit this page on GitHub\]\([^()\s]+\)$/,
];

/**
 * Tracks top-level backtick fences across lines. Zero means the next line is outside code.
 */
export function nextFenceLength(line: string, openingLength: number): number {
    // Markdown allows up to three leading spaces and requires at least three backticks.
    const fence = /^ {0,3}(`{3,})([^`]*)$/.exec(line);
    if (!fence) return openingLength;

    const [, ticks, info] = fence;
    if (!openingLength) return ticks.length;
    if (ticks.length >= openingLength && !info.trim()) return 0;
    return openingLength;
}

/**
 * Removes standalone navigation links outside backtick fences, preserving code and line endings.
 */
export function cleanMarkdown(content: string): string {
    const keptParts: string[] = [];
    let openingFenceLength = 0;
    let separator = '';

    // Keep separators separate so a removed final line never leaves half a CRLF.
    for (const part of content.split(/(\r?\n)/)) {
        if (part === '\n' || part === '\r\n') {
            separator = part;
            continue;
        }

        openingFenceLength = nextFenceLength(part, openingFenceLength);
        if (!openingFenceLength) {
            const line = part.trim();
            if (navigationPatterns.some(pattern => pattern.test(line))) continue;
        }

        if (keptParts.length) keptParts.push(separator);
        keptParts.push(part);
    }

    return keptParts.join('');
}
