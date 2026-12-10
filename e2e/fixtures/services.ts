import {test as base,expect} from '@playwright/test';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
// Node orchestration is shared with the development command; no pre-existing servers.
// @ts-ignore JavaScript lifecycle helpers
import {backend,frontend,freePort,ready,stop} from '../../scripts/processes.mjs';
export const test=base.extend<{services:{url:string,restart:()=>Promise<void>,expectedErrors:{path:string,status:number}[]}}>({services:async({},use)=>{
  const directory=await mkdtemp(join(tmpdir(),'accountable-e2e-'));
  const apiPort=await freePort(),webPort=await freePort();
  const env={ACCOUNTABLE_TEST:'1',ACCOUNTABLE_DB_PATH:join(directory,'test.sqlite3'),ACCOUNTABLE_TEST_TODAY:'2026-12-10'};
  let api:any,web:any;
  const launch=async()=>{api=backend(apiPort,env);await ready(`http://127.0.0.1:${apiPort}/api/health`,api);};
  try{await launch();web=frontend(webPort,`http://127.0.0.1:${apiPort}`);await ready(`http://127.0.0.1:${webPort}`,web);await use({url:`http://127.0.0.1:${webPort}`,expectedErrors:[],restart:async()=>{await stop(api);await launch();}});}
  finally{await stop(web);await stop(api);await rm(directory,{recursive:true,force:true,maxRetries:20,retryDelay:100});}
}});
test.beforeEach(async({page,services})=>{page.on('pageerror',error=>{throw error;});page.on('console',message=>{if(message.type()==='error'&&!services.expectedErrors.some(error=>message.location().url.endsWith(error.path)&&message.text().includes(`status of ${error.status}`)))throw new Error(message.text());});});
export {expect};
