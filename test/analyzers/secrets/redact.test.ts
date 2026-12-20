import { describe, expect, it } from 'vitest';
import { redactSecret } from '../../../src/analyzers/secrets/redact.js';

describe('redactSecret', () => {
  it('masks short, medium, and long secrets without leaking full values', () => {
    expect(redactSecret('short')).toBe('***');
    expect(redactSecret('1234567890')).toBe('12***90');
    expect(redactSecret('FAKE_SECRET_TOKEN_1234567890')).toBe('FAKE***90');
  });
});
