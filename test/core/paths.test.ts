import { describe, expect, it } from 'vitest';

import { normalizeRepoPath, toPosixPath } from '../../src/core/paths.js';

describe('Windows and POSIX path helpers', () => {
  it('converts backslashes to forward slashes', () => {
    expect(toPosixPath('src\\analyzers\\secrets\\index.ts')).toBe('src/analyzers/secrets/index.ts');
    expect(toPosixPath('src/core/engine.ts')).toBe('src/core/engine.ts');
  });

  it('normalizes repository-relative paths across Windows and POSIX inputs', () => {
    expect(normalizeRepoPath('C:\\repo\\haruspex\\', 'C:\\repo\\haruspex\\src\\app.ts')).toBe(
      'src/app.ts',
    );
    expect(normalizeRepoPath('/workspace/app', '/workspace/app/test/unit.test.ts')).toBe(
      'test/unit.test.ts',
    );
  });
});
