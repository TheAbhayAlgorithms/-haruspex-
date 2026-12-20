const DEFAULT_MIN_LENGTH = 20;
const DEFAULT_MIN_ENTROPY = 4.3;
const TOKEN_PATTERN = /[A-Za-z0-9+/=_-]+/g;

/**
 * Options for high-entropy token detection.
 */
export interface EntropyOptions {
  minLength?: number;
  minEntropy?: number;
}

/**
 * A high-entropy candidate token found in a line of text.
 */
export interface HighEntropyToken {
  token: string;
  entropy: number;
}

/**
 * Computes the base-2 Shannon entropy (bits per character) of a string.
 */
export function calculateShannonEntropy(value: string): number {
  if (value.length === 0) {
    return 0;
  }

  const counts = new Map<string, number>();
  for (const ch of value) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }

  let entropy = 0;
  const length = value.length;
  for (const count of counts.values()) {
    const probability = count / length;
    entropy -= probability * Math.log2(probability);
  }

  return entropy;
}

/**
 * Extracts candidate tokens from a line whose Shannon entropy meets the threshold.
 */
export function findHighEntropyTokens(
  line: string,
  options: EntropyOptions = {},
): HighEntropyToken[] {
  const minLength = options.minLength ?? DEFAULT_MIN_LENGTH;
  const minEntropy = options.minEntropy ?? DEFAULT_MIN_ENTROPY;
  const results: HighEntropyToken[] = [];

  for (const match of line.matchAll(TOKEN_PATTERN)) {
    const token = match[0];
    if (!token || token.length < minLength) {
      continue;
    }

    const entropy = calculateShannonEntropy(token);
    if (entropy >= minEntropy) {
      results.push({ token, entropy });
    }
  }

  return results;
}
