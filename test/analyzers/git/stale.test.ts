import { describe, expect, it } from 'vitest';
import { findStaleFiles } from '../../../src/analyzers/git/stale.js';
import type { FileChurn } from '../../../src/analyzers/git/types.js';
import type { FileEntry } from '../../../src/core/plugin.js';

describe('findStaleFiles', () => {
  it('detects existing files older than staleDays and sorts by age descending', () => {
    const now = new Date('2026-07-01T00:00:00Z');
    const files: FileEntry[] = [
      { path: 'old.ts', absolutePath: '/repo/old.ts', language: 'typescript', size: 10 },
      { path: 'fresh.ts', absolutePath: '/repo/fresh.ts', language: 'typescript', size: 10 },
    ];

    const churn: FileChurn[] = [
      {
        path: 'old.ts',
        commits: 1,
        insertions: 10,
        deletions: 0,
        totalChurn: 10,
        lastModified: '2025-12-01T00:00:00Z',
      },
      {
        path: 'fresh.ts',
        commits: 2,
        insertions: 20,
        deletions: 5,
        totalChurn: 25,
        lastModified: '2026-06-20T00:00:00Z',
      },
      {
        path: 'removed.ts',
        commits: 1,
        insertions: 5,
        deletions: 0,
        totalChurn: 5,
        lastModified: '2024-01-01T00:00:00Z',
      },
    ];

    const stale = findStaleFiles(churn, files, 180, now);
    expect(stale).toHaveLength(1);
    expect(stale[0]?.path).toBe('old.ts');
    expect(stale[0]?.ageDays).toBe(212);
  });
});
