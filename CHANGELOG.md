# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-20

### Added

- **Core Engine**: `cosmiconfig` + `zod` config schema, `.haruspexignore` and `.gitignore` file walking via `fast-glob`, language detection, `p-limit` parallel execution with per-analyzer error isolation, and file-hash on-disk cache.
- **Git Intelligence (`git`)**: Commit history parser, churn and hotspot ranking, file age/stale files, author stats, directory bus factor, co-change coupling, commit size outliers, long-lived branch detection, `--since`/`--until` filters, and shallow-clone detection.
- **Dependency Intelligence (`deps`)**: Parsers for `package.json`, `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `requirements.txt`, `pyproject.toml`, and `go.mod`; cached npm registry and OSV.dev batch vulnerability lookups; outdated, deprecated, unused, missing, duplicate-version, and license policy checks; `--offline` mode.
- **Code Analysis (`code`)**: `ts-morph` AST analysis for cyclomatic/cognitive complexity, function/file length, parameter count, dead exports, unreachable code, token-hash duplicate detection, Tarjan SCC circular dependencies, `TODO`/`FIXME`/`HACK` debt with `git blame` age, and test-to-source ratio.
- **Secret Scanner (`secrets`)**: Pattern rules (AWS, GitHub, Stripe, Slack, private keys, JWT), Shannon entropy detector, false-positive context filters, `haruspex-ignore` allowlist comments, git history scanning, and redacted evidence output.
- **Scoring, Baseline & Trends**: Weighted 0–100 health score, impact/effort fix-first ranking, `.haruspex/baseline.json` suppression, `.haruspex/history.json` snapshots, and `trend` deltas.
- **Reporters**: Terminal tables, JSON, PR-friendly Markdown, self-contained HTML with sortable tables and hotspot heatmap, and SARIF 2.1.0.
- **CLI UX**: `scan`, `init`, `explain`, `baseline`, `trend`, `hook`, `--fail-on`, `--changed-only`, `--watch`, `--quiet`/`--verbose`, and bash/zsh/fish shell completions.
