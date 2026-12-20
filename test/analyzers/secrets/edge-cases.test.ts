import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { buildSecretFindings } from '../../../src/analyzers/secrets/findings.js';
import { scanGitHistoryForSecrets } from '../../../src/analyzers/secrets/git-history.js';
import { scanFilesForSecrets } from '../../../src/analyzers/secrets/scanner.js';
import type { FileEntry } from '../../../src/core/plugin.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('secrets analyzer edge cases', () => {
  it('returns empty matches for non-git directories and skips oversized or missing files', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'haruspex-secrets-edge-'));
    tempDirs.push(dir);

    await expect(
      scanGitHistoryForSecrets(dir, { since: '2026-01-01', until: '2026-12-31' }),
    ).resolves.toEqual([]);

    const entries: FileEntry[] = [
      {
        path: 'huge.ts',
        absolutePath: join(dir, 'huge.ts'),
        language: 'typescript',
        size: 5 * 1024 * 1024,
      },
      {
        path: 'missing.ts',
        absolutePath: join(dir, 'missing.ts'),
        language: 'typescript',
        size: 32,
      },
    ];

    await expect(scanFilesForSecrets(entries)).resolves.toEqual([]);
  });

  it('handles git-history secret matches without a commitHash', () => {
    const findings = buildSecretFindings([
      {
        ruleId: 'secrets/jwt',
        ruleName: 'JSON Web Token',
        severity: 'high',
        file: 'src/auth.ts',
        line: 1,
        redactedValue: 'eyJ***123',
        location: 'git-history',
      },
    ]);

    expect(findings[0]?.message).toContain('(unknown)');
    expect(findings[0]?.evidence).toContain('Commit unknown');
  });
});
