import { readFile } from 'node:fs/promises';

import type { FileEntry } from '../../core/plugin.js';

import { hasAllowlistComment } from './allowlist.js';
import { findHighEntropyTokens } from './entropy.js';
import { isLikelyFalsePositive } from './filters.js';
import { redactSecret } from './redact.js';
import { matchSecretRules } from './rules.js';
import type { SecretLocation, SecretMatch } from './types.js';

const MAX_SCAN_FILE_BYTES = 1024 * 1024; // 1 MiB

/**
 * Options for scanning a text buffer for secrets.
 */
export interface ScanTextOptions {
  location?: SecretLocation;
  commitHash?: string;
}

/**
 * Scans a single text string line by line for pattern-based and high-entropy secrets.
 */
export function scanTextForSecrets(
  filePath: string,
  content: string,
  options: ScanTextOptions = {},
): SecretMatch[] {
  const location: SecretLocation = options.location ?? 'working-tree';
  const lines = content.split(/\r?\n/);
  const matches: SecretMatch[] = [];

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];
    if (line === undefined || line.length === 0) {
      continue;
    }

    if (hasAllowlistComment(lines, lineIndex)) {
      continue;
    }

    const matchedValues: string[] = [];

    for (const { rule, value } of matchSecretRules(line)) {
      if (isLikelyFalsePositive(value, line)) {
        continue;
      }

      matchedValues.push(value);
      matches.push({
        ruleId: rule.id,
        ruleName: rule.name,
        severity: rule.severity,
        file: filePath,
        line: lineIndex + 1,
        redactedValue: redactSecret(value),
        location,
        ...(options.commitHash ? { commitHash: options.commitHash } : {}),
      });
    }

    for (const { token } of findHighEntropyTokens(line)) {
      const alreadyMatched = matchedValues.some(
        (existing) => existing.includes(token) || token.includes(existing),
      );
      if (alreadyMatched || isLikelyFalsePositive(token, line)) {
        continue;
      }

      matches.push({
        ruleId: 'secrets/high-entropy',
        ruleName: 'High-Entropy Secret',
        severity: 'medium',
        file: filePath,
        line: lineIndex + 1,
        redactedValue: redactSecret(token),
        location,
        ...(options.commitHash ? { commitHash: options.commitHash } : {}),
      });
    }
  }

  return matches;
}

function isBinaryBuffer(buffer: Buffer): boolean {
  const sample = buffer.subarray(0, 1024);
  return sample.includes(0);
}

/**
 * Scans working-tree files for secret matches, skipping binary or oversized files.
 */
export async function scanFilesForSecrets(files: readonly FileEntry[]): Promise<SecretMatch[]> {
  const allMatches: SecretMatch[] = [];

  for (const file of files) {
    if (file.size > MAX_SCAN_FILE_BYTES) {
      continue;
    }

    let buffer: Buffer;
    try {
      buffer = await readFile(file.absolutePath);
    } catch {
      continue;
    }

    if (isBinaryBuffer(buffer)) {
      continue;
    }

    const content = buffer.toString('utf8');
    allMatches.push(...scanTextForSecrets(file.path, content, { location: 'working-tree' }));
  }

  return allMatches;
}
