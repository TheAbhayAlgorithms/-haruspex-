import { describe, expect, it } from 'vitest';
import { detectCoChangeCoupling } from '../../../src/analyzers/git/coupling.js';
import type { GitCommit } from '../../../src/analyzers/git/types.js';

function makeCommit(hash: string, paths: string[]): GitCommit {
  return {
    hash,
    authorName: 'Alice',
    authorEmail: 'alice@example.com',
    date: '2026-01-01T00:00:00Z',
    subject: `commit ${hash}`,
    files: paths.map((path) => ({ path, insertions: 1, deletions: 1 })),
  };
}

describe('detectCoChangeCoupling', () => {
  it('identifies file pairs that consistently change together', () => {
    const commits: GitCommit[] = [
      makeCommit('1', ['src/a.ts', 'src/b.ts']),
      makeCommit('2', ['src/a.ts', 'src/b.ts']),
      makeCommit('3', ['src/a.ts', 'src/b.ts', 'src/c.ts']),
      makeCommit('4', ['src/c.ts', 'src/d.ts']),
    ];

    const pairs = detectCoChangeCoupling(commits);
    expect(pairs).toEqual([
      {
        fileA: 'src/a.ts',
        fileB: 'src/b.ts',
        sharedCommits: 3,
        confidence: 1,
      },
    ]);
  });

  it('ignores bulk commits exceeding maxFilesPerCommit', () => {
    const manyFiles = Array.from({ length: 40 }, (_, idx) => `src/f${idx}.ts`);
    const commits: GitCommit[] = [
      makeCommit('1', manyFiles),
      makeCommit('2', manyFiles),
      makeCommit('3', manyFiles),
    ];

    expect(detectCoChangeCoupling(commits)).toEqual([]);
  });
});
