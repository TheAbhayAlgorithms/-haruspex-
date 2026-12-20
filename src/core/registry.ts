import type { Analyzer } from './plugin.js';
import type { AnalyzerId } from './types.js';

/**
 * Registry for managing built-in and custom analyzer plugins.
 */
export class AnalyzerRegistry {
  private readonly analyzers = new Map<AnalyzerId, Analyzer>();

  /**
   * Register an analyzer plugin. Throws if an analyzer with the same `id` is already registered.
   */
  register(analyzer: Analyzer): this {
    if (this.analyzers.has(analyzer.id)) {
      throw new Error(`Analyzer "${analyzer.id}" is already registered`);
    }
    this.analyzers.set(analyzer.id, analyzer);
    return this;
  }

  /**
   * Unregister an analyzer by its ID. Returns `true` if it was present.
   */
  unregister(id: AnalyzerId): boolean {
    return this.analyzers.delete(id);
  }

  /**
   * Check whether an analyzer with the given ID is registered.
   */
  has(id: AnalyzerId): boolean {
    return this.analyzers.has(id);
  }

  /**
   * Retrieve a registered analyzer by ID, or `undefined` if not found.
   */
  get(id: AnalyzerId): Analyzer | undefined {
    return this.analyzers.get(id);
  }

  /**
   * List all registered analyzers in registration order.
   */
  list(): Analyzer[] {
    return [...this.analyzers.values()];
  }
}
