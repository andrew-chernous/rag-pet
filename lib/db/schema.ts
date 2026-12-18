import { integer, pgTable, text, uuid, vector } from 'drizzle-orm/pg-core';
import { EMBEDDING_DIMENSIONS } from '../embedding-model.ts';

/** Tracks indexed content by source so distinct files can share a checksum. */
export const documents = pgTable('documents', {
    id: uuid('id').primaryKey().defaultRandom(),
    source: text('source').notNull().unique(),
    checksum: text('checksum').notNull(),
});

/** Deleting a document removes its passages from the search index. */
export const chunks = pgTable('chunks', {
    id: uuid('id').primaryKey().defaultRandom(),
    documentId: uuid('document_id').notNull().references(() => documents.id, { onDelete: 'cascade' }),
    content: text('content').notNull(),
    headingPath: text('heading_path').array().notNull().default([]),
    chunkIndex: integer('chunk_index').notNull(),
    embedding: vector('embedding', { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
});
