import { describe, expect, it } from 'vitest';

import { hasAllowlistComment } from '../../../src/analyzers/secrets/allowlist.js';

describe('hasAllowlistComment', () => {
  it('detects inline haruspex-ignore comments', () => {
    const lines = ['const key = "fake-secret"; // haruspex-ignore'];
    expect(hasAllowlistComment(lines, 0)).toBe(true);
  });

  it('detects haruspex-ignore on the immediately preceding comment line', () => {
    const lines = [
      '# haruspex-ignore-next-line',
      'API_KEY=fake-secret-value',
      'OTHER_KEY=another-value',
    ];
    expect(hasAllowlistComment(lines, 1)).toBe(true);
    expect(hasAllowlistComment(lines, 2)).toBe(false);
  });

  it('does not treat non-comment occurrences on the previous line as an allowlist', () => {
    const lines = ['const label = "haruspex-ignore";', 'const key = "real-secret";'];
    expect(hasAllowlistComment(lines, 1)).toBe(false);
  });
});
