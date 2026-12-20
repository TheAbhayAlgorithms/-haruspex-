import { describe, expect, it } from 'vitest';
import { Logger } from '../../src/core/logger.js';

describe('Logger', () => {
  it('defaults to info level and routes messages to stdout and stderr', () => {
    const out: string[] = [];
    const err: string[] = [];
    const log = new Logger({
      color: false,
      stdout: (msg) => out.push(msg),
      stderr: (msg) => err.push(msg),
    });

    expect(log.getLevel()).toBe('info');

    log.debug('hidden debug');
    log.info('hello info');
    log.success('hello ok');
    log.warn('hello warn');
    log.error('hello error');

    expect(out).toEqual(['[info] hello info', '[ok] hello ok']);
    expect(err).toEqual(['[warn] hello warn', '[error] hello error']);
  });

  it('emits debug messages when level is debug', () => {
    const out: string[] = [];
    const log = new Logger({
      level: 'debug',
      color: false,
      stdout: (msg) => out.push(msg),
      stderr: () => undefined,
    });

    log.debug('trace details');
    expect(out).toEqual(['[debug] trace details']);
  });

  it('suppresses all output when level is silent', () => {
    const out: string[] = [];
    const err: string[] = [];
    const log = new Logger({
      level: 'silent',
      color: false,
      stdout: (msg) => out.push(msg),
      stderr: (msg) => err.push(msg),
    });

    log.debug('d');
    log.info('i');
    log.success('s');
    log.warn('w');
    log.error('e');

    expect(out).toEqual([]);
    expect(err).toEqual([]);
  });

  it('allows updating the log level at runtime', () => {
    const err: string[] = [];
    const log = new Logger({
      level: 'error',
      color: false,
      stdout: () => undefined,
      stderr: (msg) => err.push(msg),
    });

    log.warn('ignored');
    expect(err).toEqual([]);

    log.setLevel('warn');
    log.warn('visible');
    expect(err).toEqual(['[warn] visible']);
  });
});
