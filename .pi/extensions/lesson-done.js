import { open, readFile, unlink, writeFile } from 'node:fs/promises';

const progress = new URL('../../prossess.md', import.meta.url);
const lockPath = new URL('./prossess.md.lock', progress);
const pending = /^- \[ \] (\d+ · .+)$/m;

// Leave room to write a handoff before Pi needs to compact the conversation.
const reminderPercent = 80;

/** Remind without writing; only explicit interactive commands may change progress. */
export default function registerLessonProgress(pi) {
  let reminded = false;
  pi.on('session_start', () => { reminded = false; });
  pi.on('session_compact', () => { reminded = false; });
  pi.on('turn_end', (_event, ctx) => {
    if (!ctx.hasUI) return;
    const percent = ctx.getContextUsage()?.percent;
    if (percent == null) return;
    if (percent < reminderPercent) {
      reminded = false;
    } else if (!reminded) {
      reminded = true;
      ctx.ui.notify('Context is running low. Use /lesson-save before starting a fresh Pi session.', 'warning');
    }
  });

  for (const command of ['lesson-save', 'lesson-done']) {
    pi.registerCommand(command, {
      description: command === 'lesson-save'
        ? 'Save a resume note without completing the current lesson'
        : 'Confirm and record the first unfinished lesson in prossess.md',
      async handler(_args, ctx) {
        if (!ctx.hasUI) return;

        try {
          const before = await readFile(progress, 'utf8');
          const heading = /^## Lessons\r?$/m.exec(before);
          if (!heading) {
            ctx.ui.notify('Missing Lessons section in prossess.md.', 'error');
            return;
          }
          const lessons = before.slice(heading.index).split(/\n(?=## )/, 1)[0];
          const lesson = lessons.match(pending);
          if (!lesson) {
            ctx.ui.notify('No unchecked lessons found in prossess.md.', 'info');
            return;
          }

          let after;
          let message;
          if (command === 'lesson-save') {
            const note = /^## Resume note\r?\n[\s\S]*?(?=^## )/m;
            const prefix = before.slice(0, heading.index + heading[0].length);
            if (!note.test(prefix)) {
              ctx.ui.notify('Missing Resume note section in prossess.md.', 'error');
              return;
            }
            const last = (await ctx.ui.input(`${lesson[1]} — last check and result (or not run):`))?.trim();
            if (!last) return;
            const next = (await ctx.ui.input('What should you try next?'))?.trim();
            if (!next) return;
            const number = lesson[1].split(' ')[0];
            const summary = `Lesson ${number} — Last check: ${last} Next: ${next}`.replace(/[\r\n]+/g, ' ');
            after = before.replace(note, () => `## Resume note\n\n${summary}\n\n`);
            message = `Checkpoint saved for Lesson ${number}. The lesson is still open.`;
          } else {
            const confirmed = await ctx.ui.confirm(
              `Complete ${lesson[1]}?`,
              'Did the checks pass and did you explain the result in your own words?',
            );
            if (!confirmed) return;
            const date = new Date().toISOString().split('T')[0];
            const updated = lessons.replace(pending, () => `- [x] ${lesson[1]} — ${date}`);
            after = before.slice(0, heading.index) + updated + before.slice(heading.index + lessons.length);
            const next = updated.match(pending);
            message = `Saved ${lesson[1]}. ${next ? `Next: ${next[1]}` : 'All lessons complete!'}`;
          }

          // Separate Pi sessions can finish their prompts at the same time.
          const lock = await open(lockPath, 'wx');
          try {
            if (await readFile(progress, 'utf8') !== before) {
              ctx.ui.notify('Progress changed. Review prossess.md and retry.', 'warning');
              return;
            }
            await writeFile(progress, after);
          } finally {
            await lock.close();
            await unlink(lockPath);
          }
          ctx.ui.notify(message, 'info');
        } catch (error) {
          if (error.code === 'EEXIST') {
            ctx.ui.notify('Progress is locked. Check other Pi sessions before retrying.', 'warning');
          } else {
            ctx.ui.notify(`Could not update prossess.md: ${error.message}`, 'error');
          }
        }
      },
    });
  }
}
