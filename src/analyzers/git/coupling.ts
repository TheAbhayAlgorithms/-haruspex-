import type { CoChangePair, GitCommit } from './types.js';

/**
 * Options for {@link detectCoChangeCoupling}.
 */
export interface CouplingOptions {
  /** Minimum shared commits required to report a pair. Defaults to `3`. */
  minSharedCommits?: number;
  /** Minimum Jaccard coupling confidence (`0..1`). Defaults to `0.6`. */
  minConfidence?: number;
  /** Skip commits touching more than this many files to avoid bulk noise. Defaults to `30`. */
  maxFilesPerCommit?: number;
}

/**
 * Detect pairs of files that frequently change together across commits.
 */
export function detectCoChangeCoupling(
  commits: readonly GitCommit[],
  options: CouplingOptions = {},
): CoChangePair[] {
  const minShared = options.minSharedCommits ?? 3;
  const minConfidence = options.minConfidence ?? 0.6;
  const maxFiles = options.maxFilesPerCommit ?? 30;

  const fileCounts = new Map<string, number>();
  const pairCounts = new Map<string, { fileA: string; fileB: string; count: number }>();

  for (const commit of commits) {
    const uniqueFiles = [...new Set(commit.files.map((f) => f.path))].sort();
    if (uniqueFiles.length < 2 || uniqueFiles.length > maxFiles) {
      continue;
    }

    for (const file of uniqueFiles) {
      fileCounts.set(file, (fileCounts.get(file) ?? 0) + 1);
    }

    for (let i = 0; i < uniqueFiles.length; i++) {
      const fileA = uniqueFiles[i];
      if (!fileA) continue;
      for (let j = i + 1; j < uniqueFiles.length; j++) {
        const fileB = uniqueFiles[j];
        if (!fileB) continue;
        const key = `${fileA}\0${fileB}`;
        const existing = pairCounts.get(key);
        if (!existing) {
          pairCounts.set(key, { fileA, fileB, count: 1 });
        } else {
          existing.count += 1;
        }
      }
    }
  }

  const pairs: CoChangePair[] = [];
  for (const entry of pairCounts.values()) {
    if (entry.count < minShared) {
      continue;
    }
    const countA = fileCounts.get(entry.fileA) ?? 0;
    const countB = fileCounts.get(entry.fileB) ?? 0;
    const union = countA + countB - entry.count;
    if (union <= 0) {
      continue;
    }
    const confidence = Number((entry.count / union).toFixed(2));
    if (confidence >= minConfidence) {
      pairs.push({
        fileA: entry.fileA,
        fileB: entry.fileB,
        sharedCommits: entry.count,
        confidence,
      });
    }
  }

  return pairs.sort(
    (a, b) =>
      b.confidence - a.confidence ||
      b.sharedCommits - a.sharedCommits ||
      a.fileA.localeCompare(b.fileA),
  );
}
