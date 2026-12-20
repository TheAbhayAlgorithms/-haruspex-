const ALLOWLIST_MARKER = /\bharuspex-ignore(?:-next-line)?\b/i;
const COMMENT_LINE = /^\s*(?:\/\/|#|\/\*|\*|<!--)/;

/**
 * Checks whether a line is allowlisted via an inline `haruspex-ignore` comment
 * or a `haruspex-ignore` comment on the immediately preceding line.
 */
export function hasAllowlistComment(lines: readonly string[], lineIndex: number): boolean {
  const currentLine = lines[lineIndex];
  if (currentLine !== undefined && ALLOWLIST_MARKER.test(currentLine)) {
    return true;
  }

  if (lineIndex > 0) {
    const previousLine = lines[lineIndex - 1];
    if (
      previousLine !== undefined &&
      COMMENT_LINE.test(previousLine) &&
      ALLOWLIST_MARKER.test(previousLine)
    ) {
      return true;
    }
  }

  return false;
}
