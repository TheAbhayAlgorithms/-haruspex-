import type { FileEntry } from '../../core/plugin.js';
import type { TestRatioMetrics } from './types.js';

const CODE_LANGUAGES = new Set(['typescript', 'javascript', 'python', 'go']);

/**
 * Determine whether a repository-relative path represents a test file.
 */
export function isTestFilePath(relPath: string): boolean {
  const lower = relPath.toLowerCase();
  return (
    lower.startsWith('test/') ||
    lower.startsWith('tests/') ||
    lower.includes('/test/') ||
    lower.includes('/tests/') ||
    lower.includes('/__tests__/') ||
    lower.includes('.test.') ||
    lower.includes('.spec.') ||
    lower.endsWith('_test.go') ||
    /(^|\/)test_[^/]+\.py$/.test(lower) ||
    /_test\.py$/.test(lower)
  );
}

/**
 * Calculate the test-to-source file ratio across code files.
 */
export function calculateTestToSourceRatio(files: readonly FileEntry[]): TestRatioMetrics {
  let sourceFiles = 0;
  let testFiles = 0;

  for (const file of files) {
    if (!CODE_LANGUAGES.has(file.language)) {
      continue;
    }
    if (isTestFilePath(file.path)) {
      testFiles += 1;
    } else {
      sourceFiles += 1;
    }
  }

  const fileRatio = sourceFiles > 0 ? Number((testFiles / sourceFiles).toFixed(2)) : 0;
  return {
    sourceFiles,
    testFiles,
    fileRatio,
  };
}
