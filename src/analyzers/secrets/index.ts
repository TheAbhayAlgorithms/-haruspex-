import type { AnalysisContext, Analyzer } from '../../core/plugin.js';
import type { Finding } from '../../core/types.js';
import { buildSecretFindings } from './findings.js';
import { scanGitHistoryForSecrets } from './git-history.js';
import { scanFilesForSecrets } from './scanner.js';
import type { SecretMatch } from './types.js';

/**
 * Summary metrics produced by the secrets analyzer.
 */
export interface SecretMetrics {
  workingTreeMatches: SecretMatch[];
  gitHistoryMatches: SecretMatch[];
  totalMatches: number;
}

/**
 * Runs working-tree and git-history secret scanning against `ctx` and returns
 * both structured metrics and {@link Finding} records.
 */
export async function analyzeSecrets(
  ctx: AnalysisContext,
): Promise<{ metrics: SecretMetrics; findings: Finding[] }> {
  const workingTreeMatches = await scanFilesForSecrets(ctx.files);
  const rawHistoryMatches = await scanGitHistoryForSecrets(ctx.rootDir);

  const activeKeys = new Set(
    workingTreeMatches.map((match) => `${match.ruleId}|${match.file}|${match.redactedValue}`),
  );
  const gitHistoryMatches = rawHistoryMatches.filter(
    (match) => !activeKeys.has(`${match.ruleId}|${match.file}|${match.redactedValue}`),
  );

  const allMatches = [...workingTreeMatches, ...gitHistoryMatches];
  const findings = buildSecretFindings(allMatches);

  return {
    metrics: {
      workingTreeMatches,
      gitHistoryMatches,
      totalMatches: allMatches.length,
    },
    findings,
  };
}

/**
 * Built-in analyzer for detecting leaked secrets in the working tree and git history.
 */
export class SecretsAnalyzer implements Analyzer {
  readonly id = 'secrets' as const;

  /**
   * Executes the secrets analyzer against the given {@link AnalysisContext}.
   */
  async run(ctx: AnalysisContext): Promise<Finding[]> {
    const { findings } = await analyzeSecrets(ctx);
    return findings;
  }
}

/**
 * Creates a new {@link SecretsAnalyzer} instance.
 */
export function createSecretsAnalyzer(): SecretsAnalyzer {
  return new SecretsAnalyzer();
}
