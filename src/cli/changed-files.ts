import { simpleGit } from 'simple-git';

import { CliError } from './errors.js';

/**
 * Returns POSIX-normalized repository-relative paths changed relative to `baseRef`.
 */
export async function getChangedFilesSinceBase(
  rootDir: string,
  baseRef: string,
): Promise<string[]> {
  const git = simpleGit(rootDir);
  const isRepo = await git.checkIsRepo();
  if (!isRepo) {
    throw new CliError('Cannot use --changed-only outside a git repository.', {
      hint: 'Run inside a git repository or omit --changed-only.',
    });
  }

  let diffOutput = '';
  try {
    diffOutput = await git.raw(['diff', '--name-only', '--diff-filter=ACMRT', `${baseRef}...HEAD`]);
  } catch {
    try {
      diffOutput = await git.raw(['diff', '--name-only', '--diff-filter=ACMRT', baseRef]);
    } catch {
      throw new CliError(`Could not compute git diff against base ref "${baseRef}".`, {
        hint: 'Verify the base branch/ref exists locally (e.g. main, origin/main, or HEAD~1).',
      });
    }
  }

  return diffOutput
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/\\/g, '/'))
    .filter((line) => line.length > 0);
}
