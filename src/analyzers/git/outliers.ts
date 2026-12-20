import type { CommitOutlier, GitCommit } from './types.js';

/**
 * Identify commits that touch more than `maxCommitFiles` files.
 */
export function detectCommitOutliers(
  commits: readonly GitCommit[],
  maxCommitFiles: number,
): CommitOutlier[] {
  const outliers: CommitOutlier[] = [];

  for (const commit of commits) {
    if (commit.files.length > maxCommitFiles) {
      outliers.push({
        hash: commit.hash,
        subject: commit.subject,
        authorName: commit.authorName,
        date: commit.date,
        fileCount: commit.files.length,
      });
    }
  }

  return outliers.sort((a, b) => b.fileCount - a.fileCount || a.hash.localeCompare(b.hash));
}
