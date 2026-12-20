import type { HaruspexConfig } from './config-schema.js';
import type { Logger } from './logger.js';
import type { AnalyzerId, Finding } from './types.js';

/**
 * Supported source/config language classification for a walked file.
 */
export type Language =
  'typescript' | 'javascript' | 'python' | 'go' | 'json' | 'yaml' | 'markdown' | 'other';

/**
 * Metadata for a repository file discovered by the file walker.
 */
export interface FileEntry {
  /** Repository-relative POSIX path (e.g. `src/core/engine.ts`). */
  path: string;
  /** Absolute filesystem path. */
  absolutePath: string;
  /** Detected language classification. */
  language: Language;
  /** File size in bytes. */
  size: number;
}

/**
 * Key-value cache abstraction available to analyzers.
 */
export interface CacheStore {
  /** Retrieve a cached value by key, or `undefined` if missing/expired. */
  get<T>(key: string): Promise<T | undefined>;
  /** Store a value in the cache under the given key. */
  set<T>(key: string, value: T, ttlMs?: number): Promise<void>;
}

/**
 * Execution context passed to every analyzer's `run` method.
 */
export interface AnalysisContext {
  /** Absolute path to the repository root being audited. */
  rootDir: string;
  /** Validated Haruspex configuration. */
  config: HaruspexConfig;
  /** Discovered repository files (already filtered by ignore rules). */
  files: readonly FileEntry[];
  /** Shared logger instance. */
  logger: Logger;
  /** Optional on-disk cache store. */
  cache?: CacheStore;
  /** Whether network calls are disabled. */
  offline: boolean;
}

/**
 * Plugin interface that every Haruspex analyzer must implement.
 */
export interface Analyzer {
  /** Unique analyzer identifier (e.g. `'git'`, `'deps'`, `'code'`, `'secrets'`). */
  readonly id: AnalyzerId;
  /** Execute analysis against the provided repository context. */
  run(ctx: AnalysisContext): Promise<Finding[]>;
}

/**
 * Outcome of running a single analyzer, including error isolation metadata.
 */
export interface AnalyzerResult {
  /** Analyzer identifier. */
  id: AnalyzerId;
  /** Findings produced by the analyzer (empty if it failed). */
  findings: Finding[];
  /** Execution duration in milliseconds. */
  durationMs: number;
  /** Error message if the analyzer threw during execution. */
  error?: string;
}
