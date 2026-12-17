import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { root } from './processes.mjs';

const npm = (...args) => [process.execPath, [process.env.npm_execpath, ...args]];
const uv = (...args) => ['uv', ['run', '--offline', '--no-sync', ...args]];
const frontend = (script) => [process.execPath, ['--run', script], join(root, 'frontend')];
const format = process.argv.includes('--format');
const quick = process.argv.includes('--quick');
const preCommit = process.argv.includes('--pre-commit');
const lintAndTypes = [
  frontend('lint'),
  uv('ruff', 'check', 'backend'),
  frontend('typecheck'),
  uv('ty', 'check', 'backend'),
];
let steps;
if (format) {
  steps = [frontend('format'), uv('ruff', 'format', 'backend')];
} else if (preCommit) {
  steps = [...lintAndTypes, [process.execPath, ['scripts/secrets.mjs', '--staged']]];
} else {
  steps = [
    frontend('format:check'),
    uv('ruff', 'format', '--check', 'backend'),
    ...lintAndTypes,
    [process.execPath, ['scripts/secrets.mjs']],
    quick ? npm('test', '--', '--unit') : npm('test'),
  ];
}

for (const [command, args, cwd = root] of steps) {
  console.log(`\n> ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', windowsHide: true });
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) process.exitCode = 1;
}
