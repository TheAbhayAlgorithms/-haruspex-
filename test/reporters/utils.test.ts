import { describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import {
  escapeHtml,
  escapeMarkdownCell,
  formatDelta,
  formatLocation,
  groupFindingsBySeverity,
} from '../../src/reporters/utils.js';

function makeFinding(severity: Finding['severity'], file?: string, line?: number): Finding {
  return {
    id: `code/${severity}`,
    analyzer: 'code',
    severity,
    ...(file ? { file } : {}),
    ...(line !== undefined ? { line } : {}),
    message: 'Sample',
    evidence: 'evidence',
    fix: 'fix',
    effort: 'small',
  };
}

describe('reporter utils', () => {
  it('groups findings by severity and formats locations and deltas', () => {
    const grouped = groupFindingsBySeverity([
      makeFinding('low', 'src/a.ts', 5),
      makeFinding('critical', 'src/b.ts'),
      makeFinding('critical'),
    ]);

    expect(grouped.critical).toHaveLength(2);
    expect(grouped.low).toHaveLength(1);
    expect(grouped.high).toEqual([]);

    expect(formatLocation({ file: 'src/a.ts', line: 5 })).toBe('src/a.ts:5');
    expect(formatLocation({ file: 'src/b.ts' })).toBe('src/b.ts');
    expect(formatLocation({})).toBe('-');

    expect(formatDelta(4.5)).toBe('+4.5');
    expect(formatDelta(-3)).toBe('-3');
    expect(formatDelta(0)).toBe('0');
  });

  it('escapes HTML and Markdown table cells safely', () => {
    expect(escapeHtml(`<script>"alert('x')" &</script>`)).toBe(
      '&lt;script&gt;&quot;alert(&#39;x&#39;)&quot; &amp;&lt;/script&gt;',
    );
    expect(escapeMarkdownCell('a | b\nc')).toBe('a \\| b c');
  });
});
