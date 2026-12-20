import { describe, expect, it } from 'vitest';

import { isLikelyFalsePositive } from '../../../src/analyzers/secrets/filters.js';

describe('isLikelyFalsePositive', () => {
  it('filters UUIDs, hex hashes, placeholder values, URLs, and SRI/data URIs', () => {
    expect(isLikelyFalsePositive('550e8400-e29b-41d4-a716-446655440000', 'const id = "...";')).toBe(
      true,
    );
    expect(isLikelyFalsePositive('a'.repeat(64), 'const sha256 = "...";')).toBe(true);
    expect(
      isLikelyFalsePositive('my_example_api_key_value', 'API_KEY=my_example_api_key_value'),
    ).toBe(true);
    expect(
      isLikelyFalsePositive(
        'AbCdEfGhIjKlMnOpQrStUvWxYz', // haruspex-ignore
        'const url = "https://cdn.example.com/assets/AbCdEfGhIjKlMnOpQrStUvWxYz";', // haruspex-ignore
      ),
    ).toBe(true);
    expect(
      isLikelyFalsePositive(
        'AbCdEfGhIjKlMnOpQrStUvWxYz', // haruspex-ignore
        'integrity="sha512-AbCdEfGhIjKlMnOpQrStUvWxYz"', // haruspex-ignore
      ),
    ).toBe(true);
  });

  it('does not filter realistic high-entropy secret values', () => {
    const token = '9fK2mP8qR4vW7xZ1bN6cT3yL0aS5dG'; // haruspex-ignore
    expect(isLikelyFalsePositive(token, `const apiSecret = "${token}";`)).toBe(false);
  });
});
