import type { ResolvedPackage } from '../types.js';

/**
 * Parse a `yarn.lock` (v1 or Berry) into resolved npm packages.
 */
export function parseYarnLock(content: string): ResolvedPackage[] {
  const packages: ResolvedPackage[] = [];
  const lines = content.split('\n');

  let currentName: string | undefined;
  let currentVersion: string | undefined;
  let currentDeps: Record<string, string> = {};
  let inDeps = false;

  const flush = (): void => {
    if (currentName && currentVersion) {
      packages.push({
        name: currentName,
        version: currentVersion,
        ecosystem: 'npm',
        dependencies: currentDeps,
      });
    }
    currentName = undefined;
    currentVersion = undefined;
    currentDeps = {};
    inDeps = false;
  };

  for (const rawLine of lines) {
    if (!rawLine.trim() || rawLine.trimStart().startsWith('#')) {
      continue;
    }

    if (!rawLine.startsWith(' ') && !rawLine.startsWith('\t') && rawLine.trimEnd().endsWith(':')) {
      flush();
      const header = rawLine.trimEnd().slice(0, -1).replace(/^"|"$/g, '');
      const firstSpec = header.split(',')[0]?.trim().replace(/^"|"$/g, '') ?? '';
      currentName = extractPackageNameFromSpec(firstSpec);
      continue;
    }

    if (!currentName) {
      continue;
    }

    const trimmed = rawLine.trim();
    const indent = rawLine.length - rawLine.trimStart().length;

    if (indent <= 2) {
      inDeps = false;
      const versionMatch = trimmed.match(/^version(?::\s*|\s+)"?([^"\s]+)"?$/);
      if (versionMatch?.[1]) {
        currentVersion = versionMatch[1];
        continue;
      }
      if (trimmed === 'dependencies:') {
        inDeps = true;
      }
      continue;
    }

    if (inDeps) {
      const depMatch = trimmed.match(/^"?([^"\s:]+)"?(?::\s*|\s+)"?([^"]+)"?$/);
      if (depMatch?.[1] && depMatch[2]) {
        currentDeps[depMatch[1]] = depMatch[2];
      }
    }
  }

  flush();
  return deduplicateResolved(packages);
}

/**
 * Parse a `pnpm-lock.yaml` (v6/v9) into resolved npm packages.
 */
export function parsePnpmLock(content: string): ResolvedPackage[] {
  const packages: ResolvedPackage[] = [];
  const lines = content.split('\n');

  let inPackagesSection = false;
  let currentName: string | undefined;
  let currentVersion: string | undefined;
  let currentDeps: Record<string, string> = {};
  let currentDev = false;
  let inDeps = false;

  const flush = (): void => {
    if (currentName && currentVersion) {
      packages.push({
        name: currentName,
        version: currentVersion,
        ecosystem: 'npm',
        dependencies: currentDeps,
        dev: currentDev,
      });
    }
    currentName = undefined;
    currentVersion = undefined;
    currentDeps = {};
    currentDev = false;
    inDeps = false;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const indent = rawLine.length - rawLine.trimStart().length;

    if (indent === 0) {
      flush();
      inPackagesSection = trimmed === 'packages:';
      continue;
    }

    if (!inPackagesSection) {
      continue;
    }

    if (indent === 2 && trimmed.endsWith(':')) {
      flush();
      const key = trimmed.slice(0, -1).replace(/^['"]|['"]$/g, '');
      const parsed = parsePnpmPackageKey(key);
      if (parsed) {
        currentName = parsed.name;
        currentVersion = parsed.version;
      }
      continue;
    }

    if (!currentName) {
      continue;
    }

    if (indent === 4) {
      inDeps = trimmed === 'dependencies:';
      if (trimmed === 'dev: true') {
        currentDev = true;
      }
      continue;
    }

    if (inDeps && indent >= 6) {
      const colonIdx = trimmed.indexOf(':');
      if (colonIdx > 0) {
        const depName = trimmed
          .slice(0, colonIdx)
          .trim()
          .replace(/^['"]|['"]$/g, '');
        const depVer = trimmed
          .slice(colonIdx + 1)
          .trim()
          .replace(/^['"]|['"]$/g, '');
        if (depName && depVer) {
          currentDeps[depName] = depVer;
        }
      }
    }
  }

  flush();
  return packages;
}

function extractPackageNameFromSpec(spec: string): string | undefined {
  if (!spec) {
    return undefined;
  }
  const atIdx = spec.startsWith('@') ? spec.indexOf('@', 1) : spec.indexOf('@');
  const name = atIdx > 0 ? spec.slice(0, atIdx) : spec;
  return name.length > 0 ? name : undefined;
}

function parsePnpmPackageKey(key: string): { name: string; version: string } | undefined {
  const cleaned = key.replace(/^\//, '').split('(')[0] ?? '';
  // pnpm v9: `@scope/pkg@1.0.0` or `pkg@1.0.0`; pnpm v5/v6: `@scope/pkg/1.0.0` or `pkg/1.0.0`
  const atIdx = cleaned.startsWith('@') ? cleaned.indexOf('@', 1) : cleaned.indexOf('@');
  if (atIdx > 0) {
    const name = cleaned.slice(0, atIdx);
    const version = cleaned.slice(atIdx + 1);
    return name && version ? { name, version } : undefined;
  }
  const lastSlash = cleaned.lastIndexOf('/');
  if (lastSlash > 0) {
    const name = cleaned.slice(0, lastSlash);
    const version = cleaned.slice(lastSlash + 1);
    return name && version ? { name, version } : undefined;
  }
  return undefined;
}

function deduplicateResolved(packages: readonly ResolvedPackage[]): ResolvedPackage[] {
  const seen = new Map<string, ResolvedPackage>();
  for (const pkg of packages) {
    const key = `${pkg.name}@${pkg.version}`;
    if (!seen.has(key)) {
      seen.set(key, pkg);
    }
  }
  return [...seen.values()];
}
