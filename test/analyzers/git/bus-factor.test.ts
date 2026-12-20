import { describe, expect, it } from 'vitest';
import { calculateBusFactorByDirectory } from '../../../src/analyzers/git/bus-factor.js';
import type { GitCommit } from '../../../src/analyzers/git/types.js';

function makeCommit(hash: string, authorName: string, email: string, files: string[]): GitCommit {
  return {
    hash,
    authorName,
    authorEmail: email,
    date: '2026-01-01T00:00:00Z',
    subject: `commit ${hash}`,
    files: files.map((path) => ({ path, insertions: 1, deletions: 0 })),
  };
}

describe('calculateBusFactorByDirectory', () => {
  it('computes bus factor of 1 when a single author owns >= 50% of commits', () => {
    const commits: GitCommit[] = [
      makeCommit('1', 'Alice', 'alice@example.com', ['src/core/a.ts']),
      makeCommit('2', 'Alice', 'alice@example.com', ['src/core/b.ts']),
      makeCommit('3', 'Bob', 'bob@example.com', ['src/core/a.ts']),
    ];

    const result = calculateBusFactorByDirectory(commits);
    expect(result).toEqual([
      {
        directory: 'src/core',
        busFactor: 1,
        totalCommits: 3,
        topAuthor: 'Alice',
        topAuthorShare: 0.67,
      },
    ]);
  });

  it('computes higher bus factor when commits are evenly distributed', () => {
    const commits: GitCommit[] = [
      makeCommit('1', 'Alice', 'alice@example.com', ['src/api/a.ts']),
      makeCommit('2', 'Bob', 'bob@example.com', ['src/api/b.ts']),
      makeCommit('3', 'Carol', 'carol@example.com', ['src/api/c.ts']),
      makeCommit('4', 'Dave', 'dave@example.com', ['src/api/d.ts']),
    ];

    const result = calculateBusFactorByDirectory(commits);
    expect(result[0]?.busFactor).toBe(2);
    expect(result[0]?.topAuthorShare).toBe(0.25);
  });
});
