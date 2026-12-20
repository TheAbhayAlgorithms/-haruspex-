import fg from 'fast-glob';
import path from 'node:path';
import { loadIgnoreMatcher } from './ignore.js';
import { detectLanguage } from './language.js';
import type { FileEntry } from './plugin.js';

/**
 * Options for {@link walkFiles}.
 */
export interface WalkFilesOptions {
  /** Additional ignore glob/gitignore patterns beyond `.gitignore` and `.haruspexignore`. */
  ignore?: readonly string[];
}

/**
 * Walk `rootDir` with `fast-glob`, honoring `.gitignore`, `.haruspexignore`, and extra ignore rules.
 */
export async function walkFiles(
  rootDir: string,
  options: WalkFilesOptions = {},
): Promise<FileEntry[]> {
  const matcher = await loadIgnoreMatcher(rootDir, options.ignore);

  const entries = await fg('**/*', {
    cwd: rootDir,
    dot: true,
    onlyFiles: true,
    followSymbolicLinks: false,
    stats: true,
    ignore: ['**/.git/**', '**/node_modules/**', '**/.haruspex/**'],
  });

  const files: FileEntry[] = [];
  for (const entry of entries) {
    const normalizedPath = entry.path.replace(/\\/g, '/');
    if (matcher.isIgnored(normalizedPath)) {
      continue;
    }

    files.push({
      path: normalizedPath,
      absolutePath: path.resolve(rootDir, normalizedPath),
      language: detectLanguage(normalizedPath),
      size: entry.stats?.size ?? 0,
    });
  }

  files.sort((a, b) => a.path.localeCompare(b.path));
  return files;
}
