import { Command } from 'commander';
import { describe, expect, it } from 'vitest';

import { addReportOutputOptions, resolveReportCliOptions } from '../../src/cli/options.js';

describe('CLI report output options', () => {
  it('parses --format and --output flags via Commander', () => {
    const cmd = addReportOutputOptions(new Command('scan'));
    cmd.parse(['node', 'haruspex', '--format', 'sarif', '--output', 'out/report.sarif']);

    const opts = cmd.opts<{ format?: string; output?: string }>();
    expect(resolveReportCliOptions(opts)).toEqual({
      format: 'sarif',
      output: 'out/report.sarif',
    });
  });

  it('infers format from --output when --format is omitted', () => {
    const cmd = addReportOutputOptions(new Command('scan'));
    cmd.parse(['node', 'haruspex', '-o', 'audit.html']);

    const opts = cmd.opts<{ format?: string; output?: string }>();
    expect(resolveReportCliOptions(opts)).toEqual({
      format: 'html',
      output: 'audit.html',
    });
  });
});
