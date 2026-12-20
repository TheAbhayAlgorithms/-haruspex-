import { Chalk, type ChalkInstance } from 'chalk';
import Table from 'cli-table3';

import type { ScoreCategory } from '../scoring/types.js';

import type { ReporterInput, ReporterOptions } from './types.js';
import { formatDelta } from './utils.js';

const CATEGORIES: readonly ScoreCategory[] = ['git', 'deps', 'code', 'secrets'];

function createChalk(color = true): ChalkInstance {
  return new Chalk({ level: color ? 1 : 0 });
}

function colorizeScore(score: number, c: ChalkInstance): string {
  const label = `${score}/100`;
  if (score >= 85) {
    return c.green.bold(label);
  }
  if (score >= 65) {
    return c.yellow.bold(label);
  }
  return c.red.bold(label);
}

/**
 * Formats the terminal health score banner, category table, and threshold summary.
 */
export function renderTerminalSummary(input: ReporterInput, options: ReporterOptions = {}): string {
  const c = createChalk(options.color ?? true);
  const { report, trend, baseline, thresholdEvaluation } = input.scored;

  const lines: string[] = [];
  lines.push(c.bold.cyan(`Haruspex Repository Health Audit (v${input.toolVersion})`));
  lines.push(`Target: ${input.rootDir}`);

  const deltaText = trend ? ` (${formatDelta(trend.overallDelta)} vs previous)` : '';
  lines.push(`Overall Health Score: ${colorizeScore(report.overallScore, c)}${deltaText}`);
  lines.push(
    `Findings: ${report.totalFindings} active` +
      (baseline.suppressedFindings.length > 0
        ? ` (${baseline.suppressedFindings.length} suppressed by baseline)`
        : ''),
  );

  const table = new Table({
    head: ['Category', 'Score', 'Weight', 'Findings', 'Critical', 'High', 'Medium', 'Low'],
    style: {
      head: options.color === false ? [] : ['cyan'],
      border: options.color === false ? [] : ['grey'],
    },
  });

  for (const category of CATEGORIES) {
    const cat = report.categories[category];
    const catDelta = trend ? ` (${formatDelta(trend.categoryDeltas[category])})` : '';
    table.push([
      category,
      `${cat.score}${catDelta}`,
      `${Math.round(cat.weight * 100)}%`,
      cat.findingCount,
      cat.countsBySeverity.critical,
      cat.countsBySeverity.high,
      cat.countsBySeverity.medium,
      cat.countsBySeverity.low,
    ]);
  }

  lines.push(table.toString());

  if (thresholdEvaluation.passed) {
    lines.push(c.green('Thresholds: PASSED'));
  } else {
    lines.push(c.red(`Thresholds: FAILED (${thresholdEvaluation.reasons.join('; ')})`));
  }

  return lines.join('\n');
}
