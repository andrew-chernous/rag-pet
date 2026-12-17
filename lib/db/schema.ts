import { integer, pgTable, text, uuid, vector } from 'drizzle-orm/pg-core';
import { EMBEDDING_DIMENSIONS } from '../embedding-model.ts';

export const chunks = pgTable('chunks', {
    id: uuid('id').primaryKey().defaultRandom(),
    content: text('content').notNull(),
    source: text('source').notNull(),
    headingPath: text('heading_path').array().notNull().default([]),
    chunkIndex: integer('chunk_index').notNull(),
    embedding: vector('embedding', { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
});
