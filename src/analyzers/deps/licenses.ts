import type { LicenseViolation, PackageUpdateInfo, ResolvedPackage } from './types.js';

/**
 * Policy configuration for dependency license validation.
 */
export interface LicensePolicy {
  allowedLicenses: readonly string[];
  deniedLicenses: readonly string[];
}

/**
 * Collected license entry for a resolved package.
 */
export interface CollectedLicense {
  name: string;
  version: string;
  license: string;
}

/**
 * Collect known licenses from lockfile packages and npm registry metadata.
 */
export function collectLicenses(
  resolved: readonly ResolvedPackage[],
  updates: readonly PackageUpdateInfo[] = [],
): CollectedLicense[] {
  const registryLicenses = new Map<string, string>();
  for (const upd of updates) {
    if (upd.license) {
      registryLicenses.set(upd.name, upd.license);
    }
  }

  const seen = new Set<string>();
  const collected: CollectedLicense[] = [];

  for (const pkg of resolved) {
    const license = pkg.license ?? registryLicenses.get(pkg.name);
    if (!license) {
      continue;
    }
    const key = `${pkg.name}@${pkg.version}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    collected.push({ name: pkg.name, version: pkg.version, license });
  }

  return collected;
}

/**
 * Evaluate collected package licenses against allow/deny lists.
 */
export function evaluateLicensePolicy(
  licenses: readonly CollectedLicense[],
  policy: LicensePolicy,
): LicenseViolation[] {
  const denied = new Set(policy.deniedLicenses.map((l) => l.toUpperCase()));
  const allowed = new Set(policy.allowedLicenses.map((l) => l.toUpperCase()));
  const violations: LicenseViolation[] = [];

  for (const entry of licenses) {
    const upper = entry.license.toUpperCase();
    if (denied.has(upper)) {
      violations.push({ ...entry, reason: 'denied' });
      continue;
    }
    if (allowed.size > 0 && !allowed.has(upper)) {
      violations.push({ ...entry, reason: 'not-allowed' });
    }
  }

  return violations;
}
