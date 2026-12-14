# Resume lessons in a fresh Pi session

From the repository root, run `pi` to start a normal session. Allow project extensions only if you trust this checkout. If `/lesson-done` isn't available, run `/reload`. If you previously declined trust, review the extension before using `/trust` to change that decision, then restart Pi from the repository root.

Paste this into Pi:

```text
Read prossess.md first. Find the first unchecked item under ## Lessons only.
If none remain, tell me the course is complete and stop. Otherwise read its entry
in docs/plans/2026-12-14-001-feat-rag-pi-lessons-plan.md.
Use the optional Resume note only if its lesson number matches that lesson.
Ignore stale notes. If work may have continued beyond the checkpoint, inspect
current files and verify the last relevant check before assuming it passed.
If the lesson is available, read it and help me pick up
at the next step. Otherwise, prepare just that exercise from the roadmap,
including its check, expected result and explanation question. Don't solve it.
Let me try first. When I ask for help, start with one hint. Stop after this lesson.
```

**[Lesson 01](lessons/01-read-only-pi.md) uses a separate terminal.** Follow its instructions there. `pnpm run lesson:01` disables extensions, so return to normal Pi after the exercise and its checks.

## If you stop partway through

Run `/lesson-save` in normal Pi. Enter the last check and result, then the next step. Pi replaces **Resume note** in `prossess.md` and leaves the lesson unchecked. Cancel either prompt to keep the old note. If the command is unavailable, edit that section manually using this format:

> Lesson 01 — Last check: the hash of raw-plan.md matched. Next: compare Git status with the baseline.

Normal Pi reminds you at 80% context usage when it has an estimate at turn end. It does not save automatically or monitor the separate read-only session. Save before switching sessions. In Lesson 01, compare Git status and hashes before writing a note.

## When you finish

Once the lesson's checks pass and you've explained the result in your own words, run `/lesson-done` in normal Pi. Confirm that the first unchecked lesson is the one you finished. The command marks its checkbox complete with the UTC date. A stale resume note doesn't change which lesson comes next.
