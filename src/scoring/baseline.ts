import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Finding } from '../core/types.js';

import type { BaselineEntry, BaselineFile, BaselineFilterResult } from './types.js';

export const DEFAULT_BASELINE_RELATIVE_PATH = '.haruspex/baseline.json';

/**
 * Generates a stable fingerprint for a {@link Finding} so legacy issues can be
 * matched reliably across baseline runs.
 */
export function createBaselineFingerprint(finding: Finding): string {
  const payload = `${finding.analyzer}|${finding.id}|${finding.file ?? ''}|${finding.message}`;
  return createHash('sha256').update(payload).digest('hex').slice(0, 16);
}

/**
 * Builds a {@link BaselineFile} payload from a list of findings.
 */
export function createBaselineFile(
  findings: readonly Finding[],
  createdAt = new Date().toISOString(),
): BaselineFile {
  const seen = new Set<string>();
  const entries: BaselineEntry[] = [];

  for (const finding of findings) {
    const fingerprint = createBaselineFingerprint(finding);
    if (seen.has(fingerprint)) {
      continue;
    }
    seen.add(fingerprint);
    entries.push({
      fingerprint,
      id: finding.id,
      analyzer: finding.analyzer,
      severity: finding.severity,
      ...(finding.file !== undefined ? { file: finding.file } : {}),
      ...(finding.line !== undefined ? { line: finding.line } : {}),
      message: finding.message,
    });
  }

  return {
    version: 1,
    createdAt,
    entries,
  };
}

/**
 * Resolves the baseline file path for a repository root.
 */
export function resolveBaselinePath(
  rootDir: string,
  baselinePath = DEFAULT_BASELINE_RELATIVE_PATH,
): string {
  return path.isAbsolute(baselinePath) ? baselinePath : path.join(rootDir, baselinePath);
}

/**
 * Loads a baseline file from disk, returning `undefined` if it does not exist.
 */
export async function loadBaseline(
  rootDir: string,
  baselinePath = DEFAULT_BASELINE_RELATIVE_PATH,
): Promise<BaselineFile | undefined> {
  const fullPath = resolveBaselinePath(rootDir, baselinePath);
  try {
    const raw = await readFile(fullPath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<BaselineFile>;
    if (parsed.version !== 1 || !Array.isArray(parsed.entries)) {
      return undefined;
    }
    return parsed as BaselineFile;
  } catch {
    return undefined;
  }
}

/**
 * Persists a baseline file to disk, creating parent directories if needed.
 */
export async function saveBaseline(
  rootDir: string,
  baseline: BaselineFile,
  baselinePath = DEFAULT_BASELINE_RELATIVE_PATH,
): Promise<string> {
  const fullPath = resolveBaselinePath(rootDir, baselinePath);
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, `${JSON.stringify(baseline, null, 2)}\n`, 'utf8');
  return fullPath;
}

/**
 * Splits findings into active and baseline-suppressed lists.
 */
export function applyBaseline(
  findings: readonly Finding[],
  baseline: BaselineFile | undefined,
): BaselineFilterResult {
  if (!baseline || baseline.entries.length === 0) {
    return {
      activeFindings: [...findings],
      suppressedFindings: [],
    };
  }

  const suppressedFingerprints = new Set(baseline.entries.map((entry) => entry.fingerprint));
  const activeFindings: Finding[] = [];
  const suppressedFindings: Finding[] = [];

  for (const finding of findings) {
    const fingerprint = createBaselineFingerprint(finding);
    if (suppressedFingerprints.has(fingerprint)) {
      suppressedFindings.push(finding);
    } else {
      activeFindings.push(finding);
    }
  }

  return {
    activeFindings,
    suppressedFindings,
  };
}
