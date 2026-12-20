/**
 * Standard Haruspex CLI process exit codes for CI integration.
 */
export const EXIT_CODES = {
  SUCCESS: 0,
  THRESHOLD_FAILED: 1,
  CLI_ERROR: 2,
} as const;

/**
 * Error with an optional remediation hint and custom exit code for user-friendly CLI output.
 */
export class CliError extends Error {
  readonly hint?: string;
  readonly exitCode: number;

  constructor(message: string, options: { hint?: string; exitCode?: number } = {}) {
    super(message);
    this.name = 'CliError';
    if (options.hint !== undefined) {
      this.hint = options.hint;
    }
    this.exitCode = options.exitCode ?? EXIT_CODES.CLI_ERROR;
  }
}

/**
 * Formats an unknown error into a clear, actionable message with an optional hint.
 */
export function formatCliError(error: unknown, verbose = false): string {
  if (error instanceof CliError) {
    const lines = [`Error: ${error.message}`];
    if (error.hint) {
      lines.push(`Hint: ${error.hint}`);
    }
    if (verbose && error.stack) {
      lines.push(error.stack);
    }
    return lines.join('\n');
  }

  if (error instanceof Error) {
    const lines = [`Error: ${error.message}`];
    if (verbose && error.stack) {
      lines.push(error.stack);
    }
    return lines.join('\n');
  }

  return `Error: ${String(error)}`;
}
