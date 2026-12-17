import { openrouter } from '@openrouter/ai-sdk-provider';
import { embedMany } from 'ai';
import { z } from 'zod';
import type { EmbeddingProvider } from './embedding-provider.ts';
import { EMBEDDING_MODEL_ID } from './embedding-model.ts';

const model = openrouter.textEmbeddingModel(EMBEDDING_MODEL_ID);
const batchSchema = z.object({
    data: z.array(z.object({ index: z.number().int().nonnegative() })),
});

/**
 * Sends text to OpenRouter using the server's OPENROUTER_API_KEY.
 * Requests consume OpenRouter credits.
 */
export class OpenRouterEmbeddingProvider implements EmbeddingProvider {
    /**
     * Returns only the vectors, in the same order as the input texts.
     * @throws If the request fails or the response cannot be matched to the inputs.
     */
    async embed(texts: string[]): Promise<number[][]> {
        if (texts.length === 0) return [];
        const { embeddings, responses } = await embedMany({ model, values: texts });

        // OpenRouter SDK 3.1.0 preserves wire order, not necessarily input order.
        const { data } = batchSchema.parse(responses?.[0]?.body);
        const ordered: number[][] = [];
        for (const [position, { index }] of data.entries()) {
            if (index >= texts.length || ordered[index]) {
                throw new Error('Invalid OpenRouter embedding index');
            }
            ordered[index] = embeddings[position];
        }
        if (data.length !== texts.length) throw new Error('Incomplete OpenRouter batch');
        return ordered;
    }
}
