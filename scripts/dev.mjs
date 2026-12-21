import {backend,frontend,freePort,ready,stop} from './processes.mjs';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const children=[];
let closing=false;
let fixtureDir;
async function close(code=0){
  if(closing)return;
  closing=true;
  await Promise.all(children.map(stop));
  if(fixtureDir) await rm(fixtureDir,{recursive:true,force:true,maxRetries:10,retryDelay:100});
  process.exit(code);
}
process.on('SIGINT',()=>close());process.on('SIGTERM',()=>close());
try {
  await freePort(8000);await freePort(5173);
  let env={};
  if(process.argv.includes('--fixture')){
    fixtureDir=await mkdtemp(join(tmpdir(),'accountable-ui-'));
    env={ACCOUNTABLE_TEST:'1',ACCOUNTABLE_DB_PATH:join(fixtureDir,'fixture.sqlite3'),ACCOUNTABLE_TEST_TODAY:'2026-12-10'};
  }
  const api=backend(8000,env);children.push(api);api.once('exit',()=>close(closing?0:1));
  await ready('http://127.0.0.1:8000/auth/config',api);
  const web=frontend(5173,'http://127.0.0.1:8000');children.push(web);web.once('exit',()=>close(closing?0:1));
  await ready('http://127.0.0.1:5173',web);
  console.log('Accountable: http://127.0.0.1:5173 — press Ctrl+C to stop both services');
  if(fixtureDir) console.log('Fixture sign-in: alex@example.test / fixture-only');
}catch(error){console.error(error.message);await close(1);}
