import { watch } from 'node:fs';
import path from 'node:path';
import type { Command } from 'commander';

import {
  createCodeAnalyzer,
  createDepsAnalyzer,
  createGitAnalyzer,
  createSecretsAnalyzer,
} from '../../analyzers/index.js';
import { AnalysisEngine } from '../../core/engine.js';
import { Logger } from '../../core/logger.js';
import { AnalyzerRegistry } from '../../core/registry.js';
import { walkFiles } from '../../core/walker.js';
import { renderAndWriteReport } from '../../reporters/index.js';
import { scoreAuditFindings, type ScoredAuditResult } from '../../scoring/index.js';
import { getChangedFilesSinceBase } from '../changed-files.js';
import { CliError, EXIT_CODES } from '../errors.js';
import { addReportOutputOptions } from '../options.js';

/**
 * Options accepted by {@link runScan}.
 */
export interface ScanCommandOptions {
  targetDir?: string;
  format?: string;
  output?: string;
  offline?: boolean;
  failOn?: string;
  minScore?: number;
  changedOnly?: string;
  saveSnapshot?: boolean;
  quiet?: boolean;
  verbose?: boolean;
  watch?: boolean;
  toolVersion?: string;
}

const VALID_FAIL_ON = new Set(['info', 'low', 'medium', 'high', 'critical', 'none']);

/**
 * Creates an {@link AnalyzerRegistry} pre-populated with all built-in analyzers.
 */
export function createDefaultRegistry(): AnalyzerRegistry {
  return new AnalyzerRegistry()
    .register(createGitAnalyzer())
    .register(createDepsAnalyzer())
    .register(createCodeAnalyzer())
    .register(createSecretsAnalyzer());
}

/**
 * Executes a repository health scan, scores findings, renders the report,
 * and returns the scored result along with the CI exit code.
 */
export async function runScan(
  options: ScanCommandOptions = {},
): Promise<{ scored: ScoredAuditResult; exitCode: number; output: string }> {
  const rootDir = path.resolve(options.targetDir ?? '.');
  const logger = new Logger({
    level: options.quiet ? 'silent' : options.verbose ? 'debug' : 'info',
  });

  if (options.failOn !== undefined && !VALID_FAIL_ON.has(options.failOn)) {
    throw new CliError(`Invalid --fail-on severity "${options.failOn}".`, {
      hint: 'Use one of: info, low, medium, high, critical, none.',
    });
  }

  let filesOverride;
  if (options.changedOnly) {
    const changed = new Set(await getChangedFilesSinceBase(rootDir, options.changedOnly));
    const allFiles = await walkFiles(rootDir);
    filesOverride = allFiles.filter((file) => changed.has(file.path));
  }

  const engine = new AnalysisEngine(createDefaultRegistry(), logger);
  const engineResult = await engine.run({
    rootDir,
    quiet: options.quiet ?? false,
    ...(options.offline ? { overrides: { offline: true } } : {}),
    ...(filesOverride ? { files: filesOverride } : {}),
  });

  const failOn = (options.failOn ?? engineResult.config.thresholds.failOn) as
    'info' | 'low' | 'medium' | 'high' | 'critical' | 'none';
  const minScore = options.minScore ?? engineResult.config.thresholds.minScore;

  const scored = await scoreAuditFindings(engineResult.findings, {
    rootDir,
    saveSnapshot: options.saveSnapshot ?? false,
    thresholds: {
      minScore,
      failOn,
    },
  });

  const rendered = await renderAndWriteReport(
    {
      rootDir,
      generatedAt: new Date().toISOString(),
      toolVersion: options.toolVersion ?? '0.1.0',
      scored,
    },
    {
      ...(options.format ? { format: options.format } : {}),
      ...(options.output ? { outputPath: options.output } : {}),
      color: !options.quiet,
    },
  );

  const exitCode = scored.thresholdEvaluation.passed
    ? EXIT_CODES.SUCCESS
    : EXIT_CODES.THRESHOLD_FAILED;

  return {
    scored,
    exitCode,
    output: rendered.content,
  };
}

/**
 * Registers the `scan [dir]` command on the Haruspex CLI program.
 */
export function registerScanCommand(program: Command, toolVersion: string): Command {
  const cmd = program
    .command('scan [dir]')
    .description('Audit a repository and produce a ranked health report')
    .option('--offline', 'Disable network calls (OSV.dev and npm registry)')
    .option(
      '--fail-on <severity>',
      'Fail with exit code 1 at or above severity (info|low|medium|high|critical|none)',
    )
    .option('--min-score <number>', 'Minimum required overall 0-100 health score', (v) =>
      Number.parseFloat(v),
    )
    .option('--changed-only <base>', 'Scan only files changed relative to a base git ref')
    .option('--save-snapshot', 'Persist this audit snapshot to .haruspex/history.json')
    .option('-w, --watch', 'Re-run scan automatically when files change');

  addReportOutputOptions(cmd);

  cmd.action(async (dir: string | undefined, rawOpts: Record<string, unknown>) => {
    const globalOpts = program.opts<{ quiet?: boolean; verbose?: boolean }>();
    const scanOpts: ScanCommandOptions = {
      ...(dir ? { targetDir: dir } : {}),
      ...(typeof rawOpts.format === 'string' ? { format: rawOpts.format } : {}),
      ...(typeof rawOpts.output === 'string' ? { output: rawOpts.output } : {}),
      offline: Boolean(rawOpts.offline),
      ...(typeof rawOpts.failOn === 'string' ? { failOn: rawOpts.failOn } : {}),
      ...(typeof rawOpts.minScore === 'number' && !Number.isNaN(rawOpts.minScore)
        ? { minScore: rawOpts.minScore }
        : {}),
      ...(typeof rawOpts.changedOnly === 'string' ? { changedOnly: rawOpts.changedOnly } : {}),
      saveSnapshot: Boolean(rawOpts.saveSnapshot),
      quiet: Boolean(globalOpts.quiet),
      verbose: Boolean(globalOpts.verbose),
      watch: Boolean(rawOpts.watch),
      toolVersion,
    };

    const result = await runScan(scanOpts);
    if (!scanOpts.watch) {
      process.exitCode = result.exitCode;
      return;
    }

    const rootDir = path.resolve(scanOpts.targetDir ?? '.');
    let timer: NodeJS.Timeout | undefined;
    watch(rootDir, { recursive: true }, (_event, filename) => {
      if (filename && (filename.includes('.git') || filename.includes('node_modules'))) {
        return;
      }
      if (timer) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => {
        void runScan(scanOpts);
      }, 250);
    });
  });

  return cmd;
}
