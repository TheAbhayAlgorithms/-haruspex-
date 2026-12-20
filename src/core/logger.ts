import chalk from 'chalk';

/**
 * Supported log verbosity levels in increasing order of detail.
 */
export type LogLevel = 'silent' | 'error' | 'warn' | 'info' | 'debug';

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  silent: 0,
  error: 1,
  warn: 2,
  info: 3,
  debug: 4,
};

/**
 * Options for configuring a {@link Logger} instance.
 */
export interface LoggerOptions {
  /** Minimum log level to emit. Defaults to `'info'`. */
  level?: LogLevel;
  /** Whether to include ANSI colors. Defaults to `true`. */
  color?: boolean;
  /** Custom writer for standard output messages. */
  stdout?: (message: string) => void;
  /** Custom writer for warning and error messages. */
  stderr?: (message: string) => void;
}

/**
 * Structured terminal logger supporting verbosity levels and testable output streams.
 */
export class Logger {
  private level: LogLevel;
  private readonly color: boolean;
  private readonly writeOut: (message: string) => void;
  private readonly writeErr: (message: string) => void;

  /**
   * Create a new Logger instance.
   */
  constructor(options: LoggerOptions = {}) {
    this.level = options.level ?? 'info';
    this.color = options.color ?? true;
    this.writeOut = options.stdout ?? ((msg: string) => process.stdout.write(`${msg}\n`));
    this.writeErr = options.stderr ?? ((msg: string) => process.stderr.write(`${msg}\n`));
  }

  /**
   * Update the active log level at runtime.
   */
  setLevel(level: LogLevel): void {
    this.level = level;
  }

  /**
   * Get the current active log level.
   */
  getLevel(): LogLevel {
    return this.level;
  }

  /**
   * Emit a debug message when level is `'debug'`.
   */
  debug(message: string): void {
    if (!this.shouldLog('debug')) {
      return;
    }
    const prefix = this.color ? chalk.gray('[debug]') : '[debug]';
    this.writeOut(`${prefix} ${message}`);
  }

  /**
   * Emit an informational message when level is `'info'` or higher.
   */
  info(message: string): void {
    if (!this.shouldLog('info')) {
      return;
    }
    const prefix = this.color ? chalk.cyan('[info]') : '[info]';
    this.writeOut(`${prefix} ${message}`);
  }

  /**
   * Emit a success message when level is `'info'` or higher.
   */
  success(message: string): void {
    if (!this.shouldLog('info')) {
      return;
    }
    const prefix = this.color ? chalk.green('[ok]') : '[ok]';
    this.writeOut(`${prefix} ${message}`);
  }

  /**
   * Emit a warning message when level is `'warn'` or higher.
   */
  warn(message: string): void {
    if (!this.shouldLog('warn')) {
      return;
    }
    const prefix = this.color ? chalk.yellow('[warn]') : '[warn]';
    this.writeErr(`${prefix} ${message}`);
  }

  /**
   * Emit an error message when level is `'error'` or higher.
   */
  error(message: string): void {
    if (!this.shouldLog('error')) {
      return;
    }
    const prefix = this.color ? chalk.red('[error]') : '[error]';
    this.writeErr(`${prefix} ${message}`);
  }

  private shouldLog(target: LogLevel): boolean {
    return LOG_LEVEL_PRIORITY[this.level] >= LOG_LEVEL_PRIORITY[target];
  }
}

/**
 * Default shared logger instance.
 */
export const logger = new Logger();
