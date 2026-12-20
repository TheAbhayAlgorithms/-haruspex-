import type { Severity } from '../../core/types.js';

/**
 * Pattern-based secret detection rule.
 */
export interface SecretRule {
  id: string;
  name: string;
  pattern: RegExp;
  severity: Severity;
  description: string;
}

/**
 * Where a secret match was discovered.
 */
export type SecretLocation = 'working-tree' | 'git-history';

/**
 * A detected secret candidate before conversion to a {@link Finding}.
 */
export interface SecretMatch {
  ruleId: string;
  ruleName: string;
  severity: Severity;
  file: string;
  line: number;
  redactedValue: string;
  location: SecretLocation;
  commitHash?: string;
}
