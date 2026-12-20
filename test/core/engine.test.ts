import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/core/config-schema.js';
import { AnalysisEngine } from '../../src/core/engine.js';
import { Logger } from '../../src/core/logger.js';
import type { Analyzer } from '../../src/core/plugin.js';
import { AnalyzerRegistry } from '../../src/core/registry.js';
import type { Finding } from '../../src/core/types.js';

const tempDirs: string[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'haruspex-engine-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

function makeFinding(overrides: Partial<Finding> = {}): Finding {
  return {
    id: 'code/sample',
    analyzer: 'code',
    severity: 'medium',
    file: 'src/index.ts',
    line: 1,
    message: 'Sample finding',
    evidence: 'const x = 1;',
    fix: 'Remove unused constant',
    effort: 'trivial',
    ...overrides,
  };
}

describe('AnalysisEngine', () => {
  it('runs analyzers, isolates errors, and aggregates findings', async () => {
    const dir = await makeTempDir();
    await fs.writeFile(path.join(dir, 'index.ts'), 'export const a = 1;\n');

    const registry = new AnalyzerRegistry();
    const okAnalyzer: Analyzer = {
      id: 'code',
      async run(ctx) {
        expect(ctx.files.map((f) => f.path)).toEqual(['index.ts']);
        return [makeFinding()];
      },
    };
    const failingAnalyzer: Analyzer = {
      id: 'git',
      async run() {
        throw new Error('git binary missing');
      },
    };

    registry.register(okAnalyzer).register(failingAnalyzer);

    const warnings: string[] = [];
    const logger = new Logger({
      level: 'warn',
      color: false,
      stdout: () => undefined,
      stderr: (msg) => warnings.push(msg),
    });

    const engine = new AnalysisEngine(registry, logger);
    const result = await engine.run({ rootDir: dir, quiet: true });

    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]?.id).toBe('code/sample');
    expect(result.results).toHaveLength(2);
    expect(result.results.find((r) => r.id === 'git')?.error).toBe('git binary missing');
    expect(warnings).toEqual(['[warn] Analyzer "git" failed: git binary missing']);
  });

  it('applies analyzer flags, only filter, and per-rule overrides', async () => {
    const dir = await makeTempDir();
    const registry = new AnalyzerRegistry();

    registry
      .register({
        id: 'code',
        async run() {
          return [
            makeFinding({ id: 'code/disabled-rule', severity: 'low' }),
            makeFinding({ id: 'code/escalated-rule', severity: 'low' }),
          ];
        },
      })
      .register({
        id: 'secrets',
        async run() {
          return [makeFinding({ id: 'secrets/token', analyzer: 'secrets', severity: 'critical' })];
        },
      });

    const engine = new AnalysisEngine(
      registry,
      new Logger({ level: 'silent', stdout: () => undefined, stderr: () => undefined }),
    );

    const result = await engine.run({
      rootDir: dir,
      quiet: true,
      config: {
        ...DEFAULT_CONFIG,
        analyzers: { ...DEFAULT_CONFIG.analyzers, secrets: false },
        rules: {
          'code/disabled-rule': { enabled: false },
          'code/escalated-rule': { severity: 'high' },
        },
      },
    });

    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]?.id).toBe('code/escalated-rule');
    expect(result.findings[0]?.severity).toBe('high');
  });

  it('enforces concurrency limit via p-limit', async () => {
    const dir = await makeTempDir();
    const registry = new AnalyzerRegistry();

    let active = 0;
    let maxActive = 0;

    for (let i = 0; i < 4; i++) {
      registry.register({
        id: `custom-${i}`,
        async run() {
          active += 1;
          maxActive = Math.max(maxActive, active);
          await new Promise((resolve) => setTimeout(resolve, 15));
          active -= 1;
          return [];
        },
      });
    }

    const engine = new AnalysisEngine(
      registry,
      new Logger({ level: 'silent', stdout: () => undefined, stderr: () => undefined }),
    );

    await engine.run({
      rootDir: dir,
      quiet: true,
      config: { ...DEFAULT_CONFIG, concurrency: 2 },
    });

    expect(maxActive).toBeLessThanOrEqual(2);
    expect(maxActive).toBe(2);
  });
});
