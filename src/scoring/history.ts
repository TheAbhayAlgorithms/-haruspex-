import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Finding } from '../core/types.js';

import { createBaselineFingerprint } from './baseline.js';
import type { HealthScoreReport, HistoryFile, HistorySnapshot } from './types.js';

export const DEFAULT_HISTORY_RELATIVE_PATH = '.haruspex/history.json';
const DEFAULT_MAX_SNAPSHOTS = 100;

/**
 * Resolves the history file path for a repository root.
 */
export function resolveHistoryPath(
  rootDir: string,
  historyPath = DEFAULT_HISTORY_RELATIVE_PATH,
): string {
  return path.isAbsolute(historyPath) ? historyPath : path.join(rootDir, historyPath);
}

/**
 * Creates a {@link HistorySnapshot} from a health score report and active findings.
 */
export function createHistorySnapshot(
  report: HealthScoreReport,
  findings: readonly Finding[],
  options: { timestamp?: string; commitHash?: string } = {},
): HistorySnapshot {
  const fingerprints = Array.from(
    new Set(findings.map((finding) => createBaselineFingerprint(finding))),
  );

  return {
    timestamp: options.timestamp ?? new Date().toISOString(),
    ...(options.commitHash ? { commitHash: options.commitHash } : {}),
    overallScore: report.overallScore,
    categoryScores: {
      git: report.categories.git.score,
      deps: report.categories.deps.score,
      code: report.categories.code.score,
      secrets: report.categories.secrets.score,
    },
    totalFindings: report.totalFindings,
    countsBySeverity: { ...report.countsBySeverity },
    fingerprints,
  };
}

/**
 * Loads snapshot history from `.haruspex/history.json`, returning an empty
 * history file if missing or invalid.
 */
export async function loadHistory(
  rootDir: string,
  historyPath = DEFAULT_HISTORY_RELATIVE_PATH,
): Promise<HistoryFile> {
  const fullPath = resolveHistoryPath(rootDir, historyPath);
  try {
    const raw = await readFile(fullPath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<HistoryFile>;
    if (parsed.version !== 1 || !Array.isArray(parsed.snapshots)) {
      return { version: 1, snapshots: [] };
    }
    return parsed as HistoryFile;
  } catch {
    return { version: 1, snapshots: [] };
  }
}

/**
 * Appends a new snapshot to `.haruspex/history.json` and trims old entries beyond `maxSnapshots`.
 */
export async function appendSnapshot(
  rootDir: string,
  snapshot: HistorySnapshot,
  options: { historyPath?: string; maxSnapshots?: number } = {},
): Promise<HistoryFile> {
  const historyPath = options.historyPath ?? DEFAULT_HISTORY_RELATIVE_PATH;
  const maxSnapshots = options.maxSnapshots ?? DEFAULT_MAX_SNAPSHOTS;
  const fullPath = resolveHistoryPath(rootDir, historyPath);

  const existing = await loadHistory(rootDir, historyPath);
  const snapshots = [...existing.snapshots, snapshot];
  const trimmed = maxSnapshots > 0 ? snapshots.slice(-maxSnapshots) : snapshots;

  const updated: HistoryFile = {
    version: 1,
    snapshots: trimmed,
  };

  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, `${JSON.stringify(updated, null, 2)}\n`, 'utf8');
  return updated;
}
