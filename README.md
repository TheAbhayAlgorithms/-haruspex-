# Haruspex

A production-grade CLI that audits the health of a software repository across **Git history**, **dependencies**, **source code**, and **secrets**, producing a single ranked, actionable report with a `0–100` health score.

![Haruspex Terminal Output](./docs/assets/demo.svg)

## Features

- **Git Intelligence (`git`)**: Commit churn, complexity-weighted hotspots, stale files, directory bus factor, co-change coupling, commit size outliers, long-lived branches, and shallow-clone detection.
- **Dependency Intelligence (`deps`)**: Parses `package.json`, `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `requirements.txt`, `pyproject.toml`, and `go.mod`. Checks vulnerabilities (OSV.dev), outdated/deprecated packages (npm registry), unused/missing imports, duplicate versions, and license policies—all cached on disk and disabled under `--offline`.
- **Code Analysis (`code`)**: `ts-morph` AST metrics for cyclomatic/cognitive complexity, function/file length, parameter count, dead exports, unreachable code, duplicate code blocks, circular dependencies (Tarjan SCC), `TODO`/`FIXME`/`HACK` debt with `git blame` age, and test-to-source ratio.
- **Secret Scanner (`secrets`)**: Pattern matching (AWS, GitHub, Stripe, Slack, private keys, JWT), Shannon entropy detection, false-positive filters, `haruspex-ignore` comments, git history scanning, and redacted evidence.
- **Scoring, Baselines & Trends**: Weighted `0–100` score, impact/effort fix-first ranking, `.haruspex/baseline.json` suppression, and `.haruspex/history.json` trend deltas.
- **Multiple Output Formats**: Terminal tables, JSON, PR-friendly Markdown, self-contained HTML (with sortable tables and hotspot heatmap), and SARIF 2.1.0 for GitHub Code Scanning.

## Installation

Requires **Node.js 20+**.

```bash
npm install -g haruspex
# or run directly with npx
npx haruspex scan
```

## Quick Start

```bash
# Run a full audit on the current repository
haruspex scan

# Run offline (no npm registry or OSV.dev network calls)
haruspex scan --offline

# Generate a starter .haruspexrc.json interactively
haruspex init

# Explain any rule and how to fix it
haruspex explain code/high-cognitive

# Capture current findings into .haruspex/baseline.json
haruspex baseline

# Track score deltas across scans
haruspex trend
```

## CLI Commands & Flags

| Command                       | Description                                           |
| ----------------------------- | ----------------------------------------------------- |
| `haruspex scan [dir]`         | Audit a repository and print or write a ranked report |
| `haruspex init`               | Interactively generate `.haruspexrc.json`             |
| `haruspex explain <rule-id>`  | Show rationale and remediation for a rule             |
| `haruspex baseline [dir]`     | Save current findings to `.haruspex/baseline.json`    |
| `haruspex trend [dir]`        | Display score deltas from `.haruspex/history.json`    |
| `haruspex hook [dir]`         | Install a git `pre-push` hook running Haruspex        |
| `haruspex completion <shell>` | Generate `bash`, `zsh`, or `fish` completions         |

Useful `scan` flags:

- `--format <terminal|json|markdown|html|sarif>` — Choose output format
- `--output <path>` — Write report to a file
- `--offline` — Disable all network requests
- `--fail-on <severity>` — Exit non-zero in CI if findings meet/exceed severity
- `--changed-only <base>` — Audit only files changed relative to a base branch
- `--watch` — Re-run audit on file changes
- `--quiet` / `--verbose` — Control terminal verbosity

## Documentation

- [Analyzers & Rules](./docs/analyzers.md)
- [Configuration Reference](./docs/configuration.md)
- [Contributing Guide](./CONTRIBUTING.md)
- [Changelog](./CHANGELOG.md)

## License

[MIT](./LICENSE)
