import { describe, expect, it } from 'vitest';
import { buildFileGitFindings } from '../../../src/analyzers/git/findings-files.js';

describe('buildFileGitFindings', () => {
  it('emits shallow-clone, hotspot, and stale-file findings with appropriate severities', () => {
    const findings = buildFileGitFindings({
      isShallow: true,
      hotspots: [
        { path: 'src/hot.ts', commits: 20, totalChurn: 500, complexity: 8, score: 160 },
        { path: 'src/warm.ts', commits: 6, totalChurn: 80, complexity: 5, score: 30 },
        { path: 'src/cool.ts', commits: 2, totalChurn: 10, complexity: 2, score: 4 },
      ],
      staleFiles: [{ path: 'src/legacy.ts', lastModified: '2025-01-01T00:00:00Z', ageDays: 300 }],
    });

    expect(findings.map((f) => ({ id: f.id, severity: f.severity, file: f.file }))).toEqual([
      { id: 'git/shallow-clone', severity: 'info', file: undefined },
      { id: 'git/hotspot', severity: 'high', file: 'src/hot.ts' },
      { id: 'git/hotspot', severity: 'medium', file: 'src/warm.ts' },
      { id: 'git/stale-file', severity: 'low', file: 'src/legacy.ts' },
    ]);
  });
});
