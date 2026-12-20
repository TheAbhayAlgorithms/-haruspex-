import { describe, expect, it } from 'vitest';

import type { Finding } from '../../src/core/types.js';
import { buildHeatmapCells, renderHtmlHeatmap } from '../../src/reporters/html-heatmap.js';

function makeFinding(file: string, severity: Finding['severity']): Finding {
  return {
    id: `code/${severity}`,
    analyzer: 'code',
    severity,
    file,
    message: 'Sample issue',
    evidence: 'evidence',
    fix: 'fix it',
    effort: 'small',
  };
}

describe('HTML hotspot heatmap', () => {
  it('aggregates risk scores per file sorted descending', () => {
    const cells = buildHeatmapCells([
      makeFinding('src/a.ts', 'low'),
      makeFinding('src/b.ts', 'critical'),
      makeFinding('src/b.ts', 'high'),
    ]);

    expect(cells).toHaveLength(2);
    expect(cells[0]).toMatchObject({
      file: 'src/b.ts',
      findingCount: 2,
      riskScore: 37,
      maxSeverity: 'critical',
    });
    expect(cells[1]?.file).toBe('src/a.ts');
  });

  it('renders HTML treemap cells and handles empty findings', () => {
    expect(renderHtmlHeatmap([])).toContain('No file hotspots detected.');
    const html = renderHtmlHeatmap([makeFinding('src/<unsafe>.ts', 'high')]);
    expect(html).toContain('heatmap-grid');
    expect(html).toContain('src/&lt;unsafe&gt;.ts');
  });
});
