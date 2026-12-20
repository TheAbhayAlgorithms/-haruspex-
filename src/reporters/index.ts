import { HtmlReporter } from './html.js';
import { JsonReporter } from './json.js';
import { MarkdownReporter } from './markdown.js';
import { resolveReportFormat, writeReportOutput } from './output.js';
import { SarifReporter } from './sarif.js';
import { TerminalReporter } from './terminal.js';
import type { ReportFormat, Reporter, ReporterInput, ReporterOptions } from './types.js';

export * from './html-heatmap.js';
export * from './html-table.js';
export * from './html.js';
export * from './json.js';
export * from './markdown.js';
export * from './output.js';
export * from './sarif.js';
export * from './terminal-findings.js';
export * from './terminal-summary.js';
export * from './terminal.js';
export * from './types.js';
export * from './utils.js';

/**
 * Instantiates the {@link Reporter} corresponding to `format`.
 */
export function createReporter(format: ReportFormat): Reporter {
  switch (format) {
    case 'terminal':
      return new TerminalReporter();
    case 'json':
      return new JsonReporter();
    case 'markdown':
      return new MarkdownReporter();
    case 'html':
      return new HtmlReporter();
    case 'sarif':
      return new SarifReporter();
  }
}

/**
 * Renders an audit report in the resolved format and optionally writes it to `--output`.
 */
export async function renderAndWriteReport(
  input: ReporterInput,
  options: ReporterOptions & { format?: string; outputPath?: string } = {},
): Promise<{ format: ReportFormat; content: string; writtenPath?: string }> {
  const format = resolveReportFormat(options.format, options.outputPath);
  const reporter = createReporter(format);
  const content = reporter.render(input, options);
  const writtenPath = await writeReportOutput(content, options.outputPath);
  return {
    format,
    content,
    ...(writtenPath ? { writtenPath } : {}),
  };
}
