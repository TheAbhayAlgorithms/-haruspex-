import type { HaruspexConfig } from '../../core/config-schema.js';
import type { Finding } from '../../core/types.js';

/**
 * Return `false` if `ruleId` is explicitly disabled in `config.rules`.
 */
export function isCodeRuleEnabled(config: HaruspexConfig, ruleId: string): boolean {
  return config.rules[ruleId]?.enabled !== false;
}

/**
 * Filter disabled rules and apply configured severity overrides to code findings.
 */
export function applyCodeRuleOverrides(
  findings: readonly Finding[],
  config: HaruspexConfig,
): Finding[] {
  const result: Finding[] = [];
  for (const finding of findings) {
    const override = config.rules[finding.id];
    if (override?.enabled === false) {
      continue;
    }
    result.push(
      override?.severity !== undefined ? { ...finding, severity: override.severity } : finding,
    );
  }
  return result;
}
