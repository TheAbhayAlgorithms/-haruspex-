import type { CacheStore } from '../../core/plugin.js';
import type { Severity } from '../../core/types.js';
import type { Ecosystem, VulnerabilityInfo } from './types.js';

/**
 * Package query tuple for {@link OsvClient.queryBatch}.
 */
export interface OsvPackageQuery {
  name: string;
  version: string;
  ecosystem: Ecosystem;
}

/**
 * Options for configuring {@link OsvClient}.
 */
export interface OsvClientOptions {
  cache?: CacheStore;
  offline?: boolean;
  apiUrl?: string;
  fetchFn?: typeof fetch;
}

interface RawOsvBatchResponse {
  results?: Array<{
    vulns?: Array<{ id?: string }>;
  }>;
}

interface RawOsvVuln {
  id?: string;
  summary?: string;
  details?: string;
  aliases?: string[];
  database_specific?: { severity?: string };
  severity?: Array<{ type?: string; score?: string }>;
  affected?: Array<{
    ranges?: Array<{
      events?: Array<{ fixed?: string }>;
    }>;
  }>;
}

/**
 * Client for OSV.dev batch vulnerability lookups with on-disk caching and `--offline` support.
 */
export class OsvClient {
  private readonly cache?: CacheStore;
  private readonly offline: boolean;
  private readonly apiUrl: string;
  private readonly fetchFn: typeof fetch;

  /**
   * Create a new {@link OsvClient}.
   */
  constructor(options: OsvClientOptions = {}) {
    this.cache = options.cache;
    this.offline = options.offline ?? false;
    this.apiUrl = (options.apiUrl ?? 'https://api.osv.dev/v1').replace(/\/+$/, '');
    this.fetchFn = options.fetchFn ?? fetch;
  }

  /**
   * Query OSV.dev in batch for vulnerabilities affecting the given packages.
   */
  async queryBatch(packages: readonly OsvPackageQuery[]): Promise<VulnerabilityInfo[]> {
    if (packages.length === 0) {
      return [];
    }

    const results: VulnerabilityInfo[] = [];
    const uncached: OsvPackageQuery[] = [];

    for (const pkg of packages) {
      const cacheKey = pkgCacheKey(pkg);
      const cached = await this.cache?.get<VulnerabilityInfo[]>(cacheKey);
      if (cached !== undefined) {
        results.push(...cached);
      } else {
        uncached.push(pkg);
      }
    }

    if (uncached.length === 0 || this.offline) {
      return results;
    }

    const batchPayload = {
      queries: uncached.map((pkg) => ({
        package: { name: pkg.name, ecosystem: pkg.ecosystem },
        version: pkg.version,
      })),
    };

    try {
      const response = await this.fetchFn(`${this.apiUrl}/querybatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(batchPayload),
      });

      if (!response.ok) {
        return results;
      }

      const data = (await response.json()) as RawOsvBatchResponse;
      const batchResults = data.results ?? [];

      for (let i = 0; i < uncached.length; i++) {
        const pkg = uncached[i];
        const entry = batchResults[i];
        if (!pkg) {
          continue;
        }

        const vulnIds = (entry?.vulns ?? [])
          .map((v) => v.id)
          .filter((id): id is string => typeof id === 'string' && id.length > 0);

        const pkgVulns: VulnerabilityInfo[] = [];
        for (const vulnId of vulnIds) {
          const detail = await this.fetchVulnerabilityDetail(vulnId);
          pkgVulns.push(mapOsvVulnerability(vulnId, pkg, detail));
        }

        await this.cache?.set(pkgCacheKey(pkg), pkgVulns);
        results.push(...pkgVulns);
      }
    } catch {
      return results;
    }

    return results;
  }

  private async fetchVulnerabilityDetail(id: string): Promise<RawOsvVuln | undefined> {
    const cacheKey = `osv-vuln:${id}`;
    const cached = await this.cache?.get<RawOsvVuln>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const res = await this.fetchFn(`${this.apiUrl}/vulns/${encodeURIComponent(id)}`);
      if (!res.ok) {
        return undefined;
      }
      const vuln = (await res.json()) as RawOsvVuln;
      await this.cache?.set(cacheKey, vuln);
      return vuln;
    } catch {
      return undefined;
    }
  }
}

/**
 * Map an OSV severity label or CVSS score string to a Haruspex {@link Severity}.
 */
export function mapOsvSeverity(raw?: RawOsvVuln): Severity {
  const dbSeverity = raw?.database_specific?.severity?.toUpperCase();
  if (dbSeverity === 'CRITICAL') return 'critical';
  if (dbSeverity === 'HIGH') return 'high';
  if (dbSeverity === 'MODERATE' || dbSeverity === 'MEDIUM') return 'medium';
  if (dbSeverity === 'LOW') return 'low';

  for (const entry of raw?.severity ?? []) {
    const numeric = Number.parseFloat(entry.score ?? '');
    if (!Number.isNaN(numeric)) {
      if (numeric >= 9.0) return 'critical';
      if (numeric >= 7.0) return 'high';
      if (numeric >= 4.0) return 'medium';
      if (numeric > 0) return 'low';
    }
  }

  return 'medium';
}

function mapOsvVulnerability(
  id: string,
  pkg: OsvPackageQuery,
  raw?: RawOsvVuln,
): VulnerabilityInfo {
  const fixedVersion = raw?.affected
    ?.flatMap((a) => a.ranges ?? [])
    .flatMap((r) => r.events ?? [])
    .find((e) => typeof e.fixed === 'string')?.fixed;

  return {
    id,
    packageName: pkg.name,
    packageVersion: pkg.version,
    ecosystem: pkg.ecosystem,
    summary: raw?.summary ?? raw?.details ?? `Known vulnerability ${id}`,
    severity: mapOsvSeverity(raw),
    fixedVersion,
    aliases: raw?.aliases ?? [],
  };
}

function pkgCacheKey(pkg: OsvPackageQuery): string {
  return `osv-pkg:${pkg.ecosystem}:${pkg.name}@${pkg.version}`;
}
