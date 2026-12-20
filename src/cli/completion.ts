import type { Command } from 'commander';

import { CliError } from './errors.js';

/**
 * Supported shells for autocomplete script generation.
 */
export type CompletionShell = 'bash' | 'zsh' | 'fish';

const COMMANDS = ['scan', 'init', 'explain', 'baseline', 'trend', 'hook', 'completion'];

/**
 * Generates a shell completion script for `bash`, `zsh`, or `fish`.
 */
export function generateShellCompletion(shell: string): string {
  const normalized = shell.trim().toLowerCase();
  switch (normalized) {
    case 'bash':
      return [
        '_haruspex_completions() {',
        `  local commands="${COMMANDS.join(' ')}"`,
        '  COMPREPLY=($(compgen -W "$commands" -- "${COMP_WORDS[COMP_CWORD]}"))',
        '}',
        'complete -F _haruspex_completions haruspex',
        '',
      ].join('\n');
    case 'zsh':
      return [
        '#compdef haruspex',
        '_haruspex() {',
        `  local -a commands=(${COMMANDS.map((cmd) => `'${cmd}'`).join(' ')})`,
        '  _describe "command" commands',
        '}',
        'compdef _haruspex haruspex',
        '',
      ].join('\n');
    case 'fish':
      return [
        ...COMMANDS.map((cmd) => `complete -c haruspex -f -n "__fish_use_subcommand" -a "${cmd}"`),
        '',
      ].join('\n');
    default:
      throw new CliError(`Unsupported shell "${shell}".`, {
        hint: 'Supported shells are: bash, zsh, fish.',
      });
  }
}

/**
 * Registers the `completion <shell>` command on the Haruspex CLI program.
 */
export function registerCompletionCommand(program: Command): Command {
  return program
    .command('completion <shell>')
    .description('Generate shell completion script (bash, zsh, fish)')
    .action((shell: string) => {
      process.stdout.write(generateShellCompletion(shell));
    });
}
