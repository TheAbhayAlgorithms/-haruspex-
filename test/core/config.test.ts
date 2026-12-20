import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/core/config.js';
import { DEFAULT_CONFIG } from '../../src/core/config-schema.js';

const tempDirs: string[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'haruspex-config-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

describe('loadConfig', () => {
  it('returns default config when no config file exists', async () => {
    const dir = await makeTempDir();
    const result = await loadConfig(dir);

    expect(result.config).toEqual(DEFAULT_CONFIG);
    expect(result.filepath).toBeUndefined();
  });

  it('loads .haruspexrc.json and validates with defaults', async () => {
    const dir = await makeTempDir();
    const rcPath = path.join(dir, '.haruspexrc.json');
    await fs.writeFile(
      rcPath,
      JSON.stringify({
        offline: true,
        analyzers: { git: false },
      }),
    );

    const result = await loadConfig(dir);

    expect(result.filepath).toBe(rcPath);
    expect(result.config.offline).toBe(true);
    expect(result.config.analyzers.git).toBe(false);
    expect(result.config.analyzers.code).toBe(true);
  });

  it('merges overrides on top of file config', async () => {
    const dir = await makeTempDir();
    await fs.writeFile(
      path.join(dir, '.haruspexrc.json'),
      JSON.stringify({
        concurrency: 2,
        thresholds: { minScore: 70 },
      }),
    );

    const result = await loadConfig(dir, {
      overrides: {
        concurrency: 6,
        thresholds: { failOn: 'critical', minScore: 70 },
      },
    });

    expect(result.config.concurrency).toBe(6);
    expect(result.config.thresholds).toEqual({ failOn: 'critical', minScore: 70 });
  });

  it('loads an explicit configPath', async () => {
    const dir = await makeTempDir();
    const customPath = path.join(dir, 'custom.json');
    await fs.writeFile(customPath, JSON.stringify({ ignore: ['**/generated/**'] }));

    const result = await loadConfig(dir, { configPath: 'custom.json' });

    expect(result.filepath).toBe(customPath);
    expect(result.config.ignore).toEqual(['**/generated/**']);
  });
});
