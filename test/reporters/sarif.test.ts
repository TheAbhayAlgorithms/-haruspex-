import { describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { SarifReporter } from '../../src/reporters/sarif.js';
import type { ReporterInput } from '../../src/reporters/types.js';
import {
  calculateHealthScore,
  createHistorySnapshot,
  rankFixFirstFindings,
} from '../../src/scoring/index.js';

function createSampleInput(): ReporterInput {
  const findings: Finding[] = [
    {
      id: 'secrets/aws-access-key',
      analyzer: 'secrets',
      severity: 'critical',
      file: 'src/config.ts',
      line: 5,
      message: 'Potential AWS Access Key ID exposed in src/config.ts',
      evidence: 'Redacted match: AKIA***K2',
      fix: 'Move to environment variable',
      effort: 'small',
    },
    {
      id: 'git/long-lived-branch',
      analyzer: 'git',
      severity: 'info',
      message: 'Branch feat/old has been open for 45 days',
      evidence: 'ageDays=45',
      fix: 'Merge or delete stale branch',
      effort: 'trivial',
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

describe('SarifReporter', () => {
  it('matches snapshot and produces valid SARIF 2.1.0 structure', () => {
    const reporter = new SarifReporter();
    const output = reporter.render(createSampleInput());
    const parsed = JSON.parse(output) as {
      version: string;
      runs: Array<{ tool: { driver: { rules: unknown[] } }; results: unknown[] }>;
    };

    expect(parsed.version).toBe('2.1.0');
    expect(parsed.runs[0]?.tool.driver.rules).toHaveLength(2);
    expect(parsed.runs[0]?.results).toHaveLength(2);
    expect(output).toMatchSnapshot();
  });
});
