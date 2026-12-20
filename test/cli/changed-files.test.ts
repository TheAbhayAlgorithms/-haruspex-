import { afterEach, describe, expect, it } from 'vitest';

import { getChangedFilesSinceBase } from '../../src/cli/changed-files.js';
import { GitFixtureRepo } from '../fixtures/git-repo.js';

const repos: GitFixtureRepo[] = [];

afterEach(async () => {
  await Promise.all(repos.splice(0).map((repo) => repo.cleanup()));
});

describe('getChangedFilesSinceBase', () => {
  it('lists files changed on a feature branch relative to main', async () => {
    const repo = await GitFixtureRepo.create('haruspex-changed-only-');
    repos.push(repo);

    await repo.commit({
      files: { 'src/base.ts': 'export const a = 1;\n' },
      message: 'feat: base commit',
    });

    await repo.checkout('feat/change', true);
    await repo.commit({
      files: { 'src/added.ts': 'export const b = 2;\n' },
      message: 'feat: add file',
    });

    const changed = await getChangedFilesSinceBase(repo.dir, 'main');
    expect(changed).toEqual(['src/added.ts']);
  });
});
