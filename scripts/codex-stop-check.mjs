import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { root } from './processes.mjs';

const { stop_hook_active: alreadyContinued } = JSON.parse(readFileSync(0, 'utf8'));
if (alreadyContinued) {
  console.log('{}');
} else {
  const windows = process.platform === 'win32';
  const result = spawnSync(
    windows ? 'cmd.exe' : 'npm',
    windows ? ['/d', '/c', 'npm.cmd', 'run', 'check:quick'] : ['run', 'check:quick'],
    { cwd: root, encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024 },
  );
  const failure = [result.error?.message, result.stdout, result.stderr].filter(Boolean).join('\n');
  console.log(
    JSON.stringify(
      result.status === 0
        ? {}
        : {
            decision: 'block',
            reason: `npm run check:quick failed. Fix the failures below, rerun the check, and report any remaining problems.\n\n${failure.slice(-16000)}`,
          },
    ),
  );
}
