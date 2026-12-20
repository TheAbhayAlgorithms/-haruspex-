import { describe, expect, it } from 'vitest';
import { calculateFileChurn } from '../../../src/analyzers/git/churn.js';
import type { GitCommit } from '../../../src/analyzers/git/types.js';

describe('calculateFileChurn', () => {
  it('aggregates commits, insertions, deletions, and latest timestamp per file', () => {
    const commits: GitCommit[] = [
      {
        hash: '1',
        authorName: 'Alice',
        authorEmail: 'a@example.com',
        date: '2026-01-01T00:00:00Z',
        subject: 'init',
        files: [
          { path: 'src/a.ts', insertions: 10, deletions: 0 },
          { path: 'src/b.ts', insertions: 50, deletions: 0 },
        ],
      },
      {
        hash: '2',
        authorName: 'Bob',
        authorEmail: 'b@example.com',
        date: '2026-01-10T00:00:00Z',
        subject: 'update a',
        files: [{ path: 'src/a.ts', insertions: 20, deletions: 15 }],
      },
    ];

    const churn = calculateFileChurn(commits);
    expect(churn).toEqual([
      {
        path: 'src/b.ts',
        commits: 1,
        insertions: 50,
        deletions: 0,
        totalChurn: 50,
        lastModified: '2026-01-01T00:00:00Z',
      },
      {
        path: 'src/a.ts',
        commits: 2,
        insertions: 30,
        deletions: 15,
        totalChurn: 45,
        lastModified: '2026-01-10T00:00:00Z',
      },
    ]);
  });

  it('returns an empty array when given no commits', () => {
    expect(calculateFileChurn([])).toEqual([]);
  });
});
