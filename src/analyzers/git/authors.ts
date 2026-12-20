import type { AuthorStats, GitCommit } from './types.js';

interface AuthorAccumulator {
  name: string;
  email: string;
  commits: number;
  insertions: number;
  deletions: number;
  files: Set<string>;
}

/**
 * Aggregate commit, line, and file-touch statistics per author.
 */
export function calculateAuthorStats(commits: readonly GitCommit[]): AuthorStats[] {
  const byEmail = new Map<string, AuthorAccumulator>();

  for (const commit of commits) {
    const key = commit.authorEmail.toLowerCase();
    let acc = byEmail.get(key);
    if (!acc) {
      acc = {
        name: commit.authorName,
        email: commit.authorEmail,
        commits: 0,
        insertions: 0,
        deletions: 0,
        files: new Set<string>(),
      };
      byEmail.set(key, acc);
    }

    acc.commits += 1;
    for (const file of commit.files) {
      acc.insertions += file.insertions;
      acc.deletions += file.deletions;
      acc.files.add(file.path);
    }
  }

  return [...byEmail.values()]
    .map((acc) => ({
      name: acc.name,
      email: acc.email,
      commits: acc.commits,
      insertions: acc.insertions,
      deletions: acc.deletions,
      filesTouched: acc.files.size,
    }))
    .sort((a, b) => b.commits - a.commits || a.email.localeCompare(b.email));
}
