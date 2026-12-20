import type { DeclaredDependency, ParsedManifest } from './types.js';

/**
 * Result of comparing declared npm dependencies against imported packages.
 */
export interface DependencyUsageResult {
  unused: DeclaredDependency[];
  missing: string[];
}

/**
 * Detect unused production dependencies and missing (undeclared) imported packages.
 */
export function analyzeDependencyUsage(
  manifest: ParsedManifest,
  importedPackages: ReadonlySet<string>,
): DependencyUsageResult {
  if (manifest.ecosystem !== 'npm') {
    return { unused: [], missing: [] };
  }

  const allDeclaredNames = new Set(manifest.dependencies.map((d) => d.name));

  const unused = manifest.dependencies.filter(
    (dep) =>
      dep.scope === 'prod' && !dep.name.startsWith('@types/') && !importedPackages.has(dep.name),
  );

  const missing: string[] = [];
  for (const pkg of importedPackages) {
    if (!allDeclaredNames.has(pkg)) {
      missing.push(pkg);
    }
  }
  missing.sort();

  return { unused, missing };
}
