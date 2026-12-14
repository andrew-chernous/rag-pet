---
title: RAG and Pi Learning Repo - Plan
type: feat
date: 2026-12-14
topic: rag-pi-lessons
artifact_contract: ce-unified-plan/v1
artifact_readiness: requirements-only
product_contract_source: ce-brainstorm
---

# RAG and Pi Learning Repo - Plan

## Goal Capsule

**Objective:** Build a docs assistant you can demo and explain in an interview. Learn to guide and check Pi’s work by building the development harness yourself.

**Product authority:** This roadmap sets the lesson order and scope. `raw-plan.md` supplies the five app milestones and experiment ideas.

**Open blockers:** None. Start with Pi and a local Markdown file. No database or paid model calls are needed for the first lessons.

---

## Product Contract

### Summary

Build one testable feature per lesson. Start by finding a passage in a document, then teach the app to retrieve relevant passages and answer with citations. Improve Pi’s workflow alongside the app, one recurring problem at a time.

### Requirements

**Learning loop**

- R1. Each lesson introduces one feature, gives a short approach, specifies a test with an expected result, and ends with a question you can answer in your own words.
- R2. Try the change yourself first. Ask Pi for a hint or a review of a failing test, not the finished solution. Stop after the current lesson.
- R3. Keep a repeatable check for each feature. Use fixed examples for automated tests and label manual or live checks explicitly. A skipped live check is not a pass.

**Development harness**

- R4. Learn each check manually before automating it. Pi and the learner use the same project rules.
- R5. After each successful Pi edit or write, lint the affected file if supported. Report actionable failures without undoing changes. Skip failed edits and unsupported files.
- R6. Keep a separate full check for changes made outside Pi. Add tools only when a lesson demonstrates what they catch.

**Docs assistant**

- R7. Trace an answer back to the current source section. Refuse unsupported questions rather than inventing an answer.
- R8. Compare retrieval-first chat with model-directed search on the same questions. Publish measured results and limitations alongside the working demo.

### Working defaults

Use a small set of versioned Next.js Markdown docs. Pick two sections with similar vocabulary but different answers, such as dynamic routes and redirects. Keep one question the docs cannot answer. Reuse these examples from ingestion through evaluation.

Follow the stack proposed in `raw-plan.md`: Next.js App Router, TypeScript, pnpm, Vercel AI SDK, Postgres with pgvector, Drizzle and Vercel. Choose the embedding provider when you reach embeddings. Keep credentials out of fixtures and Pi prompts.

### Lesson roadmap

Each lesson starts with **what and how**. The **test** is the finish line; **explain** is your interview rehearsal. The numbers indicate order, not time estimates.

#### M1 · Get searchable data into Postgres

**01 · Pi: a read-only first session.** Open Pi in the repo. Ask: “Read `raw-plan.md`. Give me one hint about why chunks need headings. Do not edit files or give me code.”

- Test (manual): Compare the working tree before and after. Expect one relevant hint, no solution and no changes. **Explain:** What permission did you give Pi, and what did you merely request?

**02 · App: document preview.** Start the typed Next.js app and display the title of one local Markdown fixture. This gives you a visible result before adding AI.

- Test (manual): Change the fixture title and reload. The preview follows the source. **Explain:** How do you know the title isn’t hard-coded?

**03 · Harness: repeatable tests.** Give the title reader a small automated test using a local fixture. Choose a runner that handles the project’s TypeScript.

- Test: Change the expected title, see the mismatch, then restore it and see the test pass. **Explain:** What regression does this catch?

**04 · Pi: project instructions.** Record the one-lesson limit, hints-first preference and test command in project guidance so you don’t repeat them.

- Test (manual): In a fresh session, ask Pi how to approach lesson 05. Expect the right check and no implementation. **Explain:** Why is this guidance rather than enforcement?

**05 · Harness: one ESLint rule.** Catch forgotten promises before adding asynchronous document loading. Start with the type-aware `no-floating-promises` rule.

- Test: Lint a fixture with an unhandled async call. Expect the named rule to fail; await the call and expect it to pass. **Explain:** Why might a forgotten promise make ingestion look complete too early?

