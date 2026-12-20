import { describe, expect, it } from 'vitest';
import {
  calculateTestToSourceRatio,
  isTestFilePath,
} from '../../../src/analyzers/code/test-ratio.js';
import type { FileEntry } from '../../../src/core/plugin.js';

describe('calculateTestToSourceRatio', () => {
  it('classifies test vs source files and computes fileRatio', () => {
    expect(isTestFilePath('test/core/engine.test.ts')).toBe(true);
    expect(isTestFilePath('src/app.spec.ts')).toBe(true);
    expect(isTestFilePath('pkg/handler_test.go')).toBe(true);
    expect(isTestFilePath('src/core/engine.ts')).toBe(false);

    const files: FileEntry[] = [
      { path: 'src/a.ts', absolutePath: '/r/src/a.ts', language: 'typescript', size: 10 },
      { path: 'src/b.ts', absolutePath: '/r/src/b.ts', language: 'typescript', size: 10 },
      {
        path: 'test/a.test.ts',
        absolutePath: '/r/test/a.test.ts',
        language: 'typescript',
        size: 10,
      },
      { path: 'README.md', absolutePath: '/r/README.md', language: 'markdown', size: 10 },
    ];

    expect(calculateTestToSourceRatio(files)).toEqual({
      sourceFiles: 2,
      testFiles: 1,
      fileRatio: 0.5,
    });
  });
});
