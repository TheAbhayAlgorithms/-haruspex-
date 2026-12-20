import { z } from 'zod';

const SeveritySchema = z.enum(['info', 'low', 'medium', 'high', 'critical']);

/**
 * Zod schema for per-rule configuration overrides.
 */
export const RuleOverrideSchema = z.object({
  enabled: z.boolean().optional(),
  severity: SeveritySchema.optional(),
});

/**
 * Zod schema for Haruspex configuration with sensible defaults.
 */
export const HaruspexConfigSchema = z.object({
  ignore: z.array(z.string()).default([]),
  offline: z.boolean().default(false),
  concurrency: z.number().int().min(1).max(32).default(4),
  cache: z
    .object({
      enabled: z.boolean().default(true),
      dir: z.string().default('.haruspex/cache'),
      ttlMs: z.number().int().nonnegative().default(86_400_000),
    })
    .default({}),
  analyzers: z
    .object({
      git: z.boolean().default(true),
      deps: z.boolean().default(true),
      code: z.boolean().default(true),
      secrets: z.boolean().default(true),
    })
    .default({}),
  rules: z.record(z.string(), RuleOverrideSchema).default({}),
  thresholds: z
    .object({
      minScore: z.number().min(0).max(100).default(0),
      failOn: z.enum(['info', 'low', 'medium', 'high', 'critical', 'none']).default('none'),
    })
    .default({}),
  git: z
    .object({
      since: z.string().optional(),
      until: z.string().optional(),
      staleDays: z.number().int().positive().default(180),
      maxCommitFiles: z.number().int().positive().default(50),
      longLivedBranchDays: z.number().int().positive().default(30),
    })
    .default({}),
  deps: z
    .object({
      allowedLicenses: z.array(z.string()).default([]),
      deniedLicenses: z.array(z.string()).default([]),
    })
    .default({}),
  code: z
    .object({
      maxCyclomatic: z.number().int().positive().default(15),
      maxCognitive: z.number().int().positive().default(20),
      maxFunctionLines: z.number().int().positive().default(80),
      maxFileLines: z.number().int().positive().default(500),
      maxParams: z.number().int().positive().default(5),
    })
    .default({}),
});

/**
 * Validated Haruspex configuration object.
 */
export type HaruspexConfig = z.infer<typeof HaruspexConfigSchema>;

/**
 * Default Haruspex configuration produced by parsing an empty object.
 */
export const DEFAULT_CONFIG: HaruspexConfig = HaruspexConfigSchema.parse({});
