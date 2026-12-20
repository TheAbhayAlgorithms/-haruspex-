import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { analyzeGitRepository, createGitAnalyzer } from '../../../src/analyzers/git/index.js';
import { DEFAULT_CONFIG } from '../../../src/core/config-schema.js';
import { AnalysisEngine } from '../../../src/core/engine.js';
import { Logger } from '../../../src/core/logger.js';
import { AnalyzerRegistry } from '../../../src/core/registry.js';
import { walkFiles } from '../../../src/core/walker.js';
import { GitFixtureRepo } from '../../fixtures/git-repo.js';

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((fn) => fn()));
});

describe('GitAnalyzer', () => {
  it('returns empty findings for non-git directories', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'haruspex-git-none-'));
    cleanups.push(() => fs.rm(dir, { recursive: true, force: true }));

    const analyzer = createGitAnalyzer();
    const findings = await analyzer.run({
      rootDir: dir,
      config: DEFAULT_CONFIG,
      files: [],
      logger: new Logger({ level: 'silent' }),
      offline: false,
    });

    expect(findings).toEqual([]);
  });

  it('analyzes a real fixture repository through AnalysisEngine', async () => {
    const repo = await GitFixtureRepo.create();
    cleanups.push(() => repo.cleanup());

    for (let i = 1; i <= 5; i++) {
      await repo.commit({
        files: { 'src/core/engine.ts': `export const v = ${i};\n` },
        message: `feat: commit ${i}`,
        authorName: 'Alice',
        authorEmail: 'alice@example.com',
        date: `2025-01-0${i}T10:00:00Z`,
      });
    }

    await repo.checkout('feat/abandoned', true);
    await repo.commit({
      files: { 'src/core/extra.ts': 'export const extra = 1;\n' },
      message: 'wip: old branch',
      date: '2025-02-01T10:00:00Z',
    });
    await repo.checkout('main');

    const registry = new AnalyzerRegistry().register(createGitAnalyzer());
    const engine = new AnalysisEngine(registry, new Logger({ level: 'silent' }));
    const result = await engine.run({ rootDir: repo.dir, quiet: true });

    const ids = new Set(result.findings.map((f) => f.id));
    expect(ids.has('git/low-bus-factor')).toBe(true);
    expect(ids.has('git/stale-file')).toBe(true);
    expect(ids.has('git/long-lived-branch')).toBe(true);

    const files = await walkFiles(repo.dir);
    const { metrics } = await analyzeGitRepository(
      {
        rootDir: repo.dir,
        config: DEFAULT_CONFIG,
        files,
        logger: new Logger({ level: 'silent' }),
        offline: false,
      },
      new Date('2026-01-01T00:00:00Z'),
    );

    expect(metrics.isGitRepo).toBe(true);
    expect(metrics.commitCount).toBe(5);
    expect(metrics.authors).toHaveLength(1);
  });
});
