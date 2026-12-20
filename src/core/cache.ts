import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { CacheStore } from './plugin.js';

interface CacheEnvelope<T> {
  expiresAt: number | null;
  value: T;
}

/**
 * Options for configuring {@link DiskCache}.
 */
export interface DiskCacheOptions {
  /** Directory where cache entry files are stored. */
  dir: string;
  /** Default time-to-live in milliseconds (`0` disables expiration). */
  defaultTtlMs?: number;
  /** Whether caching is enabled. When `false`, reads miss and writes are no-ops. */
  enabled?: boolean;
}

/**
 * Compute a SHA-256 hex digest of string or binary content.
 */
export function hashContent(content: string | Buffer): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Compute a SHA-256 hex digest of a file's contents.
 */
export async function hashFile(filePath: string): Promise<string> {
  const data = await fs.readFile(filePath);
  return hashContent(data);
}

/**
 * Persistent JSON-backed on-disk cache keyed by arbitrary strings or file hashes.
 */
export class DiskCache implements CacheStore {
  private readonly dir: string;
  private readonly defaultTtlMs: number;
  private readonly enabled: boolean;

  /**
   * Create a new {@link DiskCache}.
   */
  constructor(options: DiskCacheOptions) {
    this.dir = options.dir;
    this.defaultTtlMs = options.defaultTtlMs ?? 86_400_000;
    this.enabled = options.enabled ?? true;
  }

  /**
   * Retrieve a cached value by key, returning `undefined` on miss, corruption, or expiry.
   */
  async get<T>(key: string): Promise<T | undefined> {
    if (!this.enabled) {
      return undefined;
    }

    const entryPath = this.entryPath(key);
    try {
      const raw = await fs.readFile(entryPath, 'utf8');
      const parsed = JSON.parse(raw) as CacheEnvelope<T>;
      if (parsed.expiresAt !== null && Date.now() > parsed.expiresAt) {
        await fs.rm(entryPath, { force: true });
        return undefined;
      }
      return parsed.value;
    } catch {
      return undefined;
    }
  }

  /**
   * Store a value in the cache under `key`.
   */
  async set<T>(key: string, value: T, ttlMs?: number): Promise<void> {
    if (!this.enabled) {
      return;
    }

    const effectiveTtl = ttlMs ?? this.defaultTtlMs;
    const envelope: CacheEnvelope<T> = {
      expiresAt: effectiveTtl > 0 ? Date.now() + effectiveTtl : null,
      value,
    };

    await fs.mkdir(this.dir, { recursive: true });
    await fs.writeFile(this.entryPath(key), JSON.stringify(envelope), 'utf8');
  }

  /**
   * Retrieve a cached value keyed by namespace and file content hash.
   */
  async getByFileHash<T>(namespace: string, fileHash: string): Promise<T | undefined> {
    return this.get<T>(`${namespace}:${fileHash}`);
  }

  /**
   * Store a value keyed by namespace and file content hash.
   */
  async setByFileHash<T>(
    namespace: string,
    fileHash: string,
    value: T,
    ttlMs?: number,
  ): Promise<void> {
    return this.set<T>(`${namespace}:${fileHash}`, value, ttlMs);
  }

  /**
   * Remove all entries from the cache directory.
   */
  async clear(): Promise<void> {
    await fs.rm(this.dir, { recursive: true, force: true });
  }

  private entryPath(key: string): string {
    return path.join(this.dir, `${hashContent(key)}.json`);
  }
}
