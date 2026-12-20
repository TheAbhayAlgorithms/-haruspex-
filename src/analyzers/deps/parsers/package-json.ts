import type { DeclaredDependency, DependencyScope, ParsedManifest } from '../types.js';

const SECTION_SCOPES: ReadonlyArray<{ field: string; scope: DependencyScope }> = [
  { field: 'dependencies', scope: 'prod' },
  { field: 'devDependencies', scope: 'dev' },
  { field: 'peerDependencies', scope: 'peer' },
  { field: 'optionalDependencies', scope: 'optional' },
];

/**
 * Parse a `package.json` manifest string into declared npm dependencies.
 */
export function parsePackageJson(
  content: string,
  manifestPath = 'package.json',
): ParsedManifest | undefined {
  let raw: unknown;
  try {
    raw = JSON.parse(content);
  } catch {
    return undefined;
  }

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return undefined;
  }

  const record = raw as Record<string, unknown>;
  const dependencies: DeclaredDependency[] = [];

  for (const { field, scope } of SECTION_SCOPES) {
    const section = record[field];
    if (typeof section !== 'object' || section === null || Array.isArray(section)) {
      continue;
    }
    for (const [name, version] of Object.entries(section as Record<string, unknown>)) {
      if (typeof version === 'string' && name.length > 0) {
        dependencies.push({
          name,
          versionRange: version,
          scope,
          ecosystem: 'npm',
          manifestPath,
        });
      }
    }
  }

  return {
    ecosystem: 'npm',
    manifestPath,
    name: typeof record.name === 'string' ? record.name : undefined,
    dependencies,
  };
}
