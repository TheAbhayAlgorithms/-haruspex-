import { describe, expect, it } from 'vitest';

import { buildSecretFindings } from '../../../src/analyzers/secrets/findings.js';
import type { SecretMatch } from '../../../src/analyzers/secrets/types.js';

describe('buildSecretFindings', () => {
  it('maps working-tree and git-history matches to findings with redacted evidence only', () => {
    const matches: SecretMatch[] = [
      {
        ruleId: 'secrets/aws-access-key',
        ruleName: 'AWS Access Key ID',
        severity: 'critical',
        file: 'src/config.ts',
        line: 12,
        redactedValue: 'AKIA****K3M2',
        location: 'working-tree',
      },
      {
        ruleId: 'secrets/github-token',
        ruleName: 'GitHub Personal Access Token',
        severity: 'critical',
        file: 'src/auth.ts',
        line: 4,
        redactedValue: 'ghp_****zzzz',
        location: 'git-history',
        commitHash: '1234567890abcdef1234567890abcdef12345678',
      },
    ];

    const findings = buildSecretFindings(matches);
    expect(findings).toHaveLength(2);
    expect(findings[0]).toMatchObject({
      id: 'secrets/aws-access-key',
      analyzer: 'secrets',
      severity: 'critical',
      file: 'src/config.ts',
      line: 12,
      effort: 'small',
    });
    expect(findings[0]?.evidence).toContain('AKIA****K3M2');

    expect(findings[1]).toMatchObject({
      id: 'secrets/github-token',
      analyzer: 'secrets',
      severity: 'critical',
      file: 'src/auth.ts',
      line: 4,
      effort: 'medium',
    });
    expect(findings[1]?.message).toContain('1234567');
    expect(findings[1]?.evidence).toContain('ghp_****zzzz');
  });
});
