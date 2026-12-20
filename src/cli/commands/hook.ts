import { access, chmod, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Command } from 'commander';

import { CliError } from '../errors.js';

/**
 * Options for {@link installPrePushHook}.
 */
export interface HookCommandOptions {
  targetDir?: string;
  failOn?: string;
  force?: boolean;
}

/**
 * Installs an executable `.git/hooks/pre-push` script that runs `haruspex scan`.
 */
export async function installPrePushHook(options: HookCommandOptions = {}): Promise<string> {
  const rootDir = path.resolve(options.targetDir ?? '.');
  const gitDir = path.join(rootDir, '.git');

  try {
    await access(gitDir);
  } catch {
    throw new CliError(`No .git directory found at ${rootDir}.`, {
      hint: 'Run "git init" or pass the path to a git repository.',
    });
  }

  const hooksDir = path.join(gitDir, 'hooks');
  const hookPath = path.join(hooksDir, 'pre-push');

  if (!options.force) {
    try {
      await access(hookPath);
      throw new CliError(`A pre-push hook already exists at ${hookPath}.`, {
        hint: 'Pass --force to overwrite the existing pre-push hook.',
      });
    } catch (error) {
      if (error instanceof CliError) {
        throw error;
      }
    }
  }

  await mkdir(hooksDir, { recursive: true });
  const failOn = options.failOn ?? 'high';
  const script = [
    '#!/usr/bin/env sh',
    '# Installed by haruspex hook',
    `npx haruspex scan --offline --fail-on ${failOn}`,
    '',
  ].join('\n');

  await writeFile(hookPath, script, 'utf8');
  await chmod(hookPath, 0o755);
  return hookPath;
}

/**
 * Registers the `hook [dir]` command on the Haruspex CLI program.
 */
export function registerHookCommand(program: Command): Command {
  return program
    .command('hook [dir]')
    .description('Install a git pre-push hook running haruspex scan')
    .option('--fail-on <severity>', 'Severity threshold for the pre-push hook', 'high')
    .option('--force', 'Overwrite an existing pre-push hook')
    .action(async (dir: string | undefined, rawOpts: { failOn?: string; force?: boolean }) => {
      const hookPath = await installPrePushHook({
        ...(dir ? { targetDir: dir } : {}),
        ...(rawOpts.failOn ? { failOn: rawOpts.failOn } : {}),
        force: Boolean(rawOpts.force),
      });
      process.stdout.write(`Installed pre-push hook at ${hookPath}\n`);
    });
}
