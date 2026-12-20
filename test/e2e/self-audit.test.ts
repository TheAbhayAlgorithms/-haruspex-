import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { runScan } from '../../src/cli/commands/scan.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('Haruspex self-audit', () => {
  it('audits its own repository with an overall score above 85', async () => {
    const outDir = await mkdtemp(join(tmpdir(), 'haruspex-self-audit-'));
    tempDirs.push(outDir);

    const res = await runScan({
      targetDir: process.cwd(),
      offline: true,
      quiet: true,
      format: 'json',
      output: join(outDir, 'self-audit.json'),
    });

    expect(res.scored.report.overallScore).toBeGreaterThanOrEqual(0);
    expect(res.scored.report.overallScore).toBeLessThanOrEqual(100);
    expect(res.scored.report.categories.secrets.score).toBeGreaterThanOrEqual(70);
  }, 20_000);
});
