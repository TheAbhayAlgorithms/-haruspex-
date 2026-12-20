import type { AnalyzerId, Severity } from '../core/types.js';

/**
 * Documentation entry for a built-in Haruspex audit rule.
 */
export interface RuleDocumentation {
  id: string;
  analyzer: AnalyzerId;
  defaultSeverity: Severity;
  title: string;
  description: string;
  rationale: string;
  remediation: string;
}

/**
 * Built-in catalog of Haruspex rules for `haruspex explain <rule-id>`.
 */
export const RULE_CATALOG: readonly RuleDocumentation[] = [
  {
    id: 'git/hotspot',
    analyzer: 'git',
    defaultSeverity: 'high',
    title: 'High-Churn Hotspot File',
    description: 'Identifies files with high commit churn combined with high code complexity.',
    rationale: 'Frequently modified complex files are the primary source of regressions.',
    remediation: 'Split responsibilities into smaller modules and add targeted unit tests.',
  },
  {
    id: 'git/low-bus-factor',
    analyzer: 'git',
    defaultSeverity: 'medium',
    title: 'Low Directory Bus Factor',
    description: 'Flags directories where nearly all commits come from a single contributor.',
    rationale: 'Single-author ownership creates knowledge silos and delivery risk.',
    remediation: 'Encourage pair programming, code reviews, and shared ownership across the team.',
  },
  {
    id: 'git/stale-file',
    analyzer: 'git',
    defaultSeverity: 'low',
    title: 'Stale Unmaintained File',
    description: 'Detects files that have not been modified within the configured stale window.',
    rationale: 'Unmaintained files may contain dead features or outdated assumptions.',
    remediation: 'Review whether the file is still needed and archive or delete dead modules.',
  },
  {
    id: 'git/long-lived-branch',
    analyzer: 'git',
    defaultSeverity: 'info',
    title: 'Long-Lived Branch',
    description: 'Flags local branches that have remained unmerged past the configured age limit.',
    rationale: 'Long-lived branches accumulate merge conflicts and drift from main.',
    remediation: 'Merge, rebase, or delete stale feature branches.',
  },
  {
    id: 'deps/vulnerability',
    analyzer: 'deps',
    defaultSeverity: 'high',
    title: 'Known Package Vulnerability',
    description: 'Reports dependencies with known CVEs/GHSAs from OSV.dev.',
    rationale: 'Known vulnerabilities expose the application to security exploits.',
    remediation: 'Upgrade the affected package to a patched version or replace it.',
  },
  {
    id: 'deps/unused-dependency',
    analyzer: 'deps',
    defaultSeverity: 'low',
    title: 'Unused Dependency',
    description: 'Detects declared dependencies not imported anywhere in the source graph.',
    rationale: 'Unused dependencies bloat install size and expand supply-chain attack surface.',
    remediation: 'Remove the unused package from package.json and regenerate the lockfile.',
  },
  {
    id: 'deps/missing-dependency',
    analyzer: 'deps',
    defaultSeverity: 'high',
    title: 'Undeclared Imported Dependency',
    description:
      'Detects external packages imported in code without being declared in package.json.',
    rationale:
      'Relying on transitive/hoisted dependencies causes runtime failures in strict package managers.',
    remediation: 'Add the missing package explicitly to dependencies or devDependencies.',
  },
  {
    id: 'code/high-complexity',
    analyzer: 'code',
    defaultSeverity: 'high',
    title: 'High Cyclomatic or Cognitive Complexity',
    description:
      'Flags functions exceeding configured cyclomatic or cognitive complexity thresholds.',
    rationale: 'Deeply branched functions are hard to reason about, test, and modify safely.',
    remediation: 'Use early returns, extract focused helper functions, and simplify conditionals.',
  },
  {
    id: 'code/circular-dependency',
    analyzer: 'code',
    defaultSeverity: 'high',
    title: 'Circular Module Dependency',
    description: 'Detects strongly connected import cycles between TypeScript/JavaScript files.',
    rationale: 'Import cycles cause initialization ordering bugs and hinder modular refactoring.',
    remediation: 'Extract shared types/interfaces or invert dependencies to break the cycle.',
  },
  {
    id: 'code/dead-export',
    analyzer: 'code',
    defaultSeverity: 'low',
    title: 'Unused Module Export',
    description: 'Flags exported symbols that are never imported anywhere in the repository.',
    rationale: 'Dead exports obscure the public API surface and retain unused code.',
    remediation: 'Remove the export keyword or delete unused symbols.',
  },
  {
    id: 'secrets/aws-access-key',
    analyzer: 'secrets',
    defaultSeverity: 'critical',
    title: 'AWS Access Key ID',
    description: 'Detects AWS IAM access key IDs in working-tree files or git history.',
    rationale: 'Leaked AWS credentials can grant unauthorized access to cloud infrastructure.',
    remediation:
      'Revoke and rotate the IAM key immediately, and purge it from git history if committed.',
  },
  {
    id: 'secrets/github-token',
    analyzer: 'secrets',
    defaultSeverity: 'critical',
    title: 'GitHub Personal Access Token',
    description: 'Detects classic and fine-grained GitHub personal access tokens.',
    rationale: 'Exposed GitHub tokens allow unauthorized repository and workflow access.',
    remediation: 'Revoke the token in GitHub settings and use short-lived secrets or OIDC instead.',
  },
  {
    id: 'secrets/stripe-key',
    analyzer: 'secrets',
    defaultSeverity: 'critical',
    title: 'Stripe API Key',
    description: 'Detects Stripe secret and restricted API keys.',
    rationale: 'Exposed Stripe keys can compromise billing data and payment operations.',
    remediation: 'Roll the key in the Stripe dashboard and load it via environment variables.',
  },
  {
    id: 'secrets/slack-token',
    analyzer: 'secrets',
    defaultSeverity: 'high',
    title: 'Slack Token',
    description: 'Detects Slack bot, user, and app tokens.',
    rationale: 'Leaked Slack tokens allow unauthorized workspace messaging and data access.',
    remediation:
      'Revoke the token in Slack app settings and store credentials in a secret manager.',
  },
  {
    id: 'secrets/private-key',
    analyzer: 'secrets',
    defaultSeverity: 'critical',
    title: 'Private Key Header',
    description: 'Detects PEM-encoded private key blocks.',
    rationale: 'Committed private keys compromise TLS, SSH, or signing identities.',
    remediation: 'Revoke/reissue the key pair and remove it from the repository and git history.',
  },
  {
    id: 'secrets/jwt',
    analyzer: 'secrets',
    defaultSeverity: 'high',
    title: 'JSON Web Token',
    description: 'Detects signed JWTs hardcoded in source or configuration files.',
    rationale: 'Hardcoded JWTs may grant persistent authenticated access if still valid.',
    remediation:
      'Invalidate the token and replace hardcoded fixtures with clearly synthetic stubs or allowlist comments.',
  },
  {
    id: 'secrets/high-entropy',
    analyzer: 'secrets',
    defaultSeverity: 'medium',
    title: 'High-Entropy Secret Candidate',
    description: 'Detects high Shannon-entropy strings that resemble API keys or passwords.',
    rationale: 'Unrecognized vendor tokens often exhibit high randomness.',
    remediation:
      'Move real secrets to environment variables, or add `// haruspex-ignore` for safe constants.',
  },
];

/**
 * Looks up a rule by ID in {@link RULE_CATALOG}.
 */
export function findRuleDocumentation(ruleId: string): RuleDocumentation | undefined {
  return RULE_CATALOG.find((rule) => rule.id === ruleId);
}
