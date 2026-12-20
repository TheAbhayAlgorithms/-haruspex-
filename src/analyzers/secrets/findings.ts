import type { Finding } from '../../core/types.js';

import type { SecretMatch } from './types.js';

/**
 * Converts detected {@link SecretMatch} entries into ranked {@link Finding} records
 * using redacted evidence only.
 */
export function buildSecretFindings(matches: readonly SecretMatch[]): Finding[] {
  return matches.map((match): Finding => {
    if (match.location === 'git-history') {
      const shortHash = match.commitHash ? match.commitHash.slice(0, 7) : 'unknown';
      return {
        id: match.ruleId,
        analyzer: 'secrets',
        severity: match.severity,
        file: match.file,
        line: match.line,
        message: `Potential ${match.ruleName} found in git history (${shortHash}) for ${match.file}`,
        evidence: `Commit ${match.commitHash ?? 'unknown'}, redacted match: ${match.redactedValue}`,
        fix: 'Revoke/rotate the credential immediately and rewrite git history (e.g. git filter-repo) to purge the committed secret.',
        effort: 'medium',
      };
    }

    return {
      id: match.ruleId,
      analyzer: 'secrets',
      severity: match.severity,
      file: match.file,
      line: match.line,
      message: `Potential ${match.ruleName} exposed in ${match.file}`,
      evidence: `Redacted match: ${match.redactedValue}`,
      fix: 'Revoke/rotate the exposed credential, move it to environment variables or a secret manager, or add a haruspex-ignore comment if false positive.',
      effort: 'small',
    };
  });
}