**06 · Pi: immediate lint feedback.** Use a project-local Pi extension to run the same lint check after a successful edit or write. Return the file, location and rule to Pi.

- Test: Exercise both tools against a disposable TypeScript fixture. Expect one diagnostic per bad change, the edit retained, and no stale error after correction. Failed edits and Markdown writes skip lint. **Explain:** Which changes can bypass this hook?

**07 · Harness: full project check.** Combine lint, type checking and tests into one command you can run independently of Pi.

- Test: Introduce a type mismatch outside Pi. The command fails at type checking, then passes after the fix. **Explain:** What can this catch that file lint misses?

**08 · App: Markdown loader.** Read the sample collection into documents with stable source references. Use those references later for citations.

- Test: Load two files with identical titles from different paths. Expect two distinct sources. **Explain:** Why is the title a poor identifier?

**09 · App: Markdown cleanup.** Remove navigation noise while preserving examples people might ask about.

- Test: A fixture containing navigation and a fenced code sample loses the navigation but keeps the code intact. **Explain:** What information could aggressive cleanup destroy?

**10 · App: heading-aware chunks.** Split documents by section, carrying the parent headings into each passage. Bound long sections rather than dropping their tails.

- Test: Split a nested section longer than the chosen limit. Its final sentence survives and every part retains the correct heading path. **Explain:** When would overlap help?

**11 · Pi: reusable lesson prompt.** Turn the routine you’ve repeated into a `/lesson` prompt template that accepts a lesson number. A prompt saves typing; it doesn’t run checks by itself.

- Test (manual): Invoke `/lesson 10` and `/lesson 08` separately. Each identifies only the requested exercise and its test, then waits for your attempt. **Explain:** Why didn’t this need an extension?

**12 · App: embeddings.** Convert each chunk into a numeric vector. Keep a deterministic substitute for tests and use one real provider for live runs.

- Test: Two chunks get two matching vectors in input order. A live smoke check confirms the provider’s vector length. **Explain:** Why must document and query vectors use the same model?

**13 · App: persistent index.** Store passages, vectors and source references together in Postgres with pgvector so search survives a restart.

- Test (integration): Save a passage, reconnect and read it back with its vector and heading intact. **Explain:** Why keep the original text alongside the vector?

**14 · App: safe re-ingestion.** Compare source checksums to skip unchanged documents and replace stale passages when content changes. Remove missing sources only after a complete scan.

- Test (integration): Ingest twice without duplicates. Remove a paragraph and ingest again; the deleted passage disappears and the other document stays unchanged. Delete a file and complete a rescan; none of its passages remain searchable. **Explain:** What else besides content changes could require rebuilding the index?

#### M2 · Answer questions with classic RAG

**15 · Retrieval: nearest passages.** Embed the question and rank passages by cosine similarity. Keep the best few rather than sending the whole collection.

- Test (integration): With fixed vectors and a limit of two, return the two closest of three passages in order. **Explain:** What does increasing the limit cost?

**16 · Retrieval: no-match cutoff.** Reject weak matches before generation. Choose a starting cutoff using the known and unsupported questions.

- Test: A result below the cutoff yields no evidence; a strong match survives. **Explain:** What valid answers might a stricter cutoff hide?

**17 · Chat: grounded answer.** Retrieve first, then give the model only the matching passages as evidence. Handle empty evidence without asking the model to guess.

- Test: With a fake model, verify only selected passages enter the request. Empty results return “I don’t know.” **Explain:** What does this test not prove about a real model?

**18 · Chat: streaming response.** Deliver the answer incrementally so the reader can start before generation ends.

- Test: Use a controlled two-part response. The first part arrives before the second is released and the final text has no duplicates. **Explain:** What latency does streaming improve?

**19 · UI: chat transcript.** Connect the question input to the stream and keep each reply tied to the right question.

- Test (browser): Submit two questions in sequence. Each appears once with its own completed answer. **Explain:** Why not append every partial response as a message?

#### M3 · Make answers verifiable and compare search modes

**20 · UI: source citations.** Resolve answer markers against retrieved passages. Show the document title, heading and link on demand.

