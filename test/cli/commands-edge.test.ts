import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { getChangedFilesSinceBase } from '../../src/cli/changed-files.js';
import { runScan } from '../../src/cli/commands/scan.js';
import { runTrend } from '../../src/cli/commands/trend.js';
import { CliError } from '../../src/cli/errors.js';
import { GitFixtureRepo } from '../fixtures/git-repo.js';

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((fn) => fn()));
});

describe('CLI command edge cases', () => {
  it('throws CliError when --changed-only is used outside git or with invalid base ref', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'haruspex-cli-nogit-'));
    cleanups.push(() => rm(dir, { recursive: true, force: true }));

    await expect(getChangedFilesSinceBase(dir, 'main')).rejects.toBeInstanceOf(CliError);

    const repo = await GitFixtureRepo.create('haruspex-cli-badref-');
    cleanups.push(() => repo.cleanup());
    await repo.commit({ files: { 'a.ts': 'export const a = 1;\n' }, message: 'init' });

    await expect(
      getChangedFilesSinceBase(repo.dir, 'nonexistent-branch-xyz'),
    ).rejects.toBeInstanceOf(CliError);
  });

  it('runs scan with --changed-only and --verbose and trend with --json on empty history', async () => {
    const repo = await GitFixtureRepo.create('haruspex-cli-changed-scan-');
    cleanups.push(() => repo.cleanup());

    await repo.commit({ files: { 'src/a.ts': 'export const a = 1;\n' }, message: 'init' });
    await repo.checkout('feat/test', true);
    await repo.commit({ files: { 'src/b.ts': 'export const b = 2;\n' }, message: 'feat: b' });

    const outDir = await mkdtemp(join(tmpdir(), 'haruspex-cli-changed-out-'));
    cleanups.push(() => rm(outDir, { recursive: true, force: true }));

    const scanRes = await runScan({
      targetDir: repo.dir,
      changedOnly: 'main',
      offline: true,
      verbose: true,
      quiet: true,
      format: 'json',
      output: join(outDir, 'changed.json'),
    });
    expect(scanRes.exitCode).toBe(0);

    const emptyTrend = await runTrend({ targetDir: repo.dir, json: true });
    expect(JSON.parse(emptyTrend.output)).toEqual({ snapshots: [] });
  });
});
