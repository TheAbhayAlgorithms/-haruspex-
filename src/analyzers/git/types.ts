/**
 * Per-file diff statistics within a single git commit.
 */
export interface GitFileChange {
  /** Repository-relative POSIX file path. */
  path: string;
  /** Number of added lines in this commit. */
  insertions: number;
  /** Number of deleted lines in this commit. */
  deletions: number;
}

/**
 * Parsed git commit record with author, timestamp, and file changes.
 */
export interface GitCommit {
  /** Full commit SHA hash. */
  hash: string;
  /** Author display name. */
  authorName: string;
  /** Author email address. */
  authorEmail: string;
  /** Commit timestamp in ISO-8601 format. */
  date: string;
  /** Commit subject line. */
  subject: string;
  /** Files modified in this commit. */
  files: GitFileChange[];
}

/**
 * Options for filtering git history queries.
 */
export interface GitHistoryOptions {
  /** Start date/revision (passed to `git log --since`). */
  since?: string;
  /** End date/revision (passed to `git log --until`). */
  until?: string;
}

/**
 * Aggregated churn metrics for a single file.
 */
export interface FileChurn {
  path: string;
  commits: number;
  insertions: number;
  deletions: number;
  totalChurn: number;
  lastModified: string;
}

/**
 * Ranked hotspot combining file churn and structural complexity.
 */
export interface HotspotEntry {
  path: string;
  commits: number;
  totalChurn: number;
  complexity: number;
  score: number;
}

/**
 * Information about a file that has not been modified within the staleness window.
 */
export interface StaleFileInfo {
  path: string;
  lastModified: string;
  ageDays: number;
}

/**
 * Aggregated contribution statistics for a single author.
 */
export interface AuthorStats {
  name: string;
  email: string;
  commits: number;
  insertions: number;
  deletions: number;
  filesTouched: number;
}

/**
 * Bus-factor assessment for a repository directory.
 */
export interface DirectoryBusFactor {
  directory: string;
  busFactor: number;
  totalCommits: number;
  topAuthor: string;
  topAuthorShare: number;
}

/**
 * Pair of files that frequently change together in the same commits.
 */
export interface CoChangePair {
  fileA: string;
  fileB: string;
  sharedCommits: number;
  confidence: number;
}

/**
 * Commit modifying an unusually large number of files.
 */
export interface CommitOutlier {
  hash: string;
  subject: string;
  authorName: string;
  date: string;
  fileCount: number;
}

/**
 * Metadata for a git branch.
 */
export interface BranchInfo {
  name: string;
  current: boolean;
  lastCommitDate: string;
  ageDays: number;
}
