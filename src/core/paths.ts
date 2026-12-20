import path from 'node:path';

/**
 * Converts Windows-style backslash separators into POSIX forward slashes.
 */
export function toPosixPath(filePath: string): string {
  return filePath.replace(/\\/g, '/');
}

/**
 * Computes a normalized repository-relative POSIX path from `rootDir` to `targetPath`,
 * handling both Windows and POSIX path formats safely.
 */
export function normalizeRepoPath(rootDir: string, targetPath: string): string {
  const posixRoot = toPosixPath(rootDir).replace(/\/+$/, '');
  const posixTarget = toPosixPath(targetPath);

  if (posixTarget.startsWith(`${posixRoot}/`)) {
    return posixTarget.slice(posixRoot.length + 1);
  }

  const relative = path.posix.relative(posixRoot, posixTarget);
  return toPosixPath(relative).replace(/^\.\//, '');
}
