import type { Command } from 'commander';

import { REPORT_FORMATS, resolveReportFormat, type ReportFormat } from '../reporters/index.js';

/**
 * Parsed report output CLI options.
 */
export interface ReportCliOptions {
  format?: ReportFormat;
  output?: string;
}

/**
 * Attaches `--format` and `--output` flags to a Commander command.
 */
export function addReportOutputOptions(command: Command): Command {
  return command
    .option('-f, --format <format>', `Report output format (${REPORT_FORMATS.join(', ')})`)
    .option('-o, --output <path>', 'Write report output to a file instead of stdout');
}

/**
 * Normalizes raw `--format` and `--output` CLI option values.
 */
export function resolveReportCliOptions(raw: { format?: string; output?: string }): {
  format: ReportFormat;
  output?: string;
} {
  const format = resolveReportFormat(raw.format, raw.output);
  return {
    format,
    ...(raw.output ? { output: raw.output } : {}),
  };
}
