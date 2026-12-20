import { toPosixPath } from '../core/paths.js';
import type { Finding, Severity } from '../core/types.js';

import type { Reporter, ReporterInput } from './types.js';

type SarifLevel = 'error' | 'warning' | 'note';

interface SarifRule {
  id: string;
  name: string;
  shortDescription: { text: string };
  help: { text: string };
  defaultConfiguration: { level: SarifLevel };
}

interface SarifResult {
  ruleId: string;
  level: SarifLevel;
  message: { text: string };
  locations?: Array<{
    physicalLocation: {
      artifactLocation: { uri: string };
      region?: { startLine: number };
    };
  }>;
  properties: {
    analyzer: string;
    severity: Severity;
    effort: string;
    evidence: string;
  };
}

function mapSeverityToSarifLevel(severity: Severity): SarifLevel {
  switch (severity) {
    case 'critical':
    case 'high':
      return 'error';
    case 'medium':
      return 'warning';
    case 'low':
    case 'info':
      return 'note';
  }
}

function buildRules(findings: readonly Finding[]): SarifRule[] {
  const seen = new Map<string, SarifRule>();

  for (const finding of findings) {
    if (seen.has(finding.id)) {
      continue;
    }
    seen.set(finding.id, {
      id: finding.id,
      name: finding.id,
      shortDescription: { text: finding.message },
      help: { text: finding.fix },
      defaultConfiguration: { level: mapSeverityToSarifLevel(finding.severity) },
    });
  }

  return Array.from(seen.values());
}

function buildResult(finding: Finding): SarifResult {
  const result: SarifResult = {
    ruleId: finding.id,
    level: mapSeverityToSarifLevel(finding.severity),
    message: { text: `${finding.message} Fix: ${finding.fix}` },
    properties: {
      analyzer: finding.analyzer,
      severity: finding.severity,
      effort: finding.effort,
      evidence: finding.evidence,
    },
  };

  if (finding.file) {
    result.locations = [
      {
        physicalLocation: {
          artifactLocation: { uri: toPosixPath(finding.file) },
          ...(finding.line !== undefined ? { region: { startLine: finding.line } } : {}),
        },
      },
    ];
  }

  return result;
}

/**
 * SARIF 2.1.0 reporter for GitHub Code Scanning integration.
 */
export class SarifReporter implements Reporter {
  readonly format = 'sarif' as const;

  /**
   * Renders active findings as a SARIF 2.1.0 JSON document.
   */
  render(input: ReporterInput): string {
    const findings = input.scored.baseline.activeFindings;
    const sarif = {
      $schema:
        'https://raw.githubusercontent.com/oasis-tcs/sarif-spec/main/Schemata/sarif-schema-2.1.0.json',
      version: '2.1.0',
      runs: [
        {
          tool: {
            driver: {
              name: 'Haruspex',
              version: input.toolVersion,
              informationUri: 'https://github.com/haruspex/haruspex',
              rules: buildRules(findings),
            },
          },
          results: findings.map(buildResult),
        },
      ],
    };

    return `${JSON.stringify(sarif, null, 2)}\n`;
  }
}
