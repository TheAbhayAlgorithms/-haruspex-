import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { installPrePushHook } from '../../src/cli/commands/hook.js';
import { CliError } from '../../src/cli/errors.js';
import { GitFixtureRepo } from '../fixtures/git-repo.js';

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((fn) => fn()));
});

describe('hook command', () => {
  it('installs an executable pre-push hook and guards against accidental overwrite', async () => {
    const repo = await GitFixtureRepo.create('haruspex-hook-');
    cleanups.push(() => repo.cleanup());

    const hookPath = await installPrePushHook({ targetDir: repo.dir, failOn: 'critical' });
    const content = await readFile(hookPath, 'utf8');
    expect(content).toContain('npx haruspex scan --offline --fail-on critical');

    const info = await stat(hookPath);
    expect((info.mode & 0o111) !== 0).toBe(true);

    await expect(installPrePushHook({ targetDir: repo.dir })).rejects.toBeInstanceOf(CliError);
    await expect(
      installPrePushHook({ targetDir: repo.dir, force: true, failOn: 'medium' }),
    ).resolves.toBe(hookPath);
  });

  it('throws a helpful CliError outside a git repository', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'haruspex-no-git-'));
    cleanups.push(() => rm(dir, { recursive: true, force: true }));

    await expect(installPrePushHook({ targetDir: dir })).rejects.toBeInstanceOf(CliError);
  });
});
