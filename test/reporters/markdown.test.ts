import { describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { MarkdownReporter } from '../../src/reporters/markdown.js';
import type { ReporterInput } from '../../src/reporters/types.js';
import {
  calculateHealthScore,
  createHistorySnapshot,
  rankFixFirstFindings,
} from '../../src/scoring/index.js';

function createSampleInput(): ReporterInput {
  const findings: Finding[] = [
    {
      id: 'code/circular-dependency',
      analyzer: 'code',
      severity: 'high',
      file: 'src/a.ts',
      message: 'Circular dependency detected: src/a.ts -> src/b.ts -> src/a.ts',
      evidence: 'cycle length 2',
      fix: 'Break cycle via shared interface',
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
      trend: {
        previousTimestamp: '2025-12-31T00:00:00.000Z',
        currentTimestamp: '2026-01-01T00:00:00.000Z',
        overallDelta: -3.6,
        categoryDeltas: { git: 0, deps: 0, code: -12, secrets: 0 },
        newFindingCount: 1,
        resolvedFindingCount: 0,
        regressedCategories: ['code'],
        isRegression: true,
      },
      thresholdEvaluation: { passed: true, reasons: [] },
    },
  };
}

describe('MarkdownReporter', () => {
  it('matches snapshot for PR-comment Markdown output', () => {
    const reporter = new MarkdownReporter();
    const output = reporter.render(createSampleInput());
    expect(output).toMatchSnapshot();
  });
});
