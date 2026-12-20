import { afterEach, describe, expect, it } from 'vitest';

import { runBaseline } from '../../src/cli/commands/baseline.js';
import { loadBaseline } from '../../src/scoring/index.js';
import type { GitFixtureRepo } from '../fixtures/git-repo.js';
import { createSecretsFixtureRepo } from '../fixtures/secrets-repo.js';

const repos: GitFixtureRepo[] = [];

afterEach(async () => {
  await Promise.all(repos.splice(0).map((repo) => repo.cleanup()));
});

describe('baseline command', () => {
  it('captures current findings into .haruspex/baseline.json', async () => {
    const repo = await createSecretsFixtureRepo();
    repos.push(repo);

    const res = await runBaseline({ targetDir: repo.dir, offline: true, quiet: true });
    expect(res.entryCount).toBeGreaterThan(0);

    const loaded = await loadBaseline(repo.dir);
    expect(loaded?.entries).toHaveLength(res.entryCount);
  });
});
