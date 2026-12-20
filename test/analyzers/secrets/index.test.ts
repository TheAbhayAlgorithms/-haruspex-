import { afterEach, describe, expect, it } from 'vitest';

import { analyzeSecrets, createSecretsAnalyzer } from '../../../src/analyzers/secrets/index.js';
import { DEFAULT_CONFIG } from '../../../src/core/config-schema.js';
import { AnalysisEngine } from '../../../src/core/engine.js';
import { Logger } from '../../../src/core/logger.js';
import { AnalyzerRegistry } from '../../../src/core/registry.js';
import { walkFiles } from '../../../src/core/walker.js';
import type { GitFixtureRepo } from '../../fixtures/git-repo.js';
import { createSecretsFixtureRepo } from '../../fixtures/secrets-repo.js';

const repos: GitFixtureRepo[] = [];

afterEach(async () => {
  await Promise.all(repos.splice(0).map((repo) => repo.cleanup()));
});

describe('SecretsAnalyzer', () => {
  it('detects working-tree and deleted git-history secrets through AnalysisEngine', async () => {
    const repo = await createSecretsFixtureRepo();
    repos.push(repo);

    const registry = new AnalyzerRegistry().register(createSecretsAnalyzer());
    const engine = new AnalysisEngine(registry, new Logger({ level: 'silent' }));
    const result = await engine.run({ rootDir: repo.dir, quiet: true });

    const ruleIds = new Set(result.findings.map((finding) => finding.id));
    expect(ruleIds.has('secrets/aws-access-key')).toBe(true);
    expect(ruleIds.has('secrets/slack-token')).toBe(true);
    expect(ruleIds.has('secrets/stripe-key')).toBe(false);

    for (const finding of result.findings) {
      expect(finding.analyzer).toBe('secrets');
      expect(finding.evidence).toContain('***');
    }

    const files = await walkFiles(repo.dir);
    const { metrics } = await analyzeSecrets({
      rootDir: repo.dir,
      config: DEFAULT_CONFIG,
      files,
      logger: new Logger({ level: 'silent' }),
      offline: false,
    });

    expect(metrics.workingTreeMatches).toHaveLength(1);
    expect(metrics.gitHistoryMatches).toHaveLength(1);
    expect(metrics.totalMatches).toBe(2);
  });
});
