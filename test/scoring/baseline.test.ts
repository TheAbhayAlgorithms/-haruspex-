import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import {
  applyBaseline,
  createBaselineFile,
  loadBaseline,
  saveBaseline,
} from '../../src/scoring/baseline.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

function makeFinding(overrides: Partial<Finding>): Finding {
  return {
    id: 'code/high-complexity',
    analyzer: 'code',
    severity: 'high',
    file: 'src/app.ts',
    line: 10,
    message: 'Function processOrder has cyclomatic complexity 18',
    evidence: 'complexity=18',
    fix: 'Split function',
    effort: 'medium',
    ...overrides,
  };
}

describe('baseline persistence and suppression', () => {
  it('saves, loads, and suppresses legacy findings while keeping new ones active', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'haruspex-baseline-'));
    tempDirs.push(dir);

    const legacyFinding = makeFinding({ line: 10 });
    const baseline = createBaselineFile([legacyFinding], '2026-01-01T00:00:00.000Z');
    await saveBaseline(dir, baseline);

    const loaded = await loadBaseline(dir);
    expect(loaded?.entries).toHaveLength(1);

    const shiftedLegacy = makeFinding({ line: 25 });
    const newFinding = makeFinding({
      id: 'secrets/aws-access-key',
      analyzer: 'secrets',
      severity: 'critical',
      file: 'src/env.ts',
      message: 'Potential AWS Access Key ID exposed in src/env.ts',
    });

    const filtered = applyBaseline([shiftedLegacy, newFinding], loaded);
    expect(filtered.suppressedFindings).toEqual([shiftedLegacy]);
    expect(filtered.activeFindings).toEqual([newFinding]);
  });

  it('returns undefined when baseline file does not exist', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'haruspex-baseline-missing-'));
    tempDirs.push(dir);
    await expect(loadBaseline(dir)).resolves.toBeUndefined();
  });
});
