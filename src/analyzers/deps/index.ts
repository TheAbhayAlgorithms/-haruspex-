import fs from 'node:fs/promises';
import type { AnalysisContext, Analyzer, FileEntry } from '../../core/plugin.js';
import type { Finding } from '../../core/types.js';
import { detectDuplicateVersions } from './duplicates.js';
import { buildDependencyFindings } from './findings.js';
import { collectImportedPackages } from './import-graph.js';
import { collectLicenses, evaluateLicensePolicy } from './licenses.js';
import { NpmRegistryClient } from './npm-registry.js';
import { OsvClient, type OsvPackageQuery } from './osv.js';
import { checkOutdatedPackages } from './outdated.js';
import { parseGoMod } from './parsers/go-mod.js';
import { parsePnpmLock, parseYarnLock } from './parsers/lockfiles.js';
import { parsePackageLock } from './parsers/npm-lock.js';
import { parsePackageJson } from './parsers/package-json.js';
import { parsePyprojectToml, parseRequirementsTxt } from './parsers/python.js';
import { buildDependencyTree } from './tree.js';
import type {
  DeclaredDependency,
  DependencyTreeNode,
  DuplicatePackageInfo,
  LicenseViolation,
  PackageUpdateInfo,
  ParsedManifest,
  ResolvedPackage,
  VulnerabilityInfo,
} from './types.js';
import { analyzeDependencyUsage } from './usage.js';

/**
 * Full dependency intelligence metrics computed for a repository.
 */
export interface DepsMetrics {
  manifests: ParsedManifest[];
  resolvedPackages: ResolvedPackage[];
  tree: DependencyTreeNode[];
  updates: PackageUpdateInfo[];
  vulnerabilities: VulnerabilityInfo[];
  duplicates: DuplicatePackageInfo[];
  licenseViolations: LicenseViolation[];
}

/**
 * Run all dependency intelligence checks against `ctx`.
 */
export async function analyzeDependencies(
  ctx: AnalysisContext,
  fetchFn?: typeof fetch,
): Promise<{ metrics: DepsMetrics; findings: Finding[] }> {
  const manifests = await parseAllManifests(ctx.files);
  const resolvedPackages = await parseAllLockfiles(ctx.files);
  const allDeclared = manifests.flatMap((m) => m.dependencies);

  const npmManifest = manifests.find((m) => m.ecosystem === 'npm');
  const tree = npmManifest ? buildDependencyTree(npmManifest, resolvedPackages) : [];

  const registry = new NpmRegistryClient({
    cache: ctx.cache,
    offline: ctx.offline,
    fetchFn,
  });
  const osv = new OsvClient({
    cache: ctx.cache,
    offline: ctx.offline,
    fetchFn,
  });

  const osvQueries = buildOsvQueries(allDeclared, resolvedPackages);
  const [updates, vulnerabilities] = await Promise.all([
    checkOutdatedPackages(allDeclared, resolvedPackages, registry, ctx.config.concurrency),
    osv.queryBatch(osvQueries),
  ]);

  const imported = npmManifest ? collectImportedPackages(ctx.files) : new Set<string>();
  const usage = npmManifest
    ? analyzeDependencyUsage(npmManifest, imported)
    : { unused: [], missing: [] };

  const duplicates = detectDuplicateVersions(resolvedPackages);
  const collectedLicenses = collectLicenses(resolvedPackages, updates);
  const licenseViolations = evaluateLicensePolicy(collectedLicenses, ctx.config.deps);

  const findings = buildDependencyFindings({
    vulnerabilities,
    updates,
    unused: usage.unused,
    missing: usage.missing,
    duplicates,
    licenseViolations,
  });

  return {
    metrics: {
      manifests,
      resolvedPackages,
      tree,
      updates,
      vulnerabilities,
      duplicates,
      licenseViolations,
    },
    findings,
  };
}

/**
 * Built-in analyzer for dependency manifests, lockfiles, vulnerabilities, licenses, and usage.
 */
export class DepsAnalyzer implements Analyzer {
  readonly id = 'deps' as const;
  private readonly fetchFn?: typeof fetch;

  /**
   * Create a new {@link DepsAnalyzer}.
   */
  constructor(fetchFn?: typeof fetch) {
    this.fetchFn = fetchFn;
  }

  /**
   * Execute dependency intelligence analysis on `ctx`.
   */
  async run(ctx: AnalysisContext): Promise<Finding[]> {
    const { findings } = await analyzeDependencies(ctx, this.fetchFn);
    return findings;
  }
}

/**
 * Factory helper to create a {@link DepsAnalyzer} instance.
 */
export function createDepsAnalyzer(fetchFn?: typeof fetch): DepsAnalyzer {
  return new DepsAnalyzer(fetchFn);
}

async function parseAllManifests(files: readonly FileEntry[]): Promise<ParsedManifest[]> {
  const manifests: ParsedManifest[] = [];
  for (const file of files) {
    const base = file.path.split('/').pop();
    if (base === 'package.json') {
      const parsed = parsePackageJson(await readText(file.absolutePath), file.path);
      if (parsed) manifests.push(parsed);
    } else if (base === 'requirements.txt') {
      manifests.push(parseRequirementsTxt(await readText(file.absolutePath), file.path));
    } else if (base === 'pyproject.toml') {
      manifests.push(parsePyprojectToml(await readText(file.absolutePath), file.path));
    } else if (base === 'go.mod') {
      manifests.push(parseGoMod(await readText(file.absolutePath), file.path));
    }
  }
  return manifests;
}

async function parseAllLockfiles(files: readonly FileEntry[]): Promise<ResolvedPackage[]> {
  const resolved: ResolvedPackage[] = [];
  for (const file of files) {
    const base = file.path.split('/').pop();
    if (base === 'package-lock.json') {
      resolved.push(...parsePackageLock(await readText(file.absolutePath)));
    } else if (base === 'yarn.lock') {
      resolved.push(...parseYarnLock(await readText(file.absolutePath)));
    } else if (base === 'pnpm-lock.yaml') {
      resolved.push(...parsePnpmLock(await readText(file.absolutePath)));
    }
  }
  return resolved;
}

function buildOsvQueries(
  declared: readonly DeclaredDependency[],
  resolved: readonly ResolvedPackage[],
): OsvPackageQuery[] {
  const seen = new Set<string>();
  const queries: OsvPackageQuery[] = [];

  for (const pkg of resolved) {
    const key = `${pkg.ecosystem}:${pkg.name}@${pkg.version}`;
    if (!seen.has(key)) {
      seen.add(key);
      queries.push({ name: pkg.name, version: pkg.version, ecosystem: pkg.ecosystem });
    }
  }

  for (const dep of declared) {
    const cleanVer = dep.versionRange.replace(/^[\^~>=<=\s]+/, '').trim();
    if (!cleanVer || cleanVer === '*') {
      continue;
    }
    const key = `${dep.ecosystem}:${dep.name}@${cleanVer}`;
    if (!seen.has(key)) {
      seen.add(key);
      queries.push({ name: dep.name, version: cleanVer, ecosystem: dep.ecosystem });
    }
  }

  return queries;
}

async function readText(filePath: string): Promise<string> {
  try {
    return await fs.readFile(filePath, 'utf8');
  } catch {
    return '';
  }
}

export * from './types.js';
