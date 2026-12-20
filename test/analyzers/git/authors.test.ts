import { describe, expect, it } from 'vitest';
import { calculateAuthorStats } from '../../../src/analyzers/git/authors.js';
import type { GitCommit } from '../../../src/analyzers/git/types.js';

describe('calculateAuthorStats', () => {
  it('aggregates commits, lines, and unique files per author email', () => {
    const commits: GitCommit[] = [
      {
        hash: '1',
        authorName: 'Alice',
        authorEmail: 'Alice@Example.com',
        date: '2026-01-01T00:00:00Z',
        subject: 'c1',
        files: [
          { path: 'src/a.ts', insertions: 10, deletions: 2 },
          { path: 'src/b.ts', insertions: 5, deletions: 0 },
        ],
      },
      {
        hash: '2',
        authorName: 'Alice',
        authorEmail: 'alice@example.com',
        date: '2026-01-02T00:00:00Z',
        subject: 'c2',
        files: [{ path: 'src/a.ts', insertions: 3, deletions: 1 }],
      },
      {
        hash: '3',
        authorName: 'Bob',
        authorEmail: 'bob@example.com',
        date: '2026-01-03T00:00:00Z',
        subject: 'c3',
        files: [{ path: 'src/c.ts', insertions: 20, deletions: 0 }],
      },
    ];

    const stats = calculateAuthorStats(commits);
    expect(stats).toEqual([
      {
        name: 'Alice',
        email: 'Alice@Example.com',
        commits: 2,
        insertions: 18,
        deletions: 3,
        filesTouched: 2,
      },
      {
        name: 'Bob',
        email: 'bob@example.com',
        commits: 1,
        insertions: 20,
        deletions: 0,
        filesTouched: 1,
      },
    ]);
  });
});
