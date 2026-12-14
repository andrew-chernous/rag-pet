# RAG Pet

Build a documentation assistant that finds relevant passages, answers questions and cites its sources. Along the way, build a **Pi harness**: the instructions, checks and hooks that guide the coding agent while you work.

**[Start Lesson 01: Ask Pi for a hint without giving it write tools](lessons/01-read-only-pi.md)**

## Getting started

You'll need Git, Node.js, pnpm and [Pi](https://pi.dev/) with a configured model. Use Pi 1.10.0 (tested) or a compatible version that supports `--no-mcp`. This repo was started with Node.js 24 and pnpm 11.5.1. Check your terminal:

```sh
git --version
node --version
pnpm --version
pi --version
```

If Pi isn't connected to a model yet, start `pi`, use `/login` to sign in, then exit. Lesson 01 needs no project dependencies, database or embedding service. Your Pi model provider may charge for the conversation.

## How to learn here

1. Read the lesson and predict the expected result.
2. Try the exercise yourself. Ask Pi for a hint when you're stuck.
3. Run the lesson's check and explain the result in your own words.

Only Lesson 01 is available so far. The Next.js app starts in Lesson 02. Automated tests, ESLint and Pi hooks follow as separate exercises.

## Save progress and resume in a fresh session

Start normal `pi` from the repository root. The [project extension](.pi/extensions/lesson-done.js) records progress in [prossess.md](prossess.md), so a new conversation doesn't need the previous chat history. If the commands are missing, run `/reload`. If you previously denied project trust, review the extension before using `/trust`, then restart Pi.

**Pause mid-lesson:** Run `/lesson-save`. Enter your last check and its result, then what to try next. For example:

- Last check: `The raw-plan.md hash matched the baseline.`
- Next step: `Compare Git status, then explain which tools Pi could use.`

The command replaces the **Resume note** for the first unchecked lesson without checking it off. Cancel either prompt to keep your previous note. Keep sensitive information out of this file. Save after significant steps, especially before switching sessions.

**Low context:** At the end of a turn, Pi warns you when reported context usage reaches 80% or higher. It won't keep interrupting while usage stays high. The reminder resets after compaction, a new session or usage dropping below 80%. This is a reminder, **not an autosave**. A long turn or missing usage data can prevent advance warning.

**Finish a lesson:** Run `/lesson-done` after the checks pass and you can explain the result. Confirm the lesson shown. Pi dates its checkbox in UTC and tells you what's next. An old note for a completed lesson is ignored.

**If progress is locked:** Let the other Pi session finish, review `prossess.md`, then retry. If a session crashed, remove `prossess.md.lock` only after confirming no session is updating progress.

**Start fresh:** Run `pi` from the repository root and paste:

```text
Read @new_sessinn.md and follow its instructions. Check @prossess.md and continue where I stopped. Give me hints, not the solution.
```

Pi should use the first unchecked item under **Lessons** and only a note with that lesson number. If no note matches, start that lesson from its instructions. If context ran out before you saved, verify the current files and rerun the last relevant check rather than assuming it passed. See the [full session guide](new_sessinn.md).

**Lesson 01 exception:** `pnpm run lesson:01` disables extensions. Keep normal Pi open in another terminal for reminders and commands. Normal Pi can't monitor the restricted session's context. Finish comparing Git status and hashes before saving progress so the tracker change doesn't affect the exercise.

## Roadmap

The [32-lesson roadmap](docs/plans/2026-12-14-001-feat-rag-pi-lessons-plan.md) turns the [original project outline](raw-plan.md) into five milestones:

- **01–14:** Load Markdown, build the Pi workflow and index passages in Postgres.
- **15–19:** Retrieve evidence and stream an answer.
- **20–22:** Connect citations to sources and let the model request a search.
- **23–26:** Measure answer quality and compare the two approaches.
- **27–32:** Add safeguards, deploy and document what you measured.
