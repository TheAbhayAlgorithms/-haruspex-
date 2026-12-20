import { describe, expect, it } from 'vitest';
import { buildRepoGitFindings } from '../../../src/analyzers/git/findings-repo.js';

describe('buildRepoGitFindings', () => {
  it('emits bus-factor, co-change coupling, outlier, and branch findings', () => {
    const findings = buildRepoGitFindings({
      busFactors: [
        {
          directory: 'src/core',
          busFactor: 1,
          totalCommits: 10,
          topAuthor: 'Alice',
          topAuthorShare: 0.9,
        },
        {
          directory: 'src/tiny',
          busFactor: 1,
          totalCommits: 2,
          topAuthor: 'Bob',
          topAuthorShare: 1,
        },
      ],
      coupling: [{ fileA: 'src/a.ts', fileB: 'src/b.ts', sharedCommits: 5, confidence: 0.9 }],
      outliers: [
        {
          hash: 'abcdef123456',
          subject: 'massive cleanup',
          authorName: 'Alice',
          date: '2026-01-01T00:00:00Z',
          fileCount: 80,
        },
      ],
      longLivedBranches: [
        {
          name: 'feat/stale',
          current: false,
          lastCommitDate: '2025-11-01T00:00:00Z',
          ageDays: 90,
        },
      ],
    });

    expect(findings.map((f) => ({ id: f.id, severity: f.severity }))).toEqual([
      { id: 'git/low-bus-factor', severity: 'medium' },
      { id: 'git/co-change-coupling', severity: 'medium' },
      { id: 'git/commit-outlier', severity: 'low' },
      { id: 'git/long-lived-branch', severity: 'low' },
    ]);
  });
});
