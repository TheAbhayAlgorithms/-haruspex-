import { describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { calculateHealthScore } from '../../src/scoring/calculator.js';
import { evaluateThresholds } from '../../src/scoring/thresholds.js';
import type { TrendDelta } from '../../src/scoring/types.js';

function makeFinding(severity: Finding['severity']): Finding {
  return {
    id: 'code/issue',
    analyzer: 'code',
    severity,
    message: 'Issue',
    evidence: 'evidence',
    fix: 'fix',
    effort: 'small',
  };
}

describe('evaluateThresholds', () => {
  it('passes when overall score, category scores, severity, and regressions are within limits', () => {
    const findings = [makeFinding('low')];
    const report = calculateHealthScore(findings);
    const result = evaluateThresholds(report, findings, {
      minScore: 90,
      failOn: 'high',
      categoryMinScores: { code: 90 },
    });

    expect(result.passed).toBe(true);
    expect(result.reasons).toEqual([]);
  });

  it('fails with clear reasons when minScore, categoryMinScores, failOn, or maxScoreDrop are violated', () => {
    const findings = [makeFinding('critical'), makeFinding('high')];
    const report = calculateHealthScore(findings);
    const delta: TrendDelta = {
      previousTimestamp: '2026-01-01T00:00:00.000Z',
      currentTimestamp: '2026-01-02T00:00:00.000Z',
      overallDelta: -8,
      categoryDeltas: { git: 0, deps: 0, code: -15, secrets: 0 },
      newFindingCount: 1,
      resolvedFindingCount: 0,
      regressedCategories: ['code'],
      isRegression: true,
    };

    const result = evaluateThresholds(
      report,
      findings,
      {
        minScore: 95,
        failOn: 'high',
        maxScoreDrop: 3,
        categoryMinScores: { code: 80 },
      },
      delta,
    );

    expect(result.passed).toBe(false);
    expect(result.reasons.length).toBeGreaterThanOrEqual(4);
  });
});
