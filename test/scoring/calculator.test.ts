import { describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { calculateCategoryScores, calculateHealthScore } from '../../src/scoring/calculator.js';

function makeFinding(overrides: Partial<Finding>): Finding {
  return {
    id: 'code/test',
    analyzer: 'code',
    severity: 'medium',
    message: 'Test finding',
    evidence: 'evidence',
    fix: 'fix it',
    effort: 'small',
    ...overrides,
  };
}

describe('health score calculator', () => {
  it('returns 100 across all categories when there are no findings', () => {
    const report = calculateHealthScore([]);
    expect(report.overallScore).toBe(100);
    expect(report.totalFindings).toBe(0);
    expect(report.categories.git.score).toBe(100);
    expect(report.categories.deps.score).toBe(100);
    expect(report.categories.code.score).toBe(100);
    expect(report.categories.secrets.score).toBe(100);
  });

  it('deducts severity penalties per category and clamps scores at 0', () => {
    const findings: Finding[] = [
      makeFinding({ analyzer: 'secrets', severity: 'critical' }),
      makeFinding({ analyzer: 'code', severity: 'high' }),
      makeFinding({ analyzer: 'code', severity: 'medium' }),
      makeFinding({ analyzer: 'git', severity: 'low' }),
    ];

    const categories = calculateCategoryScores(findings);
    expect(categories.secrets.score).toBe(75);
    expect(categories.code.score).toBe(83);
    expect(categories.git.score).toBe(98);
    expect(categories.deps.score).toBe(100);

    const report = calculateHealthScore(findings);
    expect(report.overallScore).toBeCloseTo(88.3, 1);
    expect(report.countsBySeverity.critical).toBe(1);

    const saturated = calculateCategoryScores(
      Array.from({ length: 10 }, () => makeFinding({ analyzer: 'secrets', severity: 'critical' })),
    );
    expect(saturated.secrets.score).toBe(0);
  });
});
