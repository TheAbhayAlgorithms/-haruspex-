#!/usr/bin/env node

import { Command } from 'commander';

export const VERSION = '0.1.0';

/**
 * Create and configure the Haruspex CLI program.
 */
export function createProgram(): Command {
  const program = new Command();

  program
    .name('haruspex')
    .description(
      'Audit the health of a software repository and produce a ranked, actionable report',
    )
    .version(VERSION, '-V, --version', 'Output the current version');

  return program;
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] !== undefined &&
  (process.argv[1].endsWith('index.js') || process.argv[1].endsWith('haruspex'));

if (isDirectExecution) {
  const program = createProgram();
  await program.parseAsync(process.argv);
}
