import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import {
  REPORT_FORMATS,
  createReporter,
  renderAndWriteReport,
  type ReporterInput,
} from '../../src/reporters/index.js';
import {
  calculateHealthScore,
  createHistorySnapshot,
  rankFixFirstFindings,
} from '../../src/scoring/index.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

function createSampleInput(): ReporterInput {
  const findings: Finding[] = [
    {
      id: 'code/todo-debt',
      analyzer: 'code',
      severity: 'low',
      file: 'src/app.ts',
      line: 3,
      message: 'TODO older than 90 days',
      evidence: 'TODO: refactor',
      fix: 'Complete or remove TODO',
      effort: 'small',
    },
  ];
  const report = calculateHealthScore(findings);
  const rankedFindings = rankFixFirstFindings(findings);
  return {
    rootDir: '/repo',
    generatedAt: '2026-01-01T00:00:00.000Z',
    toolVersion: '0.1.0',
    scored: {
      report,
      baseline: { activeFindings: findings, suppressedFindings: [] },
      rankedFindings,
      topFixFirst: rankedFindings.slice(0, 10),
      snapshot: createHistorySnapshot(report, findings, {
        timestamp: '2026-01-01T00:00:00.000Z',
      }),
      thresholdEvaluation: { passed: true, reasons: [] },
    },
  };
}

describe('reporter factory and renderAndWriteReport', () => {
  it('creates reporters for all supported formats and writes output files', async () => {
    const input = createSampleInput();

    for (const format of REPORT_FORMATS) {
      const reporter = createReporter(format);
      expect(reporter.format).toBe(format);
      expect(reporter.render(input, { color: false }).length).toBeGreaterThan(0);
    }

    const dir = await mkdtemp(join(tmpdir(), 'haruspex-reporter-index-'));
    tempDirs.push(dir);

    const sarifPath = join(dir, 'results.sarif');
    const result = await renderAndWriteReport(input, { outputPath: sarifPath });
    expect(result.format).toBe('sarif');
    expect(result.writtenPath).toBe(sarifPath);
    await expect(readFile(sarifPath, 'utf8')).resolves.toContain('"version": "2.1.0"');
  });
});
