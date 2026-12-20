import ignore, { type Ignore } from 'ignore';
import fs from 'node:fs/promises';
import path from 'node:path';

const DEFAULT_IGNORE_PATTERNS = ['.git/', '.haruspex/', 'node_modules/'];

/**
 * Predicate wrapper around `.gitignore`, `.haruspexignore`, and config ignore rules.
 */
export interface IgnoreMatcher {
  /** Returns `true` if the given repository-relative path should be ignored. */
  isIgnored(relativePath: string): boolean;
}

/**
 * Load `.gitignore`, `.haruspexignore`, and optional extra patterns from `rootDir`.
 */
export async function loadIgnoreMatcher(
  rootDir: string,
  extraPatterns: readonly string[] = [],
): Promise<IgnoreMatcher> {
  const ig: Ignore = ignore();
  ig.add(DEFAULT_IGNORE_PATTERNS);

  const [gitignoreContent, haruspexignoreContent] = await Promise.all([
    readOptionalFile(path.join(rootDir, '.gitignore')),
    readOptionalFile(path.join(rootDir, '.haruspexignore')),
  ]);

  if (gitignoreContent !== undefined) {
    ig.add(gitignoreContent);
  }
  if (haruspexignoreContent !== undefined) {
    ig.add(haruspexignoreContent);
  }
  if (extraPatterns.length > 0) {
    ig.add([...extraPatterns]);
  }

  return {
    isIgnored(relativePath: string): boolean {
      const normalized = normalizeRelativePath(relativePath);
      if (normalized.length === 0) {
        return false;
      }
      return ig.ignores(normalized);
    },
  };
}

function normalizeRelativePath(filePath: string): string {
  return filePath.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
}

async function readOptionalFile(filePath: string): Promise<string | undefined> {
  try {
    return await fs.readFile(filePath, 'utf8');
  } catch (error) {
    if (isEnoent(error)) {
      return undefined;
    }
    throw error;
  }
}

function isEnoent(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'ENOENT'
  );
}
