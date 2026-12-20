import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { REPORT_FORMATS, type ReportFormat } from './types.js';

const EXTENSION_FORMAT_MAP: Record<string, ReportFormat> = {
  '.json': 'json',
  '.md': 'markdown',
  '.markdown': 'markdown',
  '.html': 'html',
  '.htm': 'html',
  '.sarif': 'sarif',
};

/**
 * Resolves the target {@link ReportFormat} from an explicit `--format` flag
 * or infers it from the `--output` file extension, defaulting to `'terminal'`.
 */
export function resolveReportFormat(format?: string, outputPath?: string): ReportFormat {
  if (format !== undefined) {
    const normalized = format.trim().toLowerCase();
    if (normalized === 'md') {
      return 'markdown';
    }
    if ((REPORT_FORMATS as readonly string[]).includes(normalized)) {
      return normalized as ReportFormat;
    }
    throw new Error(
      `Unsupported report format "${format}". Expected one of: ${REPORT_FORMATS.join(', ')}.`,
    );
  }

  if (outputPath) {
    const ext = path.extname(outputPath).toLowerCase();
    const inferred = EXTENSION_FORMAT_MAP[ext];
    if (inferred) {
      return inferred;
    }
  }

  return 'terminal';
}

/**
 * Writes a rendered report either to `outputPath` (creating parent directories)
 * or to `stdout` when `outputPath` is omitted.
 */
export async function writeReportOutput(
  content: string,
  outputPath?: string,
  stdout: Pick<NodeJS.WriteStream, 'write'> = process.stdout,
): Promise<string | undefined> {
  if (!outputPath) {
    stdout.write(content);
    return undefined;
  }

  const resolved = path.resolve(outputPath);
  await mkdir(path.dirname(resolved), { recursive: true });
  await writeFile(resolved, content, 'utf8');
  return resolved;
}
