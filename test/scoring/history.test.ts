import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { calculateHealthScore } from '../../src/scoring/calculator.js';
import { appendSnapshot, createHistorySnapshot, loadHistory } from '../../src/scoring/history.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('snapshot history storage', () => {
  it('appends snapshots to .haruspex/history.json and trims beyond maxSnapshots', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'haruspex-history-'));
    tempDirs.push(dir);

    const emptyHistory = await loadHistory(dir);
    expect(emptyHistory.snapshots).toEqual([]);

    const finding: Finding = {
      id: 'code/todo',
      analyzer: 'code',
      severity: 'low',
      file: 'src/a.ts',
      message: 'Old TODO',
      evidence: 'TODO',
      fix: 'Resolve TODO',
      effort: 'trivial',
    };
    const report = calculateHealthScore([finding]);

    for (let i = 1; i <= 3; i++) {
      const snapshot = createHistorySnapshot(report, [finding], {
        timestamp: `2026-01-0${i}T00:00:00.000Z`,
        commitHash: `commit${i}`,
      });
      await appendSnapshot(dir, snapshot, { maxSnapshots: 2 });
    }

    const loaded = await loadHistory(dir);
    expect(loaded.snapshots).toHaveLength(2);
    expect(loaded.snapshots[0]?.commitHash).toBe('commit2');
    expect(loaded.snapshots[1]?.commitHash).toBe('commit3');
    expect(loaded.snapshots[1]?.fingerprints).toHaveLength(1);
  });
});
