import ora, { type Ora } from 'ora';

/**
 * Options for configuring {@link ProgressSpinner}.
 */
export interface SpinnerOptions {
  /** Whether spinner output is enabled. Defaults to `Boolean(process.stderr.isTTY)`. */
  enabled?: boolean;
}

/**
 * Thin wrapper around `ora` that gracefully becomes a no-op when disabled or non-TTY.
 */
export class ProgressSpinner {
  private readonly enabled: boolean;
  private instance: Ora | undefined;

  /**
   * Create a new {@link ProgressSpinner}.
   */
  constructor(options: SpinnerOptions = {}) {
    this.enabled = options.enabled ?? Boolean(process.stderr.isTTY);
  }

  /**
   * Start the spinner with an initial message.
   */
  start(text: string): void {
    if (!this.enabled) {
      return;
    }
    this.instance = ora({ text, isEnabled: true }).start();
  }

  /**
   * Update the spinner text while running.
   */
  update(text: string): void {
    if (this.instance) {
      this.instance.text = text;
    }
  }

  /**
   * Mark the spinner as succeeded and stop it.
   */
  succeed(text?: string): void {
    if (this.instance) {
      this.instance.succeed(text);
      this.instance = undefined;
    }
  }

  /**
   * Mark the spinner as failed and stop it.
   */
  fail(text?: string): void {
    if (this.instance) {
      this.instance.fail(text);
      this.instance = undefined;
    }
  }

  /**
   * Stop the spinner without a status symbol.
   */
  stop(): void {
    if (this.instance) {
      this.instance.stop();
      this.instance = undefined;
    }
  }
}
