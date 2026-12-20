import { describe, expect, it } from 'vitest';

import { formatRuleExplanation } from '../../src/cli/commands/explain.js';
import { CliError } from '../../src/cli/errors.js';

describe('explain command', () => {
  it('formats documentation for a known rule ID', () => {
    const text = formatRuleExplanation('secrets/aws-access-key');
    expect(text).toContain('secrets/aws-access-key — AWS Access Key ID');
    expect(text).toContain('Default Severity: critical');
    expect(text).toContain('How to fix:');
  });

  it('throws a helpful CliError for an unknown rule ID', () => {
    expect(() => formatRuleExplanation('unknown/rule')).toThrow(CliError);
  });
});
