import type { SecretRule } from './types.js';

/**
 * Built-in pattern rules for common secret formats.
 */
export const SECRET_RULES: readonly SecretRule[] = [
  {
    id: 'secrets/aws-access-key',
    name: 'AWS Access Key ID',
    pattern: /\b(AKIA|ASIA)[0-9A-Z]{16}\b/g,
    severity: 'critical',
    description: 'Detects AWS IAM Access Key IDs starting with AKIA or ASIA.',
  },
  {
    id: 'secrets/github-token',
    name: 'GitHub Personal Access Token',
    pattern: /\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{22,}\b/g,
    severity: 'critical',
    description: 'Detects GitHub classic and fine-grained personal access tokens.',
  },
  {
    id: 'secrets/stripe-key',
    name: 'Stripe API Key',
    pattern: /\b(?:sk|rk)_(?:live|test)_[0-9a-zA-Z]{16,}\b/g,
    severity: 'critical',
    description: 'Detects Stripe secret and restricted API keys.',
  },
  {
    id: 'secrets/slack-token',
    name: 'Slack Token',
    pattern: /\bxox(?:b|p|a|r|s)-[0-9A-Za-z-]{10,}\b/g,
    severity: 'high',
    description: 'Detects Slack bot, user, app, and configuration tokens.',
  },
  {
    id: 'secrets/private-key',
    name: 'Private Key Header',
    pattern: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/g,
    severity: 'critical',
    description: 'Detects PEM-encoded private key headers.',
  },
  {
    id: 'secrets/jwt',
    name: 'JSON Web Token',
    pattern: /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
    severity: 'high',
    description: 'Detects signed JSON Web Tokens (JWTs).',
  },
];

/**
 * Matches a single line of text against all built-in {@link SECRET_RULES}.
 */
export function matchSecretRules(line: string): Array<{ rule: SecretRule; value: string }> {
  const matches: Array<{ rule: SecretRule; value: string }> = [];

  for (const rule of SECRET_RULES) {
    const flags = rule.pattern.flags.includes('g') ? rule.pattern.flags : `${rule.pattern.flags}g`;
    const regex = new RegExp(rule.pattern.source, flags);
    for (const match of line.matchAll(regex)) {
      if (match[0]) {
        matches.push({ rule, value: match[0] });
      }
    }
  }

  return matches;
}
