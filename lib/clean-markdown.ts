const navigationPatterns = [
    /^\[Home\]\([^()\s]+\)$/,
    /^\[Previous\]\([^()\s]+\)$/,
    /^\[Next\]\([^()\s]+\)$/,
    /^\[Back to top\]\([^()\s]+\)$/,
    /^\[Edit this page on GitHub\]\([^()\s]+\)$/,
];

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

        // Top-level Markdown fences allow up to three spaces and at least three backticks.
        const fence = /^ {0,3}(`{3,})([^`]*)$/.exec(part);
        if (fence) {
            const [, ticks, info] = fence;
            if (!openingFenceLength) {
                openingFenceLength = ticks.length;
            } else if (ticks.length >= openingFenceLength && !info.trim()) {
                openingFenceLength = 0;
            }
        } else if (!openingFenceLength) {
            const line = part.trim();
            if (navigationPatterns.some(pattern => pattern.test(line))) continue;
        }

        if (keptParts.length) keptParts.push(separator);
        keptParts.push(part);
    }

    return keptParts.join('');
}
