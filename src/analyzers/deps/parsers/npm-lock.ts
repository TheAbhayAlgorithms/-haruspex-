import type { ResolvedPackage } from '../types.js';

interface NpmLockPackageEntry {
  version?: unknown;
  dependencies?: unknown;
  license?: unknown;
  dev?: unknown;
}

interface NpmLockV1Entry {
  version?: unknown;
  requires?: unknown;
  dependencies?: unknown;
  dev?: unknown;
}

/**
 * Parse an npm `package-lock.json` (v1, v2, or v3) into resolved packages.
 */
export function parsePackageLock(content: string): ResolvedPackage[] {
  let raw: unknown;
  try {
    raw = JSON.parse(content);
  } catch {
    return [];
  }

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return [];
  }

  const record = raw as Record<string, unknown>;
  if (typeof record.packages === 'object' && record.packages !== null) {
    return parsePackagesMap(record.packages as Record<string, unknown>);
  }

  if (typeof record.dependencies === 'object' && record.dependencies !== null) {
    return parseV1Dependencies(record.dependencies as Record<string, unknown>);
  }

  return [];
}

function parsePackagesMap(packages: Record<string, unknown>): ResolvedPackage[] {
  const result: ResolvedPackage[] = [];

  for (const [pkgPath, entryRaw] of Object.entries(packages)) {
    if (!pkgPath || typeof entryRaw !== 'object' || entryRaw === null) {
      continue;
    }
    const entry = entryRaw as NpmLockPackageEntry;
    if (typeof entry.version !== 'string') {
      continue;
    }
    const name = extractNameFromNodeModulesPath(pkgPath);
    if (!name) {
      continue;
    }

    result.push({
      name,
      version: entry.version,
      ecosystem: 'npm',
      dependencies: extractStringRecord(entry.dependencies),
      license: typeof entry.license === 'string' ? entry.license : undefined,
      dev: entry.dev === true,
    });
  }

  return result;
}

function parseV1Dependencies(deps: Record<string, unknown>): ResolvedPackage[] {
  const result: ResolvedPackage[] = [];

  for (const [name, entryRaw] of Object.entries(deps)) {
    if (typeof entryRaw !== 'object' || entryRaw === null) {
      continue;
    }
    const entry = entryRaw as NpmLockV1Entry;
    if (typeof entry.version === 'string') {
      result.push({
        name,
        version: entry.version,
        ecosystem: 'npm',
        dependencies: extractStringRecord(entry.requires),
        dev: entry.dev === true,
      });
    }
    if (typeof entry.dependencies === 'object' && entry.dependencies !== null) {
      result.push(...parseV1Dependencies(entry.dependencies as Record<string, unknown>));
    }
  }

  return result;
}

function extractNameFromNodeModulesPath(pkgPath: string): string | undefined {
  const idx = pkgPath.lastIndexOf('node_modules/');
  if (idx === -1) {
    return undefined;
  }
  const name = pkgPath.slice(idx + 'node_modules/'.length);
  return name.length > 0 ? name : undefined;
}

function extractStringRecord(value: unknown): Record<string, string> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return {};
  }
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === 'string') {
      out[k] = v;
    }
  }
  return out;
}
