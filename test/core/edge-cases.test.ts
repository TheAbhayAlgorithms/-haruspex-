import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { AnalysisEngine } from '../../src/core/engine.js';
import { Logger } from '../../src/core/logger.js';
import { AnalyzerRegistry } from '../../src/core/registry.js';
import { ProgressSpinner } from '../../src/core/spinner.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('core edge cases', () => {
  it('supports ProgressSpinner update, succeed, and fail in non-quiet mode', () => {
    const spinner = new ProgressSpinner(false);
    spinner.start('Scanning');
    spinner.update('Analyzing');
    spinner.succeed('Done');

    const failSpinner = new ProgressSpinner(false);
    failSpinner.start('Running');
    failSpinner.fail('Failed');
  });

  it('exercises Logger levels', () => {
    const logger = new Logger({ level: 'debug' });
    logger.debug('debug msg');
    logger.info('info msg');
    logger.warn('warn msg');
    logger.error('error msg');
  });

  it('filters analyzers via engine `only` option', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'haruspex-core-edge-'));
    tempDirs.push(dir);
    await writeFile(join(dir, 'index.ts'), 'export const x = 1;\n', 'utf8');

    const registry = new AnalyzerRegistry().register({
      id: 'code',
      async run() {
        return [];
      },
    });
    const engine = new AnalysisEngine(registry, new Logger({ level: 'silent' }));
    const res = await engine.run({ rootDir: dir, only: ['code'], quiet: true });
    expect(res.results).toHaveLength(1);
    expect(res.results[0]?.id).toBe('code');
  });
});
