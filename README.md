# Haruspex

A production-grade CLI that audits the health of a software repository across **Git history**, **dependencies**, **source code**, and **secrets**, producing a single ranked, actionable report with a `0–100` health score.

![Haruspex Terminal Output](./docs/assets/demo.svg)

## Key Features

- **Git Intelligence (`git`)**: Commit churn, complexity-weighted hotspots, stale files, directory bus factor, co-change coupling, commit size outliers, long-lived branches, and shallow-clone detection.
- **Dependency Intelligence (`deps`)**: Parses `package.json`, `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `requirements.txt`, `pyproject.toml`, and `go.mod`. Checks vulnerabilities (OSV.dev), outdated/deprecated packages (npm registry), unused/missing imports, duplicate versions, and license policies—all cached on disk and disabled under `--offline`.
- **Code Analysis (`code`)**: `ts-morph` AST metrics for cyclomatic/cognitive complexity, function/file length, parameter count, dead exports, unreachable code, duplicate code blocks, circular dependencies (Tarjan SCC), `TODO`/`FIXME`/`HACK` debt with `git blame` age, and test-to-source ratio.
- **Secret Scanner (`secrets`)**: Pattern matching (AWS, GitHub, Stripe, Slack, private keys, JWT), Shannon entropy detection, false-positive filters, `haruspex-ignore` comments, git history scanning, and redacted evidence.
- **Scoring, Baselines & Trends**: Weighted `0–100` score, impact/effort fix-first ranking, `.haruspex/baseline.json` suppression, and `.haruspex/history.json` trend deltas.
- **Multiple Output Formats**: Terminal tables, JSON, PR-friendly Markdown, self-contained HTML, and SARIF 2.1.0 for GitHub Code Scanning.

## Tech Stack

- **Runtime**: Node.js >= 20, TypeScript 5.8, ESM (`tsup`)
- **CLI & Analysis**: `commander`, `ts-morph`, `simple-git`, `cosmiconfig`, `fast-glob`, `zod`, `chalk`, `cli-table3`, `ora`
- **Testing & Quality**: `vitest`, `@vitest/coverage-v8`, `eslint`, `prettier`, `husky`

## Prerequisites

- **Node.js 20+**

## Installation & Running

```bash
git clone https://github.com/TheAbhayAlgorithms/-haruspex-.git
cd -haruspex-
npm install
npm run build
npm link
```

## Usage Examples

```bash
# Run a full audit on the current repository
haruspex scan

# Run offline (no npm registry or OSV.dev network calls)
haruspex scan --offline

# Generate an interactive HTML report
haruspex scan --format html --output report.html

# Generate a starter .haruspexrc.json interactively
haruspex init

# Explain any rule and how to fix it
haruspex explain code/high-cognitive

# Save current findings as a baseline, then track score deltas over time
haruspex baseline
haruspex trend
```

## Tests & Quality

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
```

## Folder Structure

```text
.
├── docs/              # Analyzers, rules, and configuration reference
├── src/               # TypeScript CLI and analyzer modules
├── test/              # Vitest test suite
├── package.json       # Scripts and dependencies
└── tsconfig.json      # TypeScript configuration
```

## Documentation

- [Analyzers & Rules](./docs/analyzers.md)
- [Configuration Reference](./docs/configuration.md)
- [Contributing Guide](./CONTRIBUTING.md)
- [Changelog](./CHANGELOG.md)

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

[MIT](./LICENSE)
