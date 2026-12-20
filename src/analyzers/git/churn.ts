import type { FileChurn, GitCommit } from './types.js';

/**
 * Aggregate per-file commit counts, insertions, deletions, and last-modified timestamps.
 */
export function calculateFileChurn(commits: readonly GitCommit[]): FileChurn[] {
  const byFile = new Map<string, FileChurn>();

  for (const commit of commits) {
    for (const file of commit.files) {
      const existing = byFile.get(file.path);
      if (!existing) {
        byFile.set(file.path, {
          path: file.path,
          commits: 1,
          insertions: file.insertions,
          deletions: file.deletions,
          totalChurn: file.insertions + file.deletions,
          lastModified: commit.date,
        });
      } else {
        existing.commits += 1;
        existing.insertions += file.insertions;
        existing.deletions += file.deletions;
        existing.totalChurn += file.insertions + file.deletions;
        if (Date.parse(commit.date) > Date.parse(existing.lastModified)) {
          existing.lastModified = commit.date;
        }
      }
    }
  }

  return [...byFile.values()].sort(
    (a, b) => b.totalChurn - a.totalChurn || b.commits - a.commits || a.path.localeCompare(b.path),
  );
}
