import { describe, expect, it } from 'vitest';
import { detectCommitOutliers } from '../../../src/analyzers/git/outliers.js';
import type { GitCommit } from '../../../src/analyzers/git/types.js';

describe('detectCommitOutliers', () => {
  it('detects commits exceeding maxCommitFiles and sorts by fileCount descending', () => {
    const makeFiles = (
      count: number,
    ): Array<{ path: string; insertions: number; deletions: number }> =>
      Array.from({ length: count }, (_, i) => ({
        path: `src/f${i}.ts`,
        insertions: 1,
        deletions: 0,
      }));

    const commits: GitCommit[] = [
      {
        hash: 'small',
        authorName: 'Alice',
        authorEmail: 'a@example.com',
        date: '2026-01-01T00:00:00Z',
        subject: 'small fix',
        files: makeFiles(3),
      },
      {
        hash: 'huge',
        authorName: 'Bob',
        authorEmail: 'b@example.com',
        date: '2026-01-02T00:00:00Z',
        subject: 'mega refactor',
        files: makeFiles(75),
      },
      {
        hash: 'medium',
        authorName: 'Carol',
        authorEmail: 'c@example.com',
        date: '2026-01-03T00:00:00Z',
        subject: 'medium change',
        files: makeFiles(55),
      },
    ];

    const outliers = detectCommitOutliers(commits, 50);
    expect(outliers.map((o) => ({ hash: o.hash, fileCount: o.fileCount }))).toEqual([
      { hash: 'huge', fileCount: 75 },
      { hash: 'medium', fileCount: 55 },
    ]);
  });
});
