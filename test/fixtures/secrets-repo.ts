import { GitFixtureRepo } from './git-repo.js';

/**
 * Creates a disposable git fixture repository containing safe synthetic secrets
 * in both the working tree and deleted git history, plus an allowlisted entry.
 */
export async function createSecretsFixtureRepo(): Promise<GitFixtureRepo> {
  const repo = await GitFixtureRepo.create('haruspex-secrets-fixture-');

  const workingTreeAws = ['AKIA', 'Z9X8C7V6B5N4M3K2'].join('');
  const allowlistedStripe = ['sk', '_test_', '9876543210fedcba9876'].join('');
  const historicalSlack = ['xoxb', '-1122334455-abcdef123456'].join('');

  await repo.commit({
    files: {
      'src/app.ts': [
        `export const awsKey = "${workingTreeAws}";`,
        `export const ignoredKey = "${allowlistedStripe}"; // haruspex-ignore`,
        'export const uuid = "550e8400-e29b-41d4-a716-446655440000";',
      ].join('\n'),
      'src/legacy.ts': `export const slackBot = "${historicalSlack}";\n`,
    },
    message: 'feat: initial fixture commit with secrets',
  });

  await repo.commit({
    files: {
      'src/legacy.ts': 'export const slackBot = process.env.SLACK_BOT_TOKEN ?? "";\n',
    },
    message: 'fix: remove hardcoded slack token',
  });

  return repo;
}
