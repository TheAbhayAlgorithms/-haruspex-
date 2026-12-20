import type { CacheStore } from '../../core/plugin.js';

/**
 * Minimal npm registry metadata extracted for a package.
 */
export interface NpmPackageMetadata {
  name: string;
  latestVersion?: string;
  license?: string;
  deprecated?: string;
}

/**
 * Options for configuring {@link NpmRegistryClient}.
 */
export interface NpmRegistryOptions {
  cache?: CacheStore;
  offline?: boolean;
  registryUrl?: string;
  maxRetries?: number;
  retryDelayMs?: number;
  fetchFn?: typeof fetch;
}

interface RawNpmManifest {
  'dist-tags'?: { latest?: unknown };
  versions?: Record<string, { license?: unknown; deprecated?: unknown }>;
  license?: unknown;
}

/**
 * Client for querying the npm registry with on-disk caching, retries, and `--offline` support.
 */
export class NpmRegistryClient {
  private readonly cache?: CacheStore;
  private readonly offline: boolean;
  private readonly registryUrl: string;
  private readonly maxRetries: number;
  private readonly retryDelayMs: number;
  private readonly fetchFn: typeof fetch;

  /**
   * Create a new {@link NpmRegistryClient}.
   */
  constructor(options: NpmRegistryOptions = {}) {
    this.cache = options.cache;
    this.offline = options.offline ?? false;
    this.registryUrl = (options.registryUrl ?? 'https://registry.npmjs.org').replace(/\/+$/, '');
    this.maxRetries = options.maxRetries ?? 2;
    this.retryDelayMs = options.retryDelayMs ?? 150;
    this.fetchFn = options.fetchFn ?? fetch;
  }

  /**
   * Fetch metadata for an npm package, returning `undefined` on offline miss or failure.
   */
  async getPackageMetadata(name: string): Promise<NpmPackageMetadata | undefined> {
    const cacheKey = `npm-registry:${name}`;
    const cached = await this.cache?.get<NpmPackageMetadata>(cacheKey);
    if (cached) {
      return cached;
    }

    if (this.offline) {
      return undefined;
    }

    const encoded = name.startsWith('@')
      ? `@${encodeURIComponent(name.slice(1))}`
      : encodeURIComponent(name);
    const url = `${this.registryUrl}/${encoded}`;

    const raw = await this.fetchWithRetry(url);
    if (!raw) {
      return undefined;
    }

    const latestVersion =
      typeof raw['dist-tags']?.latest === 'string' ? raw['dist-tags'].latest : undefined;
    const latestMeta = latestVersion ? raw.versions?.[latestVersion] : undefined;

    const license = extractLicense(latestMeta?.license ?? raw.license);
    const deprecated =
      typeof latestMeta?.deprecated === 'string' ? latestMeta.deprecated : undefined;

    const metadata: NpmPackageMetadata = {
      name,
      latestVersion,
      license,
      deprecated,
    };

    await this.cache?.set(cacheKey, metadata);
    return metadata;
  }

  private async fetchWithRetry(url: string): Promise<RawNpmManifest | undefined> {
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const res = await this.fetchFn(url, {
          headers: { Accept: 'application/vnd.npm.install-v1+json, application/json' },
        });
        if (res.status === 404) {
          return undefined;
        }
        if (res.ok) {
          return (await res.json()) as RawNpmManifest;
        }
        if (res.status < 500 && res.status !== 429) {
          return undefined;
        }
      } catch {
        // Retry transient network errors
      }

      if (attempt < this.maxRetries && this.retryDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, this.retryDelayMs * (attempt + 1)));
      }
    }
    return undefined;
  }
}

function extractLicense(value: unknown): string | undefined {
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'object' && value !== null && 'type' in value) {
    const typeVal = (value as { type?: unknown }).type;
    return typeof typeVal === 'string' ? typeVal : undefined;
  }
  return undefined;
}