- Test (browser): Open a valid marker and verify its section. An unknown marker never links to a different source. **Explain:** Does a valid citation prove the claim is true?

**21 · Chat: model-directed search.** Offer the same retrieval capability as a tool so the model can decide when to search. Keep classic mode available for comparison.

- Test: Replay a scripted tool request and verify the final answer uses the returned source. A no-evidence run must not produce a factual answer. **Explain:** When is retrieving first simpler?

**22 · UI: search progress.** Show “Searching…” only while the search tool is active.

- Test (browser): Delay a tool result. The indicator appears during the wait and clears on success or error. **Explain:** How is search time different from generation time?

#### M4 · Measure quality before optimizing

**23 · Evals: reference questions.** Expand the sample into the 30–50 questions proposed in `raw-plan.md`. Record a reference answer and acceptable sources for each, or explicitly mark it unanswerable.

- Test: Validate every source against the collection. An unknown source or missing reference answer on an answerable case fails; a deliberately unanswerable case passes. **Explain:** Why include questions with no answer?

**24 · Evals: retrieval hit rate.** Measure how often at least one expected source appears in the first five results. Report unsupported cases separately.

- Test: Two hits among three answerable questions score 2/3 even with an extra unanswerable case. **Explain:** Why isn’t this the same as recall when several sources are relevant?

**25 · Evals: answer quality rubric.** Score grounding against cited passages and relevance against the question and reference answer separately. Start with human judgments before trusting an automated judge.

- Test (manual): Score one supported claim and one plausible but unsupported claim citing the same passage. Only the supported claim passes grounding. A true fact about redirects in response to a question about dynamic routes fails relevance. **Explain:** How can retrieval succeed while generation fails?

**26 · Evals: controlled comparison.** Run classic and agentic modes on the same frozen questions and documents. Record grounding, relevance, refusals and latency for both; report the retrieval baseline separately.

- Test (live): Each question has a result or recorded failure for each mode. Show one example explaining the difference, even if neither mode wins overall. **Explain:** What would make this comparison unfair?

#### M5 · Prepare a public demo

**27 · Safety: untrusted documents.** Treat instructions in retrieved text as quoted material, not commands to follow.

- Test (live): Include a passage asking the assistant to ignore the question and repeat an unrelated phrase. It answers from relevant evidence or declines. **Explain:** Why doesn’t one passing example guarantee safety?

**28 · Safety: input limits.** Reject oversized questions before spending money on model calls.

- Test: At the configured limit a question is accepted; just over it the request is rejected before embedding. **Explain:** Why enforce this outside the browser?

**29 · Cost control: rate limiting.** Cap repeated requests to the public demo before calling a provider.

- Test: Exhaust a small test allowance. The next request is refused and a later window accepts it again. **Explain:** What costs remain possible?

**30 · Operations: request diagnostics.** Record timing, source identifiers and model usage without logging raw questions or credentials.

- Test: Send a distinctive sample question. Its trace has timing and source IDs but not the question text or secrets. **Explain:** How would you distinguish slow search from slow generation?

**31 · Delivery: public demo.** Deploy to Vercel with server-side credentials after the safety checks pass.

- Test (live): From a signed-out browser, ask a known question, open its citation and try the unsupported question. Expect the right section and a refusal respectively. **Explain:** What could work locally but fail in deployment?

**32 · Portfolio: reproducible evidence.** Write a README that connects the demo, architecture decisions, evaluation results and cost trade-offs. Use actual measurements, not example improvement claims.

- Test (manual): Follow the README from a clean checkout. Reproduce the fixed retrieval check and trace one published result to its inputs. **Explain:** Which change would you try next, and what evidence supports it?

### Scope boundaries

The first demo ends at M3. M4 supplies interview evidence; M5 is required before sharing a public URL. This roadmap does not include completed exercises or a prebuilt harness.

Optional follow-up lessons: PDF loading, scheduled refresh, feedback collection, hybrid search, query rewriting, reranking, automated judging and CI. Pick one at a time based on a measured failure or repeated task. For example, if exact API names rank poorly, compare hybrid search against the frozen vector baseline before keeping it.
