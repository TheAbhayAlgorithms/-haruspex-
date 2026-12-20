import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterEach, describe, expect, it } from 'vitest';

import { createSecretsFixtureRepo } from '../fixtures/secrets-repo.js';

const execFileAsync = promisify(execFile);
const CLI_BIN = path.resolve(process.cwd(), 'dist/index.js');
const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((fn) => fn()));
});

async function runCli(
  args: string[],
  cwd?: string,
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  try {
    const { stdout, stderr } = await execFileAsync(process.execPath, [CLI_BIN, ...args], {
      cwd,
      timeout: 15_000,
    });
    return { stdout, stderr, exitCode: 0 };
  } catch (error) {
    const err = error as { stdout?: string; stderr?: string; code?: number };
    return {
      stdout: err.stdout ?? '',
      stderr: err.stderr ?? '',
      exitCode: typeof err.code === 'number' ? err.code : 1,
    };
  }
}

describe('built CLI binary end-to-end', () => {
  it('supports --version, explain, init, baseline, scan, trend, and hook', async () => {
    const versionRes = await runCli(['--version']);
    expect(versionRes.exitCode).toBe(0);
    expect(versionRes.stdout.trim()).toBe('0.1.0');

    const explainRes = await runCli(['explain', 'secrets/aws-access-key']);
    expect(explainRes.exitCode).toBe(0);
    expect(explainRes.stdout).toContain('AWS Access Key ID');

    const repo = await createSecretsFixtureRepo();
    cleanups.push(() => repo.cleanup());

    const initRes = await runCli(['init', repo.dir, '--yes']);
    expect(initRes.exitCode).toBe(0);

    const outDir = await mkdtemp(path.join(tmpdir(), 'haruspex-e2e-out-'));
    cleanups.push(() => rm(outDir, { recursive: true, force: true }));
    const reportPath = path.join(outDir, 'audit.json');

    const failScan = await runCli([
      '--quiet',
      'scan',
      repo.dir,
      '--offline',
      '--format',
      'json',
      '--output',
      reportPath,
      '--fail-on',
      'critical',
      '--save-snapshot',
    ]);
    expect(failScan.exitCode).toBe(1);

    const parsedReport = JSON.parse(await readFile(reportPath, 'utf8')) as {
      overallScore: number;
      findings: unknown[];
    };
    expect(parsedReport.findings.length).toBeGreaterThan(0);

    const trendRes = await runCli(['trend', repo.dir, '--json']);
    expect(trendRes.exitCode).toBe(0);
    expect(trendRes.stdout).toContain('"snapshots"');

    const baselineRes = await runCli(['--quiet', 'baseline', repo.dir, '--offline']);
    expect(baselineRes.exitCode).toBe(0);

    const hookRes = await runCli(['hook', repo.dir]);
    expect(hookRes.exitCode).toBe(0);
    expect(hookRes.stdout).toContain('Installed pre-push hook');
  }, 20_000);
});
