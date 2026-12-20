import path from 'node:path';
import type { Command } from 'commander';

import { AnalysisEngine } from '../../core/engine.js';
import { Logger } from '../../core/logger.js';
import { createBaselineFile, saveBaseline } from '../../scoring/index.js';
import { createDefaultRegistry } from './scan.js';

/**
 * Options for {@link runBaseline}.
 */
export interface BaselineCommandOptions {
  targetDir?: string;
  baselinePath?: string;
  offline?: boolean;
  quiet?: boolean;
}

/**
 * Scans the repository and writes `.haruspex/baseline.json` to suppress existing findings.
 */
export async function runBaseline(
  options: BaselineCommandOptions = {},
): Promise<{ baselinePath: string; entryCount: number }> {
  const rootDir = path.resolve(options.targetDir ?? '.');
  const logger = new Logger({ level: options.quiet ? 'silent' : 'info' });
  const engine = new AnalysisEngine(createDefaultRegistry(), logger);

  const result = await engine.run({
    rootDir,
    quiet: options.quiet ?? false,
    ...(options.offline ? { overrides: { offline: true } } : {}),
  });

  const baseline = createBaselineFile(result.findings);
  const baselinePath = await saveBaseline(rootDir, baseline, options.baselinePath);

  return {
    baselinePath,
    entryCount: baseline.entries.length,
  };
}

/**
 * Registers the `baseline [dir]` command on the Haruspex CLI program.
 */
export function registerBaselineCommand(program: Command): Command {
  return program
    .command('baseline [dir]')
    .description('Capture current findings into .haruspex/baseline.json')
    .option('--offline', 'Disable network calls during baseline scan')
    .option('--output <path>', 'Custom baseline file path')
    .action(async (dir: string | undefined, rawOpts: { offline?: boolean; output?: string }) => {
      const globalOpts = program.opts<{ quiet?: boolean }>();
      const res = await runBaseline({
        ...(dir ? { targetDir: dir } : {}),
        ...(rawOpts.output ? { baselinePath: rawOpts.output } : {}),
        offline: Boolean(rawOpts.offline),
        quiet: Boolean(globalOpts.quiet),
      });
      if (!globalOpts.quiet) {
        process.stdout.write(
          `Saved baseline with ${res.entryCount} finding(s) to ${res.baselinePath}\n`,
        );
      }
    });
}
