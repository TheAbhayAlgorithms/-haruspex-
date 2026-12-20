import { describe, expect, it } from 'vitest';
import { ProgressSpinner } from '../../src/core/spinner.js';

describe('ProgressSpinner', () => {
  it('behaves as a safe no-op when disabled', () => {
    const spinner = new ProgressSpinner({ enabled: false });

    expect(() => {
      spinner.start('Scanning...');
      spinner.update('Still scanning...');
      spinner.succeed('Done');
      spinner.fail('Failed');
      spinner.stop();
    }).not.toThrow();
  });

  it('can start, update, and stop when enabled', () => {
    const spinner = new ProgressSpinner({ enabled: true });

    expect(() => {
      spinner.start('Working');
      spinner.update('Almost done');
      spinner.stop();
    }).not.toThrow();
  });
});
