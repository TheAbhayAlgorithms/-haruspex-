import { describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { renderTerminalFindings } from '../../src/reporters/terminal-findings.js';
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
      id: 'git/stale-file',
      analyzer: 'git',
      severity: 'low',
      file: 'src/legacy.ts',
      message: 'File has not been modified in 220 days',
      evidence: 'daysSinceLastChange=220',
      fix: 'Review or archive unused file',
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

describe('renderTerminalFindings', () => {
  it('matches snapshot for top-10 fix list and severity-grouped findings', () => {
    const output = renderTerminalFindings(createSampleInput(), { color: false });
    expect(output).toMatchSnapshot();
  });
});
