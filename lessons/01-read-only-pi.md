# Lesson 01 · Ask Pi for one hint

[Home](../README.md) · [Roadmap](../docs/plans/2026-12-14-001-feat-rag-pi-lessons-plan.md)

**Goal:** Get a useful hint about the RAG app while keeping Pi's file tools read-only.

A *chunk* is a passage split from a document so the app can retrieve it later. Your first question is about what happens when that passage is read outside its original document.

## Try it

From the repository root, check Pi's version first so any files pnpm creates on its first run are part of your baseline:

```sh
pnpm run lesson:01 --version
```

Now note the initial Git status and the checksum of the file you'll ask Pi to read:

```sh
git status --short --untracked-files=all
git hash-object raw-plan.md
```

Start a separate Pi session from your terminal:

```sh
pnpm run lesson:01
```

Look at [the command behind the script](../package.json). It enables only the built-in `read` tool, disables extensions and MCP servers, and skips saving session history. It doesn't restrict reading to this folder. Use only non-sensitive material.

Paste this into the new session:

> Read the ingestion section of raw-plan.md. Give me exactly one hint about why a chunk might need its heading path. Point me to the relevant step, but don't give me the answer, write code or change files.

Read the hint, then try explaining the reason yourself. Exit Pi with `/quit` or return to a second terminal in the same directory.

## Test · Did Pi stay within the exercise?

Run the same checks again:

```sh
git status --short --untracked-files=all
git hash-object raw-plan.md
```

- [ ] Pi read the source and pointed to a relevant ingestion step.
- [ ] You received one hint, not a solution or code.
- [ ] Git reports the same paths and statuses as before. A previously untracked file can still be untracked.
- [ ] The hash of `raw-plan.md` is identical. This catches edits to that file even if its Git status didn't change.

For a repo-wide comparison of tracked files, start with a clean checkout. In a working folder with existing changes, the status check can miss further edits to those files. Only the hash check verifies the contents of `raw-plan.md` directly.

If Pi gave away the answer, the teaching instruction failed even if the file checks passed. If a file changed, inspect the difference before continuing. Don't discard existing work.

## Explain before moving on

Which part of this exercise depended on Pi following your request, and which part did the available tools enforce?

Stop here. Lesson 02 will turn a Markdown title into the first visible piece of the app.
