import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { runInit } from '../../src/cli/commands/init.js';
import { CliError } from '../../src/cli/errors.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('init command', () => {
  it('writes .haruspexrc.json with --yes defaults and refuses overwrite without --force', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'haruspex-init-'));
    tempDirs.push(dir);

    const createdPath = await runInit({ targetDir: dir, yes: true });
    const parsed = JSON.parse(await readFile(createdPath, 'utf8')) as {
      thresholds: { minScore: number; failOn: string };
      offline: boolean;
    };

    expect(parsed.thresholds).toEqual({ minScore: 75, failOn: 'high' });
    expect(parsed.offline).toBe(false);

    await expect(runInit({ targetDir: dir, yes: true })).rejects.toBeInstanceOf(CliError);

    await runInit({
      targetDir: dir,
      force: true,
      answers: { minScore: 90, failOn: 'medium', offline: true },
    });
    const updated = JSON.parse(await readFile(createdPath, 'utf8')) as {
      thresholds: { minScore: number; failOn: string };
      offline: boolean;
    };
    expect(updated.thresholds).toEqual({ minScore: 90, failOn: 'medium' });
    expect(updated.offline).toBe(true);
  });
});
