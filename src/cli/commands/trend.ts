import path from 'node:path';
import Table from 'cli-table3';
import type { Command } from 'commander';

import { formatDelta } from '../../reporters/utils.js';
import { computeTrendDelta, loadHistory, type TrendDelta } from '../../scoring/index.js';

/**
 * Options for {@link runTrend}.
 */
export interface TrendCommandOptions {
  targetDir?: string;
  historyPath?: string;
  limit?: number;
  json?: boolean;
}

/**
 * Reads `.haruspex/history.json`, computes the latest score delta, and formats a trend report.
 */
export async function runTrend(
  options: TrendCommandOptions = {},
): Promise<{ output: string; delta?: TrendDelta; snapshotCount: number }> {
  const rootDir = path.resolve(options.targetDir ?? '.');
  const history = await loadHistory(rootDir, options.historyPath);
  const snapshots =
    options.limit && options.limit > 0
      ? history.snapshots.slice(-options.limit)
      : history.snapshots;

  const previous = snapshots.length >= 2 ? snapshots[snapshots.length - 2] : undefined;
  const current = snapshots.length >= 1 ? snapshots[snapshots.length - 1] : undefined;
  const delta = previous && current ? computeTrendDelta(previous, current) : undefined;

  if (options.json) {
    return {
      output: `${JSON.stringify({ snapshots, ...(delta ? { delta } : {}) }, null, 2)}\n`,
      ...(delta ? { delta } : {}),
      snapshotCount: snapshots.length,
    };
  }

  if (snapshots.length === 0) {
    return {
      output: 'No snapshot history found. Run `haruspex scan --save-snapshot` first.\n',
      snapshotCount: 0,
    };
  }

  const table = new Table({
    head: ['Timestamp', 'Overall', 'Git', 'Deps', 'Code', 'Secrets', 'Findings'],
  });

  for (const snap of snapshots) {
    table.push([
      snap.timestamp,
      snap.overallScore,
      snap.categoryScores.git,
      snap.categoryScores.deps,
      snap.categoryScores.code,
      snap.categoryScores.secrets,
      snap.totalFindings,
    ]);
  }

  const lines = [table.toString()];
  if (delta) {
    lines.push(
      `Latest delta: ${formatDelta(delta.overallDelta)} overall ` +
        `(${delta.newFindingCount} new, ${delta.resolvedFindingCount} resolved)` +
        (delta.isRegression ? ' [REGRESSION]' : ''),
    );
  }

  return {
    output: `${lines.join('\n')}\n`,
    ...(delta ? { delta } : {}),
    snapshotCount: snapshots.length,
  };
}

/**
 * Registers the `trend [dir]` command on the Haruspex CLI program.
 */
export function registerTrendCommand(program: Command): Command {
  return program
    .command('trend [dir]')
    .description('Display repository health score history and deltas')
    .option('-n, --limit <count>', 'Maximum number of recent snapshots to display', (v) =>
      Number.parseInt(v, 10),
    )
    .option('--json', 'Output trend data as JSON')
    .action(async (dir: string | undefined, rawOpts: { limit?: number; json?: boolean }) => {
      const res = await runTrend({
        ...(dir ? { targetDir: dir } : {}),
        ...(typeof rawOpts.limit === 'number' && !Number.isNaN(rawOpts.limit)
          ? { limit: rawOpts.limit }
          : {}),
        json: Boolean(rawOpts.json),
      });
      process.stdout.write(res.output);
    });
}
