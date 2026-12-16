import { homedir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ExtensionAPI } from '@earendil-works/pi-coding-agent';

// ESLint distinguishes rule violations from configuration and runtime failures.
const LINT_VIOLATIONS = 1;

function lintTarget(input: unknown, cwd: string) {
    if (typeof input !== 'string') return;

    // Pi reports the original argument, not the path it expanded before saving.
    let path = input.replace(/^@/, '').replace(/[\u00a0\u2000-\u200a\u202f\u205f\u3000]/g, ' ');
    if (path.startsWith('~/') || path.startsWith(`~${sep}`)) path = join(homedir(), path.slice(2));
    if (path.startsWith('file://')) path = fileURLToPath(path);

    const file = relative(cwd, resolve(cwd, path));
    if (file === 'next-env.d.ts' || file.startsWith(`.next${sep}`)) return;
    if (/\.(ts|tsx|mts)$/.test(file)) return file;
}

/** Lint successful TypeScript writes and edits without marking the save as failed. */
export default function (pi: ExtensionAPI) {
    pi.on('tool_result', async (event, ctx) => {
        if (event.isError || (event.toolName !== 'edit' && event.toolName !== 'write')) return;
        const file = lintTarget(event.input.path, ctx.cwd);
        if (!file) return;

        // ESLint reads the current file, so a concurrent save can supersede this edit.
        let feedback: string;
        try {
            const result = await pi.exec('pnpm', ['exec', 'eslint', '--no-warn-ignored', '--', file], {
                cwd: ctx.cwd,
                signal: ctx.signal
            });
            if (result.code === 0) return;

            const output = [result.stdout, result.stderr].join('\n').trim();
            feedback = result.code === LINT_VIOLATIONS && output
                ? output
                : `ESLint failed for ${file} (exit ${result.code}): ${output}`;
        } catch (error) {
            feedback = `Could not run ESLint for ${file}: ${error}`;
        }
        if (ctx.signal?.aborted) return;

        // A UI notification alone would not put the diagnostic in the model's context.
        return {
            content: [...event.content, { type: 'text', text: feedback }],
            structuredContent: event.structuredContent
        };
    });
}
