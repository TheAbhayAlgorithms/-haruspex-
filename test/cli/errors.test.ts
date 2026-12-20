import { describe, expect, it } from 'vitest';

import { CliError, EXIT_CODES, formatCliError } from '../../src/cli/errors.js';

describe('CLI error formatter', () => {
  it('formats CliError with hint and custom exit code', () => {
    const err = new CliError('Invalid config file', {
      hint: 'Run "haruspex init" to generate a valid .haruspexrc.json.',
      exitCode: EXIT_CODES.CLI_ERROR,
    });

    const formatted = formatCliError(err);
    expect(formatted).toContain('Error: Invalid config file');
    expect(formatted).toContain('Hint: Run "haruspex init"');
    expect(err.exitCode).toBe(2);
  });

  it('includes stack trace only when verbose is enabled', () => {
    const err = new Error('Boom');
    expect(formatCliError(err, false)).toBe('Error: Boom');
    expect(formatCliError(err, true)).toContain('Boom');
    expect(formatCliError('raw string')).toBe('Error: raw string');
  });
});
