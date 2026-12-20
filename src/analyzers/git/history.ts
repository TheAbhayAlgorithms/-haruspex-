import { COMMIT_DELIMITER, FIELD_DELIMITER, type GitClient } from './client.js';
import type { GitCommit, GitFileChange, GitHistoryOptions } from './types.js';

/**
 * Fetch and parse git commit history from `client` within an optional date window.
 */
export async function parseGitHistory(
  client: GitClient,
  options: GitHistoryOptions = {},
): Promise<GitCommit[]> {
  const raw = await client.getRawLog(options);
  return parseRawLog(raw);
}

/**
 * Parse raw `git log --format=... --numstat` output into structured {@link GitCommit} records.
 */
export function parseRawLog(raw: string): GitCommit[] {
  if (!raw.trim()) {
    return [];
  }

  const commits: GitCommit[] = [];
  const blocks = raw.split(COMMIT_DELIMITER);

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) {
      continue;
    }

    const lines = trimmed.split('\n');
    const headerLine = lines[0];
    if (!headerLine) {
      continue;
    }

    const header = parseHeader(headerLine);
    if (!header) {
      continue;
    }

    const files: GitFileChange[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i]?.trim();
      if (!line) {
        continue;
      }
      const change = parseNumstatLine(line);
      if (change) {
        files.push(change);
      }
    }

    commits.push({
      ...header,
      files,
    });
  }

  return commits;
}

function parseHeader(line: string): Omit<GitCommit, 'files'> | undefined {
  const parts = line.split(FIELD_DELIMITER);
  // Leading delimiter produces an empty string at index 0
  const offset = parts[0] === '' ? 1 : 0;
  const hash = parts[offset]?.trim();
  const authorName = parts[offset + 1]?.trim();
  const authorEmail = parts[offset + 2]?.trim();
  const date = parts[offset + 3]?.trim();
  const subject = parts
    .slice(offset + 4)
    .join(FIELD_DELIMITER)
    .trim();

  if (!hash || !authorName || !authorEmail || !date) {
    return undefined;
  }

  return { hash, authorName, authorEmail, date, subject };
}

function parseNumstatLine(line: string): GitFileChange | undefined {
  const parts = line.split('\t');
  if (parts.length < 3) {
    return undefined;
  }

  const insRaw = parts[0] ?? '0';
  const delRaw = parts[1] ?? '0';
  const rawPath = parts.slice(2).join('\t').trim();
  if (!rawPath) {
    return undefined;
  }

  const insertions = insRaw === '-' ? 0 : Number.parseInt(insRaw, 10) || 0;
  const deletions = delRaw === '-' ? 0 : Number.parseInt(delRaw, 10) || 0;

  return {
    path: normalizeGitPath(rawPath),
    insertions,
    deletions,
  };
}

function normalizeGitPath(rawPath: string): string {
  const posix = rawPath.replace(/\\/g, '/');
  // Handle git rename notation: `dir/{old.ts => new.ts}` or `old.ts => new.ts`
  const braceRename = posix.match(/^(.*)\{[^}]* => ([^}]*)\}(.*)$/);
  if (braceRename) {
    return `${braceRename[1] ?? ''}${braceRename[2] ?? ''}${braceRename[3] ?? ''}`.replace(
      /\/+/g,
      '/',
    );
  }
  const simpleRename = posix.match(/^.* => (.*)$/);
  if (simpleRename?.[1]) {
    return simpleRename[1].trim();
  }
  return posix;
}
