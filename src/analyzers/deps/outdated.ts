import pLimit from 'p-limit';
import type { NpmRegistryClient } from './npm-registry.js';
import type {
  DeclaredDependency,
  PackageUpdateInfo,
  ResolvedPackage,
  UpdateKind,
} from './types.js';

interface SemverTuple {
  major: number;
  minor: number;
  patch: number;
}

/**
 * Classify whether `latest` is a `major`, `minor`, or `patch` update over `current`.
 * Returns `undefined` if `current` is already up to date or versions are not valid semver.
 */
export function classifySemverUpdate(current: string, latest: string): UpdateKind | undefined {
  const cur = parseSemver(current);
  const lat = parseSemver(latest);
  if (!cur || !lat) {
    return undefined;
  }

  if (lat.major > cur.major) {
    return 'major';
  }
  if (lat.major < cur.major) {
    return undefined;
  }
  if (lat.minor > cur.minor) {
    return 'minor';
  }
  if (lat.minor < cur.minor) {
    return undefined;
  }
  if (lat.patch > cur.patch) {
    return 'patch';
  }
  return undefined;
}

/**
 * Query npm registry metadata for declared npm dependencies to detect outdated or deprecated packages.
 */
export async function checkOutdatedPackages(
  declared: readonly DeclaredDependency[],
  resolved: readonly ResolvedPackage[],
  registry: NpmRegistryClient,
  concurrency = 4,
): Promise<PackageUpdateInfo[]> {
  const resolvedVersionMap = new Map<string, string>();
  for (const pkg of resolved) {
    if (pkg.ecosystem === 'npm' && !resolvedVersionMap.has(pkg.name)) {
      resolvedVersionMap.set(pkg.name, pkg.version);
    }
  }

  const npmDeps = declared.filter((d) => d.ecosystem === 'npm');
  const seen = new Set<string>();
  const uniqueDeps: DeclaredDependency[] = [];
  for (const dep of npmDeps) {
    if (!seen.has(dep.name)) {
      seen.add(dep.name);
      uniqueDeps.push(dep);
    }
  }

  const limit = pLimit(concurrency);
  const results = await Promise.all(
    uniqueDeps.map((dep) =>
      limit(async (): Promise<PackageUpdateInfo | undefined> => {
        const meta = await registry.getPackageMetadata(dep.name);
        if (!meta?.latestVersion) {
          return undefined;
        }
        const currentVersion =
          resolvedVersionMap.get(dep.name) ?? stripRangePrefix(dep.versionRange);
        const updateKind = classifySemverUpdate(currentVersion, meta.latestVersion);

        if (!updateKind && !meta.deprecated) {
          return undefined;
        }

        return {
          name: dep.name,
          currentVersion,
          latestVersion: meta.latestVersion,
          updateKind,
          deprecated: meta.deprecated,
          license: meta.license,
        };
      }),
    ),
  );

  return results.filter((item): item is PackageUpdateInfo => item !== undefined);
}

function parseSemver(raw: string): SemverTuple | undefined {
  const cleaned = stripRangePrefix(raw).split('-')[0] ?? '';
  const match = cleaned.match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!match?.[1] || !match[2] || !match[3]) {
    return undefined;
  }
  return {
    major: Number.parseInt(match[1], 10),
    minor: Number.parseInt(match[2], 10),
    patch: Number.parseInt(match[3], 10),
  };
}

function stripRangePrefix(range: string): string {
  return range.replace(/^[\^~>=<=\s]+/, '').trim();
}
