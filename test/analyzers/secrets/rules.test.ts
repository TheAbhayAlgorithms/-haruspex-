import { describe, expect, it } from 'vitest';

import { SECRET_RULES, matchSecretRules } from '../../../src/analyzers/secrets/rules.js';

describe('secret pattern rules', () => {
  it('defines rules for AWS, GitHub, Stripe, Slack, private keys, and JWT', () => {
    const ids = SECRET_RULES.map((rule) => rule.id);
    expect(ids).toEqual([
      'secrets/aws-access-key',
      'secrets/github-token',
      'secrets/stripe-key',
      'secrets/slack-token',
      'secrets/private-key',
      'secrets/jwt',
    ]);
  });

  it('matches safe synthetic secrets for each supported format', () => {
    const awsKey = ['AKIA', 'IOSFODNN7EXAMPLE'].join('');
    const githubToken = ['ghp', '_', 'a'.repeat(36)].join('');
    const stripeKey = ['sk', '_test_', '1234567890abcdef1234'].join('');
    const slackToken = ['xoxb', '-1234567890-abcdef'].join('');
    const privateKey = ['-----BEGIN', ' RSA PRIVATE KEY-----'].join('');
    const jwt = [
      'eyJhbGciOiJIUzI1NiJ9',
      'eyJzdWIiOiIxMjM0NTY3ODkwIn0',
      'dGVzdHNpZ25hdHVyZTEyMw',
    ].join('.');

    expect(matchSecretRules(`AWS=${awsKey}`)[0]?.rule.id).toBe('secrets/aws-access-key');
    expect(matchSecretRules(`GH=${githubToken}`)[0]?.rule.id).toBe('secrets/github-token');
    expect(matchSecretRules(`STRIPE=${stripeKey}`)[0]?.rule.id).toBe('secrets/stripe-key');
    expect(matchSecretRules(`SLACK=${slackToken}`)[0]?.rule.id).toBe('secrets/slack-token');
    expect(matchSecretRules(privateKey)[0]?.rule.id).toBe('secrets/private-key');
    expect(matchSecretRules(`Authorization: Bearer ${jwt}`)[0]?.rule.id).toBe('secrets/jwt');
  });

  it('does not match normal non-secret code lines', () => {
    expect(matchSecretRules('const greeting = "hello world";')).toEqual([]);
    expect(matchSecretRules('export function add(a: number, b: number) { return a + b; }')).toEqual(
      [],
    );
  });
});
