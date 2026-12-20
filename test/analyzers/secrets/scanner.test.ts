import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { scanFilesForSecrets, scanTextForSecrets } from '../../../src/analyzers/secrets/scanner.js';
import type { FileEntry } from '../../../src/core/plugin.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('working-tree secret scanner', () => {
  it('detects pattern secrets and high-entropy tokens while respecting allowlist and filters', () => {
    const awsKey = ['AKIA', 'Z9X8C7V6B5N4M3K2'].join('');
    const ignoredAws = ['AKIA', '1234567890ABCDEF'].join('');
    const entropySecret = '9fK2mP8qR4vW7xZ1bN6cT3yL0aS5dG'; // haruspex-ignore
    const uuid = '550e8400-e29b-41d4-a716-446655440000';

    const content = [
      `const aws = "${awsKey}";`,
      `const allowed = "${ignoredAws}"; // haruspex-ignore`,
      `const id = "${uuid}";`,
      `const customToken = "${entropySecret}";`,
    ].join('\n');

    const matches = scanTextForSecrets('src/config.ts', content);
    expect(matches).toHaveLength(2);
    expect(matches[0]).toMatchObject({
      ruleId: 'secrets/aws-access-key',
      file: 'src/config.ts',
      line: 1,
      location: 'working-tree',
    });
    expect(matches[0]?.redactedValue).not.toContain(awsKey);
    expect(matches[1]).toMatchObject({
      ruleId: 'secrets/high-entropy',
      file: 'src/config.ts',
      line: 4,
      location: 'working-tree',
    });
    expect(matches[1]?.redactedValue).not.toContain(entropySecret);
  });

  it('scans text files and skips binary files', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'haruspex-secrets-scanner-'));
    tempDirs.push(dir);

    const textPath = join(dir, 'env.ts');
    const binaryPath = join(dir, 'blob.bin');
    const stripeKey = ['sk', '_test_', '1234567890abcdef1234'].join('');

    await writeFile(textPath, `export const key = "${stripeKey}";\n`, 'utf8');
    await writeFile(binaryPath, Buffer.from([0, 1, 2, 3, 4, 5]));

    const entries: FileEntry[] = [
      { path: 'env.ts', absolutePath: textPath, language: 'typescript', size: 64 },
      { path: 'blob.bin', absolutePath: binaryPath, language: 'other', size: 6 },
    ];

    const matches = await scanFilesForSecrets(entries);
    expect(matches).toHaveLength(1);
    expect(matches[0]?.ruleId).toBe('secrets/stripe-key');
    expect(matches[0]?.file).toBe('env.ts');
  });
});
