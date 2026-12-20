import { describe, expect, it } from 'vitest';

import {
  calculateShannonEntropy,
  findHighEntropyTokens,
} from '../../../src/analyzers/secrets/entropy.js';

describe('Shannon entropy detector', () => {
  it('computes 0 for empty or single-character strings and higher values for mixed strings', () => {
    expect(calculateShannonEntropy('')).toBe(0);
    expect(calculateShannonEntropy('aaaaaaaaaaaaaaaaaaaa')).toBe(0);
    expect(calculateShannonEntropy('9fK2mP8qR4vW7xZ1bN6cT3yL')).toBeGreaterThan(4.3); // haruspex-ignore
  });

  it('extracts high-entropy tokens while ignoring short or repetitive strings', () => {
    const highEntropy = '9fK2mP8qR4vW7xZ1bN6cT3yL0aS5dG'; // haruspex-ignore
    const line = `const token = "${highEntropy}"; const low = "${'x'.repeat(28)}"; const short = "aB3";`;

    const matches = findHighEntropyTokens(line);
    expect(matches).toHaveLength(1);
    expect(matches[0]?.token).toBe(highEntropy);
    expect(matches[0]?.entropy).toBeGreaterThanOrEqual(4.3);
  });
});
