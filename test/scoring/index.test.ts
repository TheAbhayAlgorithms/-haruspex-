import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { createBaselineFile, saveBaseline, scoreAuditFindings } from '../../src/scoring/index.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

function makeFinding(overrides: Partial<Finding>): Finding {
  return {
    id: 'code/issue',
    analyzer: 'code',
    severity: 'medium',
    file: 'src/index.ts',
    message: 'Sample issue',
    evidence: 'evidence',
    fix: 'fix it',
    effort: 'small',
    ...overrides,
  };
}

describe('scoreAuditFindings', () => {
  it('applies baseline, scores findings, tracks history trends, and evaluates thresholds', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'haruspex-scoring-facade-'));
    tempDirs.push(dir);

    const legacy = makeFinding({ id: 'git/stale', analyzer: 'git', severity: 'low' });
    await saveBaseline(dir, createBaselineFile([legacy]));

    const firstNew = makeFinding({
      id: 'code/complexity',
      analyzer: 'code',
      severity: 'medium',
      effort: 'small',
    });

    const run1 = await scoreAuditFindings([legacy, firstNew], {
      rootDir: dir,
      saveSnapshot: true,
      timestamp: '2026-01-01T00:00:00.000Z',
      thresholds: { minScore: 80, failOn: 'high' },
    });

    expect(run1.baseline.suppressedFindings).toHaveLength(1);
    expect(run1.baseline.activeFindings).toHaveLength(1);
    expect(run1.report.overallScore).toBe(98.5);
    expect(run1.trend).toBeUndefined();
    expect(run1.thresholdEvaluation.passed).toBe(true);

    const secretFinding = makeFinding({
      id: 'secrets/aws-access-key',
      analyzer: 'secrets',
      severity: 'critical',
      effort: 'trivial',
    });

    const run2 = await scoreAuditFindings([legacy, firstNew, secretFinding], {
      rootDir: dir,
      saveSnapshot: true,
      timestamp: '2026-01-02T00:00:00.000Z',
      thresholds: { minScore: 95, failOn: 'critical', maxScoreDrop: 2 },
    });

    expect(run2.topFixFirst[0]?.finding.id).toBe('secrets/aws-access-key');
    expect(run2.trend?.overallDelta).toBeLessThan(0);
    expect(run2.trend?.newFindingCount).toBe(1);
    expect(run2.thresholdEvaluation.passed).toBe(false);
    expect(run2.thresholdEvaluation.reasons.length).toBeGreaterThanOrEqual(3);
  });
});
