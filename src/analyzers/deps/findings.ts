import type { Finding, Severity } from '../../core/types.js';
import type {
  DeclaredDependency,
  DuplicatePackageInfo,
  LicenseViolation,
  PackageUpdateInfo,
  VulnerabilityInfo,
} from './types.js';

/**
 * Convert all dependency intelligence results into ranked {@link Finding}s.
 */
export function buildDependencyFindings(params: {
  vulnerabilities: readonly VulnerabilityInfo[];
  updates: readonly PackageUpdateInfo[];
  unused: readonly DeclaredDependency[];
  missing: readonly string[];
  duplicates: readonly DuplicatePackageInfo[];
  licenseViolations: readonly LicenseViolation[];
}): Finding[] {
  const findings: Finding[] = [];

  for (const vuln of params.vulnerabilities) {
    const fixText = vuln.fixedVersion
      ? `Upgrade ${vuln.packageName} to >= ${vuln.fixedVersion}`
      : `Review advisory ${vuln.id} and upgrade or replace ${vuln.packageName}`;
    findings.push({
      id: 'deps/vulnerability',
      analyzer: 'deps',
      severity: vuln.severity,
      message: `${vuln.id} in ${vuln.packageName}@${vuln.packageVersion}: ${vuln.summary}`,
      evidence: `Ecosystem: ${vuln.ecosystem}${vuln.aliases.length > 0 ? ` (${vuln.aliases.join(', ')})` : ''}`,
      fix: fixText,
      effort: vuln.fixedVersion ? 'small' : 'medium',
    });
  }

  for (const upd of params.updates) {
    if (upd.deprecated) {
      findings.push({
        id: 'deps/deprecated',
        analyzer: 'deps',
        severity: 'high',
        file: 'package.json',
        message: `Package "${upd.name}" is deprecated`,
        evidence: upd.deprecated,
        fix: `Replace "${upd.name}" with a maintained alternative`,
        effort: 'medium',
      });
    }

    if (upd.updateKind) {
      const severity: Severity =
        upd.updateKind === 'major' ? 'medium' : upd.updateKind === 'minor' ? 'low' : 'info';
      findings.push({
        id: 'deps/outdated',
        analyzer: 'deps',
        severity,
        file: 'package.json',
        message: `Outdated ${upd.updateKind} version for "${upd.name}" (${upd.currentVersion} -> ${upd.latestVersion})`,
        evidence: `Installed ${upd.currentVersion}, latest is ${upd.latestVersion}`,
        fix: `Update "${upd.name}" to ${upd.latestVersion}`,
        effort: upd.updateKind === 'major' ? 'medium' : 'trivial',
      });
    }
  }

  for (const dep of params.unused) {
    findings.push({
      id: 'deps/unused',
      analyzer: 'deps',
      severity: 'low',
      file: dep.manifestPath,
      message: `Declared dependency "${dep.name}" is not imported in source files`,
      evidence: `Listed under ${dep.scope} dependencies (${dep.versionRange})`,
      fix: `Remove "${dep.name}" if unused, or move it to devDependencies if only used by tooling`,
      effort: 'trivial',
    });
  }

  for (const pkg of params.missing) {
    findings.push({
      id: 'deps/missing',
      analyzer: 'deps',
      severity: 'high',
      file: 'package.json',
      message: `Imported package "${pkg}" is not declared in package.json`,
      evidence: `Imported in source code without a corresponding dependency entry`,
      fix: `Install and declare "${pkg}" in package.json`,
      effort: 'trivial',
    });
  }

  for (const dup of params.duplicates) {
    findings.push({
      id: 'deps/duplicate-version',
      analyzer: 'deps',
      severity: 'low',
      message: `Package "${dup.name}" is resolved to ${dup.versions.length} versions`,
      evidence: `Versions: ${dup.versions.join(', ')}`,
      fix: `Deduplicate "${dup.name}" versions or align dependency ranges`,
      effort: 'small',
    });
  }

  for (const viol of params.licenseViolations) {
    findings.push({
      id: 'deps/license-violation',
      analyzer: 'deps',
      severity: viol.reason === 'denied' ? 'high' : 'medium',
      message: `Package "${viol.name}@${viol.version}" uses disallowed license "${viol.license}"`,
      evidence: `Policy violation: ${viol.reason}`,
      fix: `Replace "${viol.name}" or update deps.allowedLicenses / deps.deniedLicenses`,
      effort: 'medium',
    });
  }

  return findings;
}
