import { Chalk, type ChalkInstance } from 'chalk';
import Table from 'cli-table3';

import type { Severity } from '../core/types.js';

import type { ReporterInput, ReporterOptions } from './types.js';
import { formatLocation, groupFindingsBySeverity, SEVERITY_DESCENDING } from './utils.js';

function createChalk(color = true): ChalkInstance {
  return new Chalk({ level: color ? 1 : 0 });
}

function colorizeSeverity(severity: Severity, c: ChalkInstance): string {
  const upper = severity.toUpperCase();
  switch (severity) {
    case 'critical':
      return c.bgRed.white.bold(` ${upper} `);
    case 'high':
      return c.red.bold(upper);
    case 'medium':
      return c.yellow.bold(upper);
    case 'low':
      return c.cyan(upper);
    case 'info':
      return c.gray(upper);
  }
}

/**
 * Formats the top-10 "Fix First" table and findings grouped by severity for terminal output.
 */
export function renderTerminalFindings(
  input: ReporterInput,
  options: ReporterOptions = {},
): string {
  const c = createChalk(options.color ?? true);
  const { baseline, topFixFirst } = input.scored;
  const topLimit = options.topLimit ?? 10;
  const topItems = topFixFirst.slice(0, topLimit);

  const sections: string[] = [];

  if (topItems.length > 0) {
    const topTable = new Table({
      head: ['#', 'Priority', 'Severity', 'Rule', 'Location', 'Effort', 'Message'],
      style: {
        head: options.color === false ? [] : ['cyan'],
        border: options.color === false ? [] : ['grey'],
      },
      wordWrap: true,
    });

    topItems.forEach((item, index) => {
      topTable.push([
        index + 1,
        item.priorityScore.toFixed(2),
        colorizeSeverity(item.finding.severity, c),
        item.finding.id,
        formatLocation(item.finding),
        item.finding.effort,
        item.finding.message,
      ]);
    });

    sections.push(`${c.bold(`Top ${topItems.length} Fix First`)}\n${topTable.toString()}`);
  }

  const grouped = groupFindingsBySeverity(baseline.activeFindings);
  const detailLines: string[] = [c.bold('Findings by Severity')];

  if (baseline.activeFindings.length === 0) {
    detailLines.push(c.green('No active findings detected.'));
  } else {
    for (const severity of SEVERITY_DESCENDING) {
      const items = grouped[severity];
      if (items.length === 0) {
        continue;
      }

      detailLines.push(`\n${colorizeSeverity(severity, c)} (${items.length})`);
      for (const finding of items) {
        detailLines.push(
          `  - [${finding.id}] ${formatLocation(finding)}: ${finding.message}\n` +
            `    Evidence: ${finding.evidence}\n` +
            `    Fix: ${finding.fix} (effort: ${finding.effort})`,
        );
      }
    }
  }

  sections.push(detailLines.join('\n'));
  return sections.join('\n\n');
}
