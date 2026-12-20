import { describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { HTML_TABLE_SORT_SCRIPT, renderHtmlFindingsTable } from '../../src/reporters/html-table.js';
import { rankFixFirstFindings } from '../../src/scoring/index.js';

describe('HTML sortable findings table', () => {
  it('renders sortable headers, escaped cells, and client-side sort script', () => {
    const findings: Finding[] = [
      {
        id: 'code/high-complexity',
        analyzer: 'code',
        severity: 'high',
        file: 'src/<engine>.ts',
        line: 12,
        message: 'Complex function <main>',
        evidence: 'cc=20',
        fix: 'Refactor',
        effort: 'medium',
      },
    ];
    const ranked = rankFixFirstFindings(findings);
    const html = renderHtmlFindingsTable(ranked);

    expect(html).toContain('id="findings-table"');
    expect(html).toContain('data-col="0" data-type="num"');
    expect(html).toContain('src/&lt;engine&gt;.ts:12');
    expect(html).toContain('Complex function &lt;main&gt;');
    expect(HTML_TABLE_SORT_SCRIPT).toContain('findings-table');
  });

  it('renders an empty state when there are no active findings', () => {
    expect(renderHtmlFindingsTable([])).toContain('No active findings detected.');
  });
});
