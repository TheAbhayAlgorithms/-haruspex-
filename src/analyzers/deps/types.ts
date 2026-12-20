import type { Severity } from '../../core/types.js';

/**
 * Supported dependency ecosystems.
 */
export type Ecosystem = 'npm' | 'PyPI' | 'Go';

/**
 * Dependency declaration scope within a manifest.
 */
export type DependencyScope = 'prod' | 'dev' | 'peer' | 'optional';

/**
 * A declared dependency in a manifest file (e.g. `package.json`, `requirements.txt`, `go.mod`).
 */
export interface DeclaredDependency {
  name: string;
  versionRange: string;
  scope: DependencyScope;
  ecosystem: Ecosystem;
  manifestPath: string;
}

/**
 * Parsed manifest summary.
 */
export interface ParsedManifest {
  ecosystem: Ecosystem;
  manifestPath: string;
  name?: string;
  dependencies: DeclaredDependency[];
}

/**
 * A resolved package entry extracted from a lockfile.
 */
export interface ResolvedPackage {
  name: string;
  version: string;
  ecosystem: Ecosystem;
  dependencies: Record<string, string>;
  license?: string;
  dev?: boolean;
}

/**
 * Node in the resolved dependency tree.
 */
export interface DependencyTreeNode {
  name: string;
  version: string;
  ecosystem: Ecosystem;
  direct: boolean;
  scope?: DependencyScope;
  children: DependencyTreeNode[];
}

/**
 * Semver update classification.
 */
export type UpdateKind = 'major' | 'minor' | 'patch';

/**
 * Outdated or deprecated package metadata from the npm registry.
 */
export interface PackageUpdateInfo {
  name: string;
  currentVersion: string;
  latestVersion: string;
  updateKind?: UpdateKind;
  deprecated?: string;
  license?: string;
}

/**
 * Vulnerability entry mapped from OSV.dev.
 */
export interface VulnerabilityInfo {
  id: string;
  packageName: string;
  packageVersion: string;
  ecosystem: Ecosystem;
  summary: string;
  severity: Severity;
  fixedVersion?: string;
  aliases: string[];
}

/**
 * Duplicate package version occurrence in a lockfile.
 */
export interface DuplicatePackageInfo {
  name: string;
  versions: string[];
}

/**
 * License compliance issue for a package.
 */
export interface LicenseViolation {
  name: string;
  version: string;
  license: string;
  reason: 'denied' | 'not-allowed';
}
