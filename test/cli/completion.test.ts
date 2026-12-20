import { describe, expect, it } from 'vitest';

import { generateShellCompletion } from '../../src/cli/completion.js';
import { CliError } from '../../src/cli/errors.js';

describe('shell completion generator', () => {
  it('generates completion scripts for bash, zsh, and fish', () => {
    expect(generateShellCompletion('bash')).toContain('complete -F _haruspex_completions haruspex');
    expect(generateShellCompletion('zsh')).toContain('#compdef haruspex');
    expect(generateShellCompletion('fish')).toContain('complete -c haruspex');
  });

  it('throws CliError for unsupported shells', () => {
    expect(() => generateShellCompletion('powershell')).toThrow(CliError);
  });
});
