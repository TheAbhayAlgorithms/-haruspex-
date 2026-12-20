const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX_HASH_PATTERN = /^[0-9a-f]{32,128}$/i;
const SRI_PATTERN = /\bsha(?:256|384|512)-[A-Za-z0-9+/=]{20,}/i;
const URL_CONTEXT_PATTERN = /\b(?:https?|wss?):\/\/[^\s"'`]*$/i;
const DATA_URI_PATTERN = /data:[a-z0-9/+.-]+;base64,/i;
const PLACEHOLDER_TERMS = [
  'example',
  'changeme',
  'placeholder',
  'dummy',
  'replace_me',
  'replace-me',
  'your_api_key',
  'your-api-key',
  'your_token',
  'your-token',
  'xxxxxxxx',
  '00000000',
];

/**
 * Checks whether a candidate token or its surrounding line is a likely false positive.
 */
export function isLikelyFalsePositive(token: string, line: string): boolean {
  const normalizedToken = token.toLowerCase();

  if (UUID_PATTERN.test(token) || HEX_HASH_PATTERN.test(token)) {
    return true;
  }

  if (PLACEHOLDER_TERMS.some((term) => normalizedToken.includes(term))) {
    return true;
  }

  if (DATA_URI_PATTERN.test(line) || SRI_PATTERN.test(line)) {
    return true;
  }

  const tokenIndex = line.indexOf(token);
  if (tokenIndex > 0) {
    const prefix = line.slice(0, tokenIndex);
    if (URL_CONTEXT_PATTERN.test(prefix)) {
      return true;
    }
  }

  return false;
}
