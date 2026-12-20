import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { GitClient } from '../../../src/analyzers/git/client.js';
import { GitFixtureRepo } from '../../fixtures/git-repo.js';

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((fn) => fn()));
});

describe('GitClient', () => {
  it('returns false for non-git directories', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'haruspex-nongit-'));
    cleanups.push(() => fs.rm(dir, { recursive: true, force: true }));

    const client = new GitClient(dir);
    expect(await client.isGitRepo()).toBe(false);
    expect(await client.isShallowClone()).toBe(false);
    expect(await client.getRawLog()).toBe('');
    expect(await client.getBranchRefs()).toEqual([]);
  });

  it('detects full vs shallow clones and lists local branches', async () => {
    const repo = await GitFixtureRepo.create();
    cleanups.push(() => repo.cleanup());

    await repo.commit({
      files: { 'a.ts': 'export const a = 1;\n' },
      message: 'feat: initial',
      date: '2026-01-01T10:00:00Z',
    });
    await repo.checkout('feature/test', true);
    await repo.commit({
      files: { 'b.ts': 'export const b = 2;\n' },
      message: 'feat: branch work',
      date: '2026-01-02T10:00:00Z',
    });

    const client = new GitClient(repo.dir);
    expect(await client.isGitRepo()).toBe(true);
    expect(await client.isShallowClone()).toBe(false);

    const branches = await client.getBranchRefs();
    expect(branches.map((b) => b.name).sort()).toEqual(['feature/test', 'main']);
    expect(branches.find((b) => b.name === 'feature/test')?.current).toBe(true);

    const shallow = await repo.createShallowClone();
    cleanups.push(() => shallow.cleanup());
    const shallowClient = new GitClient(shallow.dir);
    expect(await shallowClient.isShallowClone()).toBe(true);
  });
});
