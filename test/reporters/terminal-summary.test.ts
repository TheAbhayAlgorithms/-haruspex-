import { describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { renderTerminalSummary } from '../../src/reporters/terminal-summary.js';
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
      line: 4,
      message: 'Potential AWS Access Key ID exposed in src/config.ts',
      evidence: 'Redacted match: AKIA***K2',
      fix: 'Move to environment variable',
      effort: 'small',
    },
    {
      id: 'code/high-complexity',
      analyzer: 'code',
      severity: 'high',
      file: 'src/engine.ts',
      line: 42,
      message: 'Function runAudit has cyclomatic complexity 19',
      evidence: 'complexity=19',
      fix: 'Extract helper functions',
      effort: 'medium',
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

describe('renderTerminalSummary', () => {
  it('matches snapshot for terminal summary table', () => {
    const output = renderTerminalSummary(createSampleInput(), { color: false });
    expect(output).toMatchSnapshot();
  });
});
