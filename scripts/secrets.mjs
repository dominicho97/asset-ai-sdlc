import { spawnSync } from 'node:child_process';
import { root } from './processes.mjs';

const defaultRules = '[extend]\nuseDefault = true';
const scans = process.argv.includes('--staged')
  ? [{ args: ['git', '--staged'], config: defaultRules }]
  : [
      { args: ['dir', '--config', '.gitleaks.toml'] },
      { args: ['git', '--log-opts=--all'], config: defaultRules },
    ];

for (const { args, config } of scans) {
  const env = { ...process.env };
  if (config) {
    delete env.GITLEAKS_CONFIG;
    env.GITLEAKS_CONFIG_TOML = config;
  }
  const result = spawnSync('gitleaks', [...args, '--redact', '.'], {
    cwd: root,
    env,
    stdio: 'inherit',
    windowsHide: true,
  });
  if (result.error) {
    console.error(`Gitleaks could not start: ${result.error.message}`);
    process.exitCode = 1;
    break;
  }
  if (result.status !== 0) process.exitCode = 1;
}
