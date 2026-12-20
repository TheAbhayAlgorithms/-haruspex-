import { describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { getTopPriorityFindings, rankFixFirstFindings } from '../../src/scoring/priority.js';

function makeFinding(overrides: Partial<Finding>): Finding {
  return {
    id: 'code/sample',
    analyzer: 'code',
    severity: 'medium',
    message: 'Sample finding',
    evidence: 'evidence',
    fix: 'fix it',
    effort: 'medium',
    ...overrides,
  };
}

describe('fix-first priority ranking', () => {
  it('ranks findings by impact divided by effort cost descending', () => {
    const highTrivial = makeFinding({
      id: 'deps/vuln',
      analyzer: 'deps',
      severity: 'high',
      effort: 'trivial',
    });
    const criticalLarge = makeFinding({
      id: 'code/god-file',
      severity: 'critical',
      effort: 'large',
    });
    const lowSmall = makeFinding({
      id: 'git/stale',
      analyzer: 'git',
      severity: 'low',
      effort: 'small',
    });

    const ranked = rankFixFirstFindings([lowSmall, criticalLarge, highTrivial]);
    expect(ranked.map((item) => item.finding.id)).toEqual([
      'deps/vuln',
      'code/god-file',
      'git/stale',
    ]);
    expect(ranked[0]?.priorityScore).toBe(12);
    expect(ranked[1]?.priorityScore).toBe(3.13);
    expect(ranked[2]?.priorityScore).toBe(1);
  });

  it('returns top N findings and handles zero limit', () => {
    const findings = [
      makeFinding({ id: 'a', severity: 'low', effort: 'small' }),
      makeFinding({ id: 'b', severity: 'critical', effort: 'trivial' }),
      makeFinding({ id: 'c', severity: 'medium', effort: 'small' }),
    ];

    expect(getTopPriorityFindings(findings, 2).map((item) => item.finding.id)).toEqual(['b', 'c']);
    expect(getTopPriorityFindings(findings, 0)).toEqual([]);
  });
});
