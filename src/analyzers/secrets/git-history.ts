import { simpleGit } from 'simple-git';

import { scanTextForSecrets } from './scanner.js';
import type { SecretMatch } from './types.js';

const COMMIT_PREFIX = 'COMMIT:';
const FILE_PREFIX = '+++ b/';
const HUNK_PATTERN = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/;
const DEFAULT_MAX_COMMITS = 200;

/**
 * Options for scanning git commit history for leaked secrets.
 */
export interface GitHistoryScanOptions {
  maxCommits?: number;
  since?: string;
  until?: string;
}

/**
 * Parses `git log -p` output and returns secret matches found in added lines.
 */
export function parseGitPatchForSecrets(patchOutput: string): SecretMatch[] {
  const matches: SecretMatch[] = [];
  const seen = new Set<string>();

  let currentCommit: string | undefined;
  let currentFile: string | undefined;
  let currentLine = 0;

  for (const rawLine of patchOutput.split(/\r?\n/)) {
    if (rawLine.startsWith(COMMIT_PREFIX)) {
      currentCommit = rawLine.slice(COMMIT_PREFIX.length).trim();
      currentFile = undefined;
      currentLine = 0;
      continue;
    }

    if (rawLine.startsWith('+++ ')) {
      currentFile = rawLine.startsWith(FILE_PREFIX)
        ? rawLine.slice(FILE_PREFIX.length).trim()
        : undefined;
      continue;
    }

    const hunkMatch = HUNK_PATTERN.exec(rawLine);
    if (hunkMatch?.[1]) {
      currentLine = Number.parseInt(hunkMatch[1], 10);
      continue;
    }

    if (!currentCommit || !currentFile || !rawLine.startsWith('+')) {
      continue;
    }

    const addedContent = rawLine.slice(1);
    const lineMatches = scanTextForSecrets(currentFile, addedContent, {
      location: 'git-history',
      commitHash: currentCommit,
    });

    for (const match of lineMatches) {
      const adjusted: SecretMatch = {
        ...match,
        line: currentLine > 0 ? currentLine : 1,
      };
      const key = `${currentCommit}|${adjusted.ruleId}|${adjusted.file}|${adjusted.line}|${adjusted.redactedValue}`;
      if (!seen.has(key)) {
        seen.add(key);
        matches.push(adjusted);
      }
    }

    if (currentLine > 0) {
      currentLine += 1;
    }
  }

  return matches;
}

/**
 * Scans git commit patches to detect secrets that were committed in the past,
 * including secrets later deleted from the working tree.
 */
export async function scanGitHistoryForSecrets(
  rootDir: string,
  options: GitHistoryScanOptions = {},
): Promise<SecretMatch[]> {
  const git = simpleGit(rootDir);

  let isRepo = false;
  try {
    isRepo = await git.checkIsRepo();
  } catch {
    return [];
  }

  if (!isRepo) {
    return [];
  }

  const maxCommits = options.maxCommits ?? DEFAULT_MAX_COMMITS;
  const args = [
    'log',
    '-p',
    '--no-color',
    '--unified=0',
    `--max-count=${maxCommits}`,
    `--format=${COMMIT_PREFIX}%H`,
  ];

  if (options.since) {
    args.push(`--since=${options.since}`);
  }
  if (options.until) {
    args.push(`--until=${options.until}`);
  }

  try {
    const patchOutput = await git.raw(args);
    return parseGitPatchForSecrets(patchOutput);
  } catch {
    return [];
  }
}
