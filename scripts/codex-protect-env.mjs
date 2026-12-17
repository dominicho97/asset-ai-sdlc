import { readFileSync } from 'node:fs';

const { tool_name: tool, tool_input: input } = JSON.parse(readFileSync(0, 'utf8'));
const command = input?.command ?? '';
const patchPaths = /^\*\*\* (?:Add File|Update File|Delete File|Move to): (.+)$/gm;
const envPath = /(?:^|[\\/])\.env\.*$/i;
const shellReference = /(?:^|[\\/\s"'\x60=<>:(,])\.env\.*(?:$|[\\/\s"'\x60;|&),<>:])/i;
const targetsEnv =
  tool === 'apply_patch'
    ? [...command.matchAll(patchPaths)].some(([, path]) => envPath.test(path.trim()))
    : shellReference.test(command);

const output = targetsEnv
  ? {
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: 'Agent tools may not target .env files.',
      },
    }
  : {};
console.log(JSON.stringify(output));
