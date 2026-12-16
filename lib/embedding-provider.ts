/**
 * Encodes batches of text without requiring document metadata.
 */
export interface EmbeddingProvider {
    /**
     * Returns one vector per input, preserving order and duplicates.
     */
    embed(texts: string[]): Promise<number[][]>;
}

/**
 * Supplies fixed vectors for offline tests, keyed by exact input text.
 */
export class FakeEmbeddingProvider implements EmbeddingProvider {
    private readonly fixtures: ReadonlyMap<string, readonly number[]>;

    /**
     * Provide a fixture for every distinct text the test sends.
     */
    constructor(fixtures: ReadonlyMap<string, readonly number[]>) {
        this.fixtures = fixtures;
    }

    /**
     * Returns independent copies so callers cannot mutate the fixtures.
     * @throws Error if any input has no fixture, rejecting the entire batch.
     */
    async embed(texts: string[]): Promise<number[][]> {
        return texts.map((text) => {
            const vector = this.fixtures.get(text);
            if (!vector) throw new Error('Missing embedding fixture');
            return [...vector];
        });
    }
}
