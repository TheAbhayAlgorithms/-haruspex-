import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { runScan } from '../../src/cli/commands/scan.js';
import { CliError, EXIT_CODES } from '../../src/cli/errors.js';
import type { GitFixtureRepo } from '../fixtures/git-repo.js';
import { createSecretsFixtureRepo } from '../fixtures/secrets-repo.js';

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((fn) => fn()));
});

describe('scan command', () => {
  it('audits a repo, writes JSON output, and returns CI exit codes for --fail-on', async () => {
    const repo: GitFixtureRepo = await createSecretsFixtureRepo();
    cleanups.push(() => repo.cleanup());

    const outDir = await mkdtemp(join(tmpdir(), 'haruspex-scan-out-'));
    cleanups.push(() => rm(outDir, { recursive: true, force: true }));
    const outPath = join(outDir, 'report.json');

    const failRun = await runScan({
      targetDir: repo.dir,
      format: 'json',
      output: outPath,
      offline: true,
      failOn: 'critical',
      quiet: true,
    });

    expect(failRun.exitCode).toBe(EXIT_CODES.THRESHOLD_FAILED);
    const written = JSON.parse(await readFile(outPath, 'utf8')) as {
      overallScore: number;
      findings: unknown[];
    };
    expect(written.overallScore).toBeLessThan(100);
    expect(written.findings.length).toBeGreaterThan(0);

    const passRun = await runScan({
      targetDir: repo.dir,
      format: 'json',
      output: outPath,
      offline: true,
      failOn: 'none',
      minScore: 0,
      quiet: true,
    });
    expect(passRun.exitCode).toBe(EXIT_CODES.SUCCESS);
  });

  it('throws a helpful CliError for invalid --fail-on severity', async () => {
    await expect(runScan({ failOn: 'bogus', quiet: true })).rejects.toBeInstanceOf(CliError);
  });
});
