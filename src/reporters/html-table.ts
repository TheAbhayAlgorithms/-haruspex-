import type { RankedFinding } from '../scoring/types.js';

import { escapeHtml, formatLocation } from './utils.js';

/**
 * Renders a self-contained sortable HTML findings table.
 */
export function renderHtmlFindingsTable(rankedFindings: readonly RankedFinding[]): string {
  if (rankedFindings.length === 0) {
    return '<section class="card"><h2>Findings</h2><p class="muted">No active findings detected.</p></section>';
  }

  const rows = rankedFindings
    .map((item) => {
      const { finding } = item;
      const location = formatLocation(finding);
      return (
        '<tr>' +
        `<td data-val="${item.priorityScore}">${item.priorityScore.toFixed(2)}</td>` +
        `<td><span class="badge sev-${finding.severity}">${escapeHtml(finding.severity)}</span></td>` +
        `<td>${escapeHtml(finding.analyzer)}</td>` +
        `<td><code>${escapeHtml(finding.id)}</code></td>` +
        `<td><code>${escapeHtml(location)}</code></td>` +
        `<td>${escapeHtml(finding.effort)}</td>` +
        `<td>${escapeHtml(finding.message)}</td>` +
        '</tr>'
      );
    })
    .join('\n');

  return (
    '<section class="card">\n' +
    '<h2>Findings (Click headers to sort)</h2>\n' +
    '<table id="findings-table" class="sortable-table">\n' +
    '<thead><tr>' +
    '<th data-col="0" data-type="num">Priority</th>' +
    '<th data-col="1" data-type="str">Severity</th>' +
    '<th data-col="2" data-type="str">Analyzer</th>' +
    '<th data-col="3" data-type="str">Rule</th>' +
    '<th data-col="4" data-type="str">Location</th>' +
    '<th data-col="5" data-type="str">Effort</th>' +
    '<th data-col="6" data-type="str">Message</th>' +
    '</tr></thead>\n' +
    `<tbody>\n${rows}\n</tbody>\n` +
    '</table>\n' +
    '</section>'
  );
}

/**
 * Inline vanilla JS snippet enabling client-side sorting on `#findings-table`.
 */
export const HTML_TABLE_SORT_SCRIPT = `<script>
(() => {
  const table = document.getElementById('findings-table');
  if (!table) return;
  const headers = table.querySelectorAll('th[data-col]');
  let sortCol = 0;
  let asc = false;
  headers.forEach((th) => {
    th.style.cursor = 'pointer';
    th.addEventListener('click', () => {
      const col = Number(th.dataset.col);
      const type = th.dataset.type || 'str';
      asc = sortCol === col ? !asc : true;
      sortCol = col;
      const tbody = table.querySelector('tbody');
      if (!tbody) return;
      const rows = Array.from(tbody.querySelectorAll('tr'));
      rows.sort((a, b) => {
        const av = a.children[col]?.getAttribute('data-val') ?? a.children[col]?.textContent ?? '';
        const bv = b.children[col]?.getAttribute('data-val') ?? b.children[col]?.textContent ?? '';
        const cmp = type === 'num' ? Number(av) - Number(bv) : av.localeCompare(bv);
        return asc ? cmp : -cmp;
      });
      rows.forEach((r) => tbody.appendChild(r));
    });
  });
})();
</script>`;
