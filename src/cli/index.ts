#!/usr/bin/env node

import { Command } from 'commander';

import { registerBaselineCommand } from './commands/baseline.js';
import { registerExplainCommand } from './commands/explain.js';
import { registerHookCommand } from './commands/hook.js';
import { registerInitCommand } from './commands/init.js';
import { registerScanCommand } from './commands/scan.js';
import { registerTrendCommand } from './commands/trend.js';
import { registerCompletionCommand } from './completion.js';
import { CliError, EXIT_CODES, formatCliError } from './errors.js';

export const VERSION = '0.1.0';

/**
 * Create and configure the Haruspex CLI program with all subcommands.
 */
export function createProgram(): Command {
  const program = new Command();

  program
    .name('haruspex')
    .description(
      'Audit the health of a software repository and produce a ranked, actionable report',
    )
    .version(VERSION, '-V, --version', 'Output the current version')
    .option('-q, --quiet', 'Suppress progress spinner and non-essential output')
    .option('-v, --verbose', 'Enable verbose diagnostic logging');

  registerScanCommand(program, VERSION);
  registerInitCommand(program);
  registerExplainCommand(program);
  registerBaselineCommand(program);
  registerTrendCommand(program);
  registerHookCommand(program);
  registerCompletionCommand(program);

  return program;
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] !== undefined &&
  (process.argv[1].endsWith('index.js') || process.argv[1].endsWith('haruspex'));

if (isDirectExecution) {
  const program = createProgram();
  try {
    await program.parseAsync(process.argv);
  } catch (error) {
    const verbose = Boolean(program.opts<{ verbose?: boolean }>().verbose);
    process.stderr.write(`${formatCliError(error, verbose)}\n`);
    process.exitCode = error instanceof CliError ? error.exitCode : EXIT_CODES.CLI_ERROR;
  }
}
