import type { Finding } from '../../core/types.js';
import type { HotspotEntry, StaleFileInfo } from './types.js';

const HOTSPOT_MIN_SCORE = 25;
const HOTSPOT_HIGH_SCORE = 100;
const MAX_HOTSPOT_FINDINGS = 10;
const MAX_STALE_FINDINGS = 15;

/**
 * Convert shallow-clone, hotspot, and stale-file metrics into ranked {@link Finding}s.
 */
export function buildFileGitFindings(params: {
  isShallow: boolean;
  hotspots: readonly HotspotEntry[];
  staleFiles: readonly StaleFileInfo[];
}): Finding[] {
  const findings: Finding[] = [];

  if (params.isShallow) {
    findings.push({
      id: 'git/shallow-clone',
      analyzer: 'git',
      severity: 'info',
      message: 'Repository is a shallow clone; git history metrics may be incomplete',
      evidence: 'git rev-parse --is-shallow-repository returned true',
      fix: 'Fetch full history with `git fetch --unshallow` for accurate churn and bus-factor analysis',
      effort: 'trivial',
    });
  }

  for (const hotspot of params.hotspots.slice(0, MAX_HOTSPOT_FINDINGS)) {
    if (hotspot.score < HOTSPOT_MIN_SCORE) {
      continue;
    }
    findings.push({
      id: 'git/hotspot',
      analyzer: 'git',
      severity: hotspot.score >= HOTSPOT_HIGH_SCORE ? 'high' : 'medium',
      file: hotspot.path,
      message: `High-churn complexity hotspot (score ${hotspot.score})`,
      evidence: `${hotspot.commits} commits (${hotspot.totalChurn} lines churned) x complexity ${hotspot.complexity}`,
      fix: 'Refactor complex branches into smaller, well-tested modules to stabilize this file',
      effort: 'medium',
    });
  }

  for (const stale of params.staleFiles.slice(0, MAX_STALE_FINDINGS)) {
    findings.push({
      id: 'git/stale-file',
      analyzer: 'git',
      severity: 'low',
      file: stale.path,
      message: `File has not been modified in ${stale.ageDays} days`,
      evidence: `Last modified on ${stale.lastModified}`,
      fix: 'Verify whether this file is still needed or can be archived/removed',
      effort: 'small',
    });
  }

  return findings;
}
