import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { runScan } from '../../src/cli/commands/scan.js';
import { GitFixtureRepo } from '../fixtures/git-repo.js';

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((fn) => fn()));
});

describe('performance and memory budget on large generated repo', () => {
  it('audits a 200-file repository within time and heap memory budgets', async () => {
    const repo = await GitFixtureRepo.create('haruspex-perf-');
    cleanups.push(() => repo.cleanup());

    const files: Record<string, string> = {
      'package.json': JSON.stringify({ name: 'perf-fixture', version: '1.0.0' }),
    };
    for (let i = 0; i < 200; i++) {
      files[`src/mod_${i}.ts`] = [
        `export function compute_${i}(x: number): number {`,
        '  if (x > 10) {',
        '    return x * 2;',
        '  }',
        '  return x + 1;',
        '}',
      ].join('\n');
    }

    await repo.commit({ files, message: 'feat: generate 200-file repository' });

    const outDir = await mkdtemp(join(tmpdir(), 'haruspex-perf-out-'));
    cleanups.push(() => rm(outDir, { recursive: true, force: true }));

    const heapBefore = process.memoryUsage().heapUsed;
    const startMs = performance.now();

    const result = await runScan({
      targetDir: repo.dir,
      format: 'json',
      output: join(outDir, 'perf.json'),
      offline: true,
      quiet: true,
    });

    const elapsedMs = performance.now() - startMs;
    const heapDeltaMb = (process.memoryUsage().heapUsed - heapBefore) / (1024 * 1024);

    expect(result.scored.report.overallScore).toBeGreaterThan(0);
    expect(elapsedMs).toBeLessThan(15_000);
    expect(heapDeltaMb).toBeLessThan(350);
  }, 20_000);
});
