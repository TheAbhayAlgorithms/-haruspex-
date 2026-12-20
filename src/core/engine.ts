import pLimit from 'p-limit';
import path from 'node:path';
import { DiskCache } from './cache.js';
import { loadConfig } from './config.js';
import type { HaruspexConfig } from './config-schema.js';
import { Logger } from './logger.js';
import type { AnalysisContext, Analyzer, AnalyzerResult, FileEntry } from './plugin.js';
import { AnalyzerRegistry } from './registry.js';
import { ProgressSpinner } from './spinner.js';
import type { AnalyzerId, Finding } from './types.js';
import { walkFiles } from './walker.js';

/**
 * Options for running {@link AnalysisEngine.run}.
 */
export interface EngineRunOptions {
  /** Repository root directory to audit. */
  rootDir: string;
  /** Optional explicit config file path. */
  configPath?: string;
  /** Partial configuration overrides (e.g. from CLI flags). */
  overrides?: Partial<HaruspexConfig>;
  /** Optional pre-loaded configuration (skips cosmiconfig lookup). */
  config?: HaruspexConfig;
  /** Restrict execution to specific analyzer IDs. */
  only?: readonly AnalyzerId[];
  /** Suppress spinner output. */
  quiet?: boolean;
  /** Optional pre-discovered file list (skips file walking). */
  files?: readonly FileEntry[];
}

/**
 * Aggregated output from a full {@link AnalysisEngine.run} execution.
 */
export interface EngineResult {
  rootDir: string;
  config: HaruspexConfig;
  files: readonly FileEntry[];
  results: AnalyzerResult[];
  findings: Finding[];
  durationMs: number;
}

/**
 * Orchestrates file discovery, caching, and parallel analyzer execution with error isolation.
 */
export class AnalysisEngine {
  private readonly registry: AnalyzerRegistry;
  private readonly logger: Logger;

  /**
   * Create a new {@link AnalysisEngine}.
   */
  constructor(registry: AnalyzerRegistry, logger: Logger = new Logger()) {
    this.registry = registry;
    this.logger = logger;
  }

  /**
   * Execute all enabled analyzers against `options.rootDir`.
   */
  async run(options: EngineRunOptions): Promise<EngineResult> {
    const startTime = performance.now();
    const rootDir = path.resolve(options.rootDir);
    const spinner = new ProgressSpinner({
      enabled: !options.quiet && Boolean(process.stderr.isTTY),
    });

    const config = options.config
      ? options.config
      : (
          await loadConfig(rootDir, {
            configPath: options.configPath,
            overrides: options.overrides,
          })
        ).config;

    spinner.start('Discovering repository files...');
    const files = options.files
      ? [...options.files]
      : await walkFiles(rootDir, { ignore: config.ignore });

    const cache = new DiskCache({
      dir: path.resolve(rootDir, config.cache.dir),
      defaultTtlMs: config.cache.ttlMs,
      enabled: config.cache.enabled,
    });

    const ctx: AnalysisContext = {
      rootDir,
      config,
      files,
      logger: this.logger,
      cache,
      offline: config.offline,
    };

    const analyzers = this.selectAnalyzers(config, options.only);
    spinner.update(`Running ${analyzers.length} analyzer(s) across ${files.length} file(s)...`);

    const limit = pLimit(config.concurrency);
    const results = await Promise.all(
      analyzers.map((analyzer) => limit(() => this.runIsolated(analyzer, ctx, config))),
    );

    const findings = results.flatMap((result) => result.findings);
    const durationMs = Math.round(performance.now() - startTime);

    const failedCount = results.filter((r) => r.error !== undefined).length;
    if (failedCount > 0) {
      spinner.fail(`Completed with ${failedCount} analyzer error(s) in ${durationMs}ms`);
    } else {
      spinner.succeed(`Audit completed in ${durationMs}ms (${findings.length} finding(s))`);
    }

    return {
      rootDir,
      config,
      files,
      results,
      findings,
      durationMs,
    };
  }

  private selectAnalyzers(config: HaruspexConfig, only?: readonly AnalyzerId[]): Analyzer[] {
    const allowedSet = only ? new Set<AnalyzerId>(only) : undefined;
    const analyzerFlags = config.analyzers as Record<string, boolean | undefined>;

    return this.registry.list().filter((analyzer) => {
      if (allowedSet && !allowedSet.has(analyzer.id)) {
        return false;
      }
      return analyzerFlags[analyzer.id] !== false;
    });
  }

  private async runIsolated(
    analyzer: Analyzer,
    ctx: AnalysisContext,
    config: HaruspexConfig,
  ): Promise<AnalyzerResult> {
    const start = performance.now();
    try {
      const rawFindings = await analyzer.run(ctx);
      const findings = applyRuleOverrides(rawFindings, config);
      return {
        id: analyzer.id,
        findings,
        durationMs: Math.round(performance.now() - start),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Analyzer "${analyzer.id}" failed: ${message}`);
      return {
        id: analyzer.id,
        findings: [],
        durationMs: Math.round(performance.now() - start),
        error: message,
      };
    }
  }
}

function applyRuleOverrides(findings: readonly Finding[], config: HaruspexConfig): Finding[] {
  const output: Finding[] = [];
  for (const finding of findings) {
    const override = config.rules[finding.id];
    if (override?.enabled === false) {
      continue;
    }
    output.push(
      override?.severity !== undefined ? { ...finding, severity: override.severity } : finding,
    );
  }
  return output;
}
