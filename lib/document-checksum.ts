import { createHash } from 'node:crypto';

/** Fingerprints the exact UTF-8 text supplied, without normalizing whitespace or line endings. */
export function documentChecksum(content: string): string {
    return createHash('sha256').update(content).digest('hex');
}
