import type { DuplicatePackageInfo, ResolvedPackage } from './types.js';

/**
 * Detect packages resolved to multiple distinct versions in a lockfile.
 */
export function detectDuplicateVersions(
  resolved: readonly ResolvedPackage[],
): DuplicatePackageInfo[] {
  const versionsByName = new Map<string, Set<string>>();

  for (const pkg of resolved) {
    let versions = versionsByName.get(pkg.name);
    if (!versions) {
      versions = new Set();
      versionsByName.set(pkg.name, versions);
    }
    versions.add(pkg.version);
  }

  const duplicates: DuplicatePackageInfo[] = [];
  for (const [name, versions] of versionsByName.entries()) {
    if (versions.size > 1) {
      duplicates.push({
        name,
        versions: [...versions].sort(),
      });
    }
  }

  return duplicates.sort(
    (a, b) => b.versions.length - a.versions.length || a.name.localeCompare(b.name),
  );
}
