import type { Chunk } from './chunk-document.ts';
import type { EmbeddingProvider } from './embedding-provider.ts';

/**
 * A source passage paired with the vector for its content.
 */
export type EmbeddedChunk = Chunk & {
    embedding: number[];
};

/**
 * Embeds one batch in input order, preserving each passage's source metadata.
 * @throws Error if the provider fails or returns a different number of vectors.
 */
export async function embedChunks(
    chunks: Chunk[],
    provider: EmbeddingProvider,
): Promise<EmbeddedChunk[]> {
    if (chunks.length === 0) return [];

    const texts = chunks.map(chunk => chunk.content);
    const embeddings = await provider.embed(texts);
    if (embeddings.length !== chunks.length) {
        throw new Error(`Expected ${chunks.length} embeddings, received ${embeddings.length}`);
    }

    return chunks.map((chunk, index) => ({ ...chunk, embedding: embeddings[index] }));
}
