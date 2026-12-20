import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import {
  applyBaseline,
  calculateHealthScore,
  createBaselineFile,
  DEFAULT_CATEGORY_WEIGHTS,
  evaluateThresholds,
  loadBaseline,
  loadHistory,
  rankFixFirstFindings,
  resolveBaselinePath,
  resolveCategoryWeights,
} from '../../src/scoring/index.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

function makeFinding(overrides: Partial<Finding>): Finding {
  return {
    id: 'code/a',
    analyzer: 'code',
    severity: 'medium',
    file: 'src/a.ts',
    message: 'Msg',
    evidence: 'ev',
    fix: 'fix',
    effort: 'small',
    ...overrides,
  };
}

describe('scoring edge cases', () => {
  it('falls back to default weights when all overrides sum to zero or less', () => {
    expect(resolveCategoryWeights({ git: 0, deps: 0, code: 0, secrets: 0 })).toEqual(
      DEFAULT_CATEGORY_WEIGHTS,
    );
  });

  it('deduplicates baseline entries and handles malformed baseline/history files', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'haruspex-scoring-edge-'));
    tempDirs.push(dir);

    const dup = makeFinding({});
    const baseline = createBaselineFile([dup, dup]);
    expect(baseline.entries).toHaveLength(1);
    expect(applyBaseline([dup], { version: 1, createdAt: '', entries: [] }).activeFindings).toEqual(
      [dup],
    );

    const badBaselinePath = resolveBaselinePath(dir, 'bad-baseline.json');
    await writeFile(badBaselinePath, '{"version":99}', 'utf8');
    await expect(loadBaseline(dir, 'bad-baseline.json')).resolves.toBeUndefined();

    const badHistoryPath = join(dir, 'bad-history.json');
    await writeFile(badHistoryPath, '{"version":2}', 'utf8');
    await expect(loadHistory(dir, badHistoryPath)).resolves.toEqual({ version: 1, snapshots: [] });
  });

  it('breaks priority ties deterministically and skips undefined category thresholds', () => {
    const f1 = makeFinding({ id: 'code/b', file: 'b.ts', severity: 'medium', effort: 'small' });
    const f2 = makeFinding({ id: 'code/a', file: 'a.ts', severity: 'medium', effort: 'small' });
    const f3 = makeFinding({ id: 'code/a', file: 'c.ts', severity: 'medium', effort: 'small' });

    const ranked = rankFixFirstFindings([f1, f3, f2]);
    expect(ranked.map((r) => `${r.finding.id}:${r.finding.file}`)).toEqual([
      'code/a:a.ts',
      'code/a:c.ts',
      'code/b:b.ts',
    ]);

    const report = calculateHealthScore([f1]);
    const evalRes = evaluateThresholds(report, [f1], {
      categoryMinScores: { git: undefined, code: 50 },
    });
    expect(evalRes.passed).toBe(true);
  });
});
