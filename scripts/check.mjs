import { spawnSync } from 'node:child_process';
import { root } from './processes.mjs';

const npm = (...args) => [process.execPath, [process.env.npm_execpath, ...args]];
const uv = (...args) => ['uv', ['run', '--offline', '--no-sync', ...args]];
const frontend = (script) => npm('run', script, '--workspace', 'frontend');
const format = process.argv.includes('--format');
const quick = process.argv.includes('--quick');
const steps = format
  ? [frontend('format'), uv('ruff', 'format', 'backend')]
  : [
      frontend('format:check'),
      frontend('lint'),
      uv('ruff', 'format', '--check', 'backend'),
      uv('ruff', 'check', 'backend'),
      frontend('typecheck'),
      uv('ty', 'check', 'backend'),
      [process.execPath, ['scripts/secrets.mjs']],
      quick ? npm('test', '--', '--unit') : npm('test'),
    ];

for (const [command, args] of steps) {
  console.log(`\n> ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', windowsHide: true });
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) process.exitCode = 1;
}
