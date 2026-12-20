import { describe, expect, it } from 'vitest';

import { createProgram, VERSION } from '../../src/cli/index.js';

describe('Haruspex CLI program', () => {
  it('registers all expected commands, global options, and version', () => {
    const program = createProgram();
    expect(program.name()).toBe('haruspex');
    expect(program.version()).toBe(VERSION);

    const commandNames = program.commands.map((cmd) => cmd.name());
    expect(commandNames).toEqual([
      'scan',
      'init',
      'explain',
      'baseline',
      'trend',
      'hook',
      'completion',
    ]);

    const optionFlags = program.options.map((opt) => opt.long);
    expect(optionFlags).toContain('--version');
    expect(optionFlags).toContain('--quiet');
    expect(optionFlags).toContain('--verbose');
  });
});
