import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { runTrend } from '../../src/cli/commands/trend.js';
import type { Finding } from '../../src/core/types.js';
import {
  appendSnapshot,
  calculateHealthScore,
  createHistorySnapshot,
} from '../../src/scoring/index.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('trend command', () => {
  it('prints helpful message when no history exists', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'haruspex-trend-empty-'));
    tempDirs.push(dir);

    const res = await runTrend({ targetDir: dir });
    expect(res.snapshotCount).toBe(0);
    expect(res.output).toContain('No snapshot history found');
  });

  it('displays snapshots and computes latest delta', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'haruspex-trend-'));
    tempDirs.push(dir);

    const finding: Finding = {
      id: 'code/todo',
      analyzer: 'code',
      severity: 'medium',
      file: 'src/a.ts',
      message: 'Old TODO',
      evidence: 'TODO',
      fix: 'Clean up',
      effort: 'small',
    };

    const s1 = createHistorySnapshot(calculateHealthScore([finding]), [finding], {
      timestamp: '2026-01-01T00:00:00.000Z',
    });
    const s2 = createHistorySnapshot(calculateHealthScore([]), [], {
      timestamp: '2026-01-02T00:00:00.000Z',
    });
    await appendSnapshot(dir, s1);
    await appendSnapshot(dir, s2);

    const res = await runTrend({ targetDir: dir });
    expect(res.snapshotCount).toBe(2);
    expect(res.delta?.overallDelta).toBe(1.5);
    expect(res.output).toContain('Latest delta: +1.5 overall');

    const jsonRes = await runTrend({ targetDir: dir, json: true, limit: 2 });
    const parsed = JSON.parse(jsonRes.output) as {
      snapshots: unknown[];
      delta: { overallDelta: number };
    };
    expect(parsed.snapshots).toHaveLength(2);
    expect(parsed.delta.overallDelta).toBe(1.5);
  });
});
