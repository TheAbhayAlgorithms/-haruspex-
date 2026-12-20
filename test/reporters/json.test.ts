import { describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { JsonReporter } from '../../src/reporters/json.js';
import type { ReporterInput } from '../../src/reporters/types.js';
import {
  calculateHealthScore,
  createHistorySnapshot,
  rankFixFirstFindings,
} from '../../src/scoring/index.js';

function createSampleInput(): ReporterInput {
  const findings: Finding[] = [
    {
      id: 'code/unreachable',
      analyzer: 'code',
      severity: 'medium',
      file: 'src/util.ts',
      line: 14,
      message: 'Unreachable statement after return',
      evidence: 'return x;',
      fix: 'Remove dead code',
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

describe('JsonReporter', () => {
  it('matches snapshot and produces valid JSON', () => {
    const reporter = new JsonReporter();
    const output = reporter.render(createSampleInput());
    expect(() => JSON.parse(output) as unknown).not.toThrow();
    expect(output).toMatchSnapshot();
  });
});
