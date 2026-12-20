import { afterEach, describe, expect, it } from 'vitest';

import { scanGitHistoryForSecrets } from '../../../src/analyzers/secrets/git-history.js';
import { GitFixtureRepo } from '../../fixtures/git-repo.js';

const repos: GitFixtureRepo[] = [];

afterEach(async () => {
  await Promise.all(repos.splice(0).map((repo) => repo.cleanup()));
});

describe('scanGitHistoryForSecrets', () => {
  it('detects secrets committed in history even after deletion from HEAD', async () => {
    const repo = await GitFixtureRepo.create('haruspex-secrets-history-');
    repos.push(repo);

    const fakeGithubToken = ['ghp', '_', 'z'.repeat(36)].join('');
    await repo.commit({
      files: {
        'src/auth.ts': `export const token = "${fakeGithubToken}";\n`,
      },
      message: 'feat: add temporary auth config',
    });

    await repo.commit({
      files: {
        'src/auth.ts': 'export const token = process.env.GITHUB_TOKEN ?? "";\n',
      },
      message: 'fix: read token from env',
    });

    const matches = await scanGitHistoryForSecrets(repo.dir);
    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject({
      ruleId: 'secrets/github-token',
      file: 'src/auth.ts',
      line: 1,
      location: 'git-history',
    });
    expect(matches[0]?.commitHash).toMatch(/^[0-9a-f]{40}$/);
    expect(matches[0]?.redactedValue).not.toContain(fakeGithubToken);
  });
});
