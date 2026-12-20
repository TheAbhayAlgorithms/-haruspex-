import { describe, expect, it } from 'vitest';

import { computeTrendDelta, detectRegressions } from '../../src/scoring/trends.js';
import type { HistorySnapshot } from '../../src/scoring/types.js';

function makeSnapshot(overrides: Partial<HistorySnapshot>): HistorySnapshot {
  return {
    timestamp: '2026-01-01T00:00:00.000Z',
    overallScore: 90,
    categoryScores: {
      git: 95,
      deps: 90,
      code: 85,
      secrets: 100,
    },
    totalFindings: 2,
    countsBySeverity: {
      info: 0,
      low: 1,
      medium: 1,
      high: 0,
      critical: 0,
    },
    fingerprints: ['fp-1', 'fp-2'],
    ...overrides,
  };
}

describe('trend delta and regression detection', () => {
  it('computes overall and category deltas along with new and resolved findings', () => {
    const previous = makeSnapshot({});
    const current = makeSnapshot({
      timestamp: '2026-01-02T00:00:00.000Z',
      overallScore: 84,
      categoryScores: {
        git: 95,
        deps: 90,
        code: 90,
        secrets: 75,
      },
      fingerprints: ['fp-2', 'fp-3', 'fp-4'],
    });

    const delta = computeTrendDelta(previous, current);
    expect(delta.overallDelta).toBe(-6);
    expect(delta.categoryDeltas.code).toBe(5);
    expect(delta.categoryDeltas.secrets).toBe(-25);
    expect(delta.newFindingCount).toBe(2);
    expect(delta.resolvedFindingCount).toBe(1);
    expect(delta.regressedCategories).toEqual(['secrets']);
    expect(delta.isRegression).toBe(true);

    const regressions = detectRegressions(delta, 2);
    expect(regressions).toHaveLength(2);
    expect(regressions[0]).toContain('Overall health score dropped');
    expect(regressions[1]).toContain('secrets');
  });

  it('reports no regressions when score improves', () => {
    const previous = makeSnapshot({ overallScore: 80 });
    const current = makeSnapshot({ overallScore: 90 });

    const delta = computeTrendDelta(previous, current);
    expect(delta.isRegression).toBe(false);
    expect(detectRegressions(delta)).toEqual([]);
  });
});
