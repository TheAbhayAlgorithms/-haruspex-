import { cosmiconfig } from 'cosmiconfig';
import path from 'node:path';
import { HaruspexConfigSchema, type HaruspexConfig } from './config-schema.js';

/**
 * Options for loading Haruspex configuration.
 */
export interface LoadConfigOptions {
  /** Explicit path to a configuration file, bypassing directory search. */
  configPath?: string;
  /** Partial overrides (e.g. from CLI flags) merged on top of loaded config. */
  overrides?: Partial<HaruspexConfig>;
}

/**
 * Result returned by {@link loadConfig}.
 */
export interface LoadedConfig {
  /** Validated configuration with defaults applied. */
  config: HaruspexConfig;
  /** Path to the discovered configuration file, if any. */
  filepath?: string;
}

/**
 * Load and validate Haruspex configuration from `rootDir` using cosmiconfig.
 */
export async function loadConfig(
  rootDir: string,
  options: LoadConfigOptions = {},
): Promise<LoadedConfig> {
  const explorer = cosmiconfig('haruspex');
  const result = options.configPath
    ? await explorer.load(path.resolve(rootDir, options.configPath))
    : await explorer.search(rootDir);

  const rawConfig: Record<string, unknown> =
    result !== null && typeof result.config === 'object' && result.config !== null
      ? (result.config as Record<string, unknown>)
      : {};

  const merged = mergeOverrides(rawConfig, options.overrides);
  const config = HaruspexConfigSchema.parse(merged);

  return {
    config,
    filepath: result?.filepath,
  };
}

function mergeOverrides(
  base: Record<string, unknown>,
  overrides?: Partial<HaruspexConfig>,
): Record<string, unknown> {
  if (!overrides) {
    return base;
  }

  const merged: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) {
      continue;
    }
    const existing = merged[key];
    if (isPlainObject(existing) && isPlainObject(value)) {
      merged[key] = { ...existing, ...value };
    } else {
      merged[key] = value;
    }
  }
  return merged;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
