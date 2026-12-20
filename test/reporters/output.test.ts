import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { resolveReportFormat, writeReportOutput } from '../../src/reporters/output.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('report output and format resolution', () => {
  it('resolves explicit formats and infers format from output file extensions', () => {
    expect(resolveReportFormat('json')).toBe('json');
    expect(resolveReportFormat('md')).toBe('markdown');
    expect(resolveReportFormat(undefined, 'reports/audit.sarif')).toBe('sarif');
    expect(resolveReportFormat(undefined, 'reports/audit.html')).toBe('html');
    expect(resolveReportFormat(undefined, 'reports/audit.md')).toBe('markdown');
    expect(resolveReportFormat(undefined, undefined)).toBe('terminal');
    expect(() => resolveReportFormat('xml')).toThrow(/Unsupported report format/);
  });

  it('writes report content to a file or stdout', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'haruspex-output-'));
    tempDirs.push(dir);

    const outPath = join(dir, 'nested', 'report.json');
    const writtenPath = await writeReportOutput('{"ok":true}\n', outPath);
    expect(writtenPath).toBe(outPath);
    await expect(readFile(outPath, 'utf8')).resolves.toBe('{"ok":true}\n');

    let captured = '';
    const stdoutResult = await writeReportOutput('hello', undefined, {
      write(chunk: string | Uint8Array): boolean {
        captured += chunk.toString();
        return true;
      },
    });
    expect(stdoutResult).toBeUndefined();
    expect(captured).toBe('hello');
  });
});
