# RAG Pet Project — High-Level Plan

> Goal: a production-like RAG app that closes the "no RAG experience" gap in interviews.
> Stack: Next.js (App Router) + Vercel AI SDK + Postgres/pgvector (or Upstash Vector), deployed on Vercel.

---

## 0. Pick the domain (1 evening)

The data should be **real and messy enough** to make retrieval interesting.

Options:
- **Docs assistant** — chat over Next.js / Payload CMS / Commercetools docs (markdown, easy to ingest, relevant to your stack).
- **Job hunt copilot** — ingest vacancies + your CV, answer "how well do I fit this role, what's missing".
- **Personal knowledge base** — your notes, PDFs, articles.

Recommendation: **docs assistant** — easiest to demo, easiest to evaluate (answers are verifiable).

---

## 1. Architecture

```
[Sources: md/pdf/urls]
        │
   Ingestion pipeline (script / route handler / cron)
        │  parse → clean → chunk → embed
        ▼
[Postgres + pgvector]  ← chunks + embeddings + metadata
        ▲
        │  similarity search (top-k) + optional rerank
        │
[Next.js route: /api/chat]  ← Vercel AI SDK streamText + tools
        │
        ▼
[Chat UI: useChat]  → streaming answer + source citations
```

Key decisions to document in README (interviewers love this):
- Vector store choice: **pgvector** (SQL, metadata filters, joins) vs **Upstash Vector** (serverless, zero ops).
- Embedding model + dimensions.
- Chunking strategy and why.
- Retrieval: plain top-k vs hybrid (vector + full-text) vs rerank.

---

## 2. Project setup

- Next.js App Router + TypeScript, pnpm.
- Vercel AI SDK (`ai` + a provider package, e.g. OpenAI or Anthropic; embeddings typically via OpenAI or another embedding provider).
- DB: Neon / Supabase / Vercel Marketplace Postgres with `pgvector` extension.
- ORM: Drizzle (good pgvector support) — schema in code, migrations in repo.
- Env vars via Vercel project settings; `.env.example` in repo.

---

## 3. Data model

Tables (rough):
- `documents` — id, source_url/path, title, checksum (for re-ingest dedupe), created_at.
- `chunks` — id, document_id, content, embedding `vector(N)`, token_count, metadata (jsonb: heading path, section, page).
- Index: HNSW on `embedding` (cosine).
- Optional: `tsvector` column for full-text → hybrid search.

---

## 4. Ingestion pipeline

Steps:
1. **Load** — markdown/PDF/URL loaders.
2. **Clean** — strip nav, code-fence handling, normalize whitespace.
3. **Chunk** — heading-aware splitting for markdown; ~300–800 tokens with overlap. Keep heading path in metadata.
4. **Embed** — `embedMany` from AI SDK, batched.
5. **Upsert** — checksum-based: skip unchanged docs, replace chunks of changed ones.

Run modes:
- CLI script for initial load.
- Protected route handler / Vercel Cron for periodic re-sync (nice production touch).

---

## 5. Retrieval

Baseline:
- Embed user query → cosine similarity → top-k (k≈5–8) with a similarity threshold.

Upgrades (each one = an interview talking point):
- **Hybrid search** — combine vector + Postgres full-text (RRF merge).
- **Query rewriting** — LLM turns follow-up questions into standalone queries (chat history aware).
- **Reranking** — rerank top-20 → keep top-5.
- **Metadata filters** — e.g. filter by doc section/version.

---

## 6. Generation / chat API

- Route handler `/api/chat` with `streamText`.
- Two patterns — implement both, compare:
  - **Classic RAG**: retrieve first, inject context into system prompt.
  - **Agentic RAG**: expose `searchKnowledgeBase` as a **tool**; model decides when/what to search (multi-step tool calls).
- System prompt rules: answer only from context, say "I don't know" otherwise, cite sources by chunk id.
- Return sources alongside the stream (message metadata / data parts) for UI citations.

---

## 7. UI

- `useChat` streaming chat.
- Citations: inline markers `[1]` + collapsible source cards (title, heading path, link).
- Show tool calls / "searching…" states (agentic mode).
- Feedback buttons 👍/👎 per answer → stored in DB (feeds evals).
- Your frontend strength = make this part genuinely polished.

---

## 8. Evals (your differentiator)

- Golden dataset: 30–50 Q&A pairs with expected source docs.
- Metrics:
  - **Retrieval**: hit rate / recall@k, MRR (did the right chunk come back?).
  - **Generation**: faithfulness (grounded in context), answer relevance — LLM-as-judge.
- Script that runs evals and outputs a table; run it in GitHub Actions on PRs.
- Use it to **compare experiments**: chunk size, k, hybrid vs vector, rerank on/off. Put results in README.

---

## 9. Production concerns

- Rate limiting (Upstash Ratelimit).
- Guardrails: prompt-injection-resistant system prompt, input length limits, off-topic refusal.
- Observability: log query, retrieved chunk ids, latency, token usage (Langfuse / Helicone / OpenTelemetry via AI SDK telemetry).
- Caching embeddings for repeated queries.
- Cost notes in README.

---

## 10. Deploy & showcase

- Deploy on Vercel, public demo URL (with rate limit).
- README:
  - Architecture diagram.
  - Design decisions + trade-offs.
  - Eval results table with experiments.
  - "What I'd do next".
- Short Loom/GIF demo.
- Add to CV & LinkedIn: one bullet with numbers (e.g. "recall@5 improved from X to Y via hybrid search + rerank").

---

## Milestones

| # | Milestone | Result |
|---|-----------|--------|
| M1 | Setup + schema + ingestion | Data in pgvector |
| M2 | Basic retrieval + streaming chat | Working classic RAG |
| M3 | Citations UI + agentic tool mode | Demo-ready |
| M4 | Evals + experiments | Numbers for CV |
| M5 | Prod concerns + deploy + README | Public showcase |

MVP = M1–M3. M4 is what makes it interview-worthy.

---

## Interview talking points to be able to answer after this

- Why this chunk size / overlap? What happens if too small / too large?
- Cosine vs dot product; why HNSW; recall vs latency trade-off.
- How do you handle follow-up questions? (query rewriting)
- How do you know retrieval is good? (evals, recall@k)
- How do you reduce hallucinations? (grounding prompt, citations, faithfulness eval, "I don't know")
- Classic RAG vs agentic RAG — when to use which.
- How do you keep the index fresh? (checksums, cron re-sync)
