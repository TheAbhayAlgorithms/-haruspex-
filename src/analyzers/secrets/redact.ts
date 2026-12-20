/**
 * Redact a secret value so only minimal prefix/suffix characters remain visible in evidence.
 */
export function redactSecret(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length <= 8) {
    return '***';
  }
  if (trimmed.length <= 14) {
    return `${trimmed.slice(0, 2)}***${trimmed.slice(-2)}`;
  }
  return `${trimmed.slice(0, 4)}***${trimmed.slice(-2)}`;
}
