CREATE EXTENSION IF NOT EXISTS vector;
--> statement-breakpoint
CREATE TABLE "chunks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"content" text NOT NULL,
	"source" text NOT NULL,
	"heading_path" text[] DEFAULT '{}' NOT NULL,
	"chunk_index" integer NOT NULL,
	"embedding" vector(1536) NOT NULL
);
