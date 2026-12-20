# Haruspex

> A production-grade CLI that audits the health of a software repository and produces one ranked, actionable report.

## Features (Planned)

- **Git Intelligence**: Churn hotspots, bus-factor, co-change coupling, stale files, commit outliers.
- **Dependency Intelligence**: Outdated packages, OSV.dev vulnerability scanning, unused/missing dependencies, license checks.
- **Code Analysis**: Cyclomatic & cognitive complexity, dead exports, duplicate code, circular dependencies, TODO debt.
- **Secret Scanning**: Pattern & entropy-based secret detection across working tree and git history.
- **Scoring & Trends**: 0–100 health score, priority ranking, baselines, and historical trend tracking.
- **Multiple Reporters**: Terminal, JSON, Markdown, self-contained HTML, and SARIF 2.1.0.

## Installation

```bash
npm install -g haruspex
```

## Usage

```bash
haruspex --version
haruspex scan
```

## License

MIT
