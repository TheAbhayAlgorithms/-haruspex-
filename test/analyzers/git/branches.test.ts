import { describe, expect, it } from 'vitest';
import { detectLongLivedBranches } from '../../../src/analyzers/git/branches.js';
import type { RawBranchRef } from '../../../src/analyzers/git/client.js';

describe('detectLongLivedBranches', () => {
  it('flags non-default branches older than threshold and ignores main/master/develop', () => {
    const now = new Date('2026-04-01T00:00:00Z');
    const refs: RawBranchRef[] = [
      { name: 'main', current: true, lastCommitDate: '2025-01-01T00:00:00Z' },
      { name: 'develop', current: false, lastCommitDate: '2025-01-01T00:00:00Z' },
      { name: 'feat/old', current: false, lastCommitDate: '2026-01-01T00:00:00Z' },
      { name: 'feat/recent', current: false, lastCommitDate: '2026-03-20T00:00:00Z' },
    ];

    const result = detectLongLivedBranches(refs, 30, now);
    expect(result).toHaveLength(1);
    expect(result[0]?.name).toBe('feat/old');
    expect(result[0]?.ageDays).toBe(90);
  });
});
