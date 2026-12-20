import path from 'node:path';
import type { DirectoryBusFactor, GitCommit } from './types.js';

interface DirStats {
  totalCommits: number;
  authorCommits: Map<string, { name: string; count: number }>;
}

/**
 * Calculate the bus factor (minimum authors accounting for >= 50% of commits) per directory.
 */
export function calculateBusFactorByDirectory(commits: readonly GitCommit[]): DirectoryBusFactor[] {
  const dirs = new Map<string, DirStats>();

  for (const commit of commits) {
    const touchedDirs = new Set<string>();
    for (const file of commit.files) {
      const dir = path.posix.dirname(file.path);
      touchedDirs.add(dir);
    }

    const authorKey = commit.authorEmail.toLowerCase();
    for (const dir of touchedDirs) {
      let stats = dirs.get(dir);
      if (!stats) {
        stats = { totalCommits: 0, authorCommits: new Map() };
        dirs.set(dir, stats);
      }
      stats.totalCommits += 1;
      const existing = stats.authorCommits.get(authorKey);
      if (!existing) {
        stats.authorCommits.set(authorKey, { name: commit.authorName, count: 1 });
      } else {
        existing.count += 1;
      }
    }
  }

  const results: DirectoryBusFactor[] = [];
  for (const [directory, stats] of dirs.entries()) {
    const sortedAuthors = [...stats.authorCommits.values()].sort((a, b) => b.count - a.count);
    const threshold = stats.totalCommits * 0.5;
    let cumulative = 0;
    let busFactor = 0;

    for (const author of sortedAuthors) {
      cumulative += author.count;
      busFactor += 1;
      if (cumulative >= threshold) {
        break;
      }
    }

    const top = sortedAuthors[0];
    results.push({
      directory,
      busFactor,
      totalCommits: stats.totalCommits,
      topAuthor: top?.name ?? 'unknown',
      topAuthorShare: top ? Number((top.count / stats.totalCommits).toFixed(2)) : 0,
    });
  }

  return results.sort(
    (a, b) =>
      a.busFactor - b.busFactor ||
      b.totalCommits - a.totalCommits ||
      a.directory.localeCompare(b.directory),
  );
}
