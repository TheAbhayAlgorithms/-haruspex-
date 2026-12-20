import { access, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import type { Command } from 'commander';

import { CliError } from '../errors.js';

/**
 * Answers collected to generate a `.haruspexrc.json` configuration file.
 */
export interface InitAnswers {
  minScore: number;
  failOn: 'info' | 'low' | 'medium' | 'high' | 'critical' | 'none';
  offline: boolean;
  analyzers: {
    git: boolean;
    deps: boolean;
    code: boolean;
    secrets: boolean;
  };
}

/**
 * Options for {@link runInit}.
 */
export interface InitCommandOptions {
  targetDir?: string;
  yes?: boolean;
  force?: boolean;
  answers?: Partial<InitAnswers>;
}

const DEFAULT_ANSWERS: InitAnswers = {
  minScore: 75,
  failOn: 'high',
  offline: false,
  analyzers: {
    git: true,
    deps: true,
    code: true,
    secrets: true,
  },
};

/**
 * Formats a `.haruspexrc.json` string from {@link InitAnswers}.
 */
export function buildHaruspexConfigJson(answers: InitAnswers): string {
  const payload = {
    offline: answers.offline,
    analyzers: answers.analyzers,
    thresholds: {
      minScore: answers.minScore,
      failOn: answers.failOn,
    },
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

async function promptInteractiveAnswers(): Promise<InitAnswers> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const minScoreRaw = await rl.question('Minimum health score (0-100) [75]: ');
    const minScore = minScoreRaw.trim() ? Number.parseInt(minScoreRaw.trim(), 10) : 75;
    const failOnRaw = await rl.question(
      'Fail on severity (info|low|medium|high|critical|none) [high]: ',
    );
    const failOn = (failOnRaw.trim() || 'high') as InitAnswers['failOn'];
    const offlineRaw = await rl.question('Disable network calls by default (--offline)? (y/N): ');
    const offline = offlineRaw.trim().toLowerCase() === 'y';

    return {
      minScore: Number.isNaN(minScore) ? 75 : Math.max(0, Math.min(100, minScore)),
      failOn,
      offline,
      analyzers: { ...DEFAULT_ANSWERS.analyzers },
    };
  } finally {
    rl.close();
  }
}

/**
 * Generates `.haruspexrc.json` in `targetDir` interactively or with `--yes` defaults.
 */
export async function runInit(options: InitCommandOptions = {}): Promise<string> {
  const rootDir = path.resolve(options.targetDir ?? '.');
  const configPath = path.join(rootDir, '.haruspexrc.json');

  if (!options.force) {
    try {
      await access(configPath);
      throw new CliError(`.haruspexrc.json already exists at ${configPath}.`, {
        hint: 'Pass --force to overwrite the existing configuration file.',
      });
    } catch (error) {
      if (error instanceof CliError) {
        throw error;
      }
    }
  }

  const base = options.yes || options.answers ? DEFAULT_ANSWERS : await promptInteractiveAnswers();
  const merged: InitAnswers = {
    ...base,
    ...options.answers,
    analyzers: {
      ...base.analyzers,
      ...options.answers?.analyzers,
    },
  };

  await writeFile(configPath, buildHaruspexConfigJson(merged), 'utf8');
  return configPath;
}

/**
 * Registers the `init` command on the Haruspex CLI program.
 */
export function registerInitCommand(program: Command): Command {
  return program
    .command('init [dir]')
    .description('Generate a .haruspexrc.json configuration file')
    .option('-y, --yes', 'Use recommended defaults without prompting')
    .option('--force', 'Overwrite existing .haruspexrc.json if present')
    .action(async (dir: string | undefined, rawOpts: { yes?: boolean; force?: boolean }) => {
      const createdPath = await runInit({
        ...(dir ? { targetDir: dir } : {}),
        yes: Boolean(rawOpts.yes),
        force: Boolean(rawOpts.force),
      });
      process.stdout.write(`Created ${createdPath}\n`);
    });
}
