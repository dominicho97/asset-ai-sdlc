import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {root} from './processes.mjs';
const demo=new URL('../data/accountable.sqlite3',import.meta.url);
const digest=()=>existsSync(demo)?createHash('sha256').update(readFileSync(demo)).digest('hex'):null;
const before=digest();
const suites=[[process.execPath,['node_modules/vitest/vitest.mjs','run','--root','frontend']],['uv',['run','--offline','--no-sync','pytest']],[process.execPath,['node_modules/@playwright/test/cli.js','test']]];
let failed=false;
for(const [command,args] of suites){const code=await new Promise(resolve=>{const child=spawn(command,args,{cwd:root,stdio:'inherit',windowsHide:true,env:{...process.env,ACCOUNTABLE_TEST:'1'}});child.on('error',()=>resolve(1));child.on('exit',resolve);});if(code!==0){failed=true;break;}}
if(digest()!==before){console.error('Tests changed the demo database');failed=true;}
process.exitCode=failed?1:0;
