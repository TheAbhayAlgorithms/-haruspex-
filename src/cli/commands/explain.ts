import type { Command } from 'commander';

import { CliError } from '../errors.js';
import { findRuleDocumentation, RULE_CATALOG } from '../rule-catalog.js';

/**
 * Formats a detailed explanation for `ruleId` or throws a helpful {@link CliError}.
 */
export function formatRuleExplanation(ruleId: string): string {
  const rule = findRuleDocumentation(ruleId);
  if (!rule) {
    const sampleIds = RULE_CATALOG.slice(0, 5)
      .map((entry) => entry.id)
      .join(', ');
    throw new CliError(`Unknown rule "${ruleId}".`, {
      hint: `Try one of: ${sampleIds}`,
    });
  }

  return [
    `${rule.id} — ${rule.title}`,
    `Analyzer: ${rule.analyzer}`,
    `Default Severity: ${rule.defaultSeverity}`,
    '',
    `Description: ${rule.description}`,
    `Why it matters: ${rule.rationale}`,
    `How to fix: ${rule.remediation}`,
  ].join('\n');
}

/**
 * Registers the `explain <rule-id>` command on the Haruspex CLI program.
 */
export function registerExplainCommand(program: Command): Command {
  return program
    .command('explain <rule-id>')
    .description('Explain a Haruspex rule, its rationale, and how to fix it')
    .action((ruleId: string) => {
      process.stdout.write(`${formatRuleExplanation(ruleId)}\n`);
    });
}
