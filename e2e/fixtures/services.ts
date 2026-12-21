import {test as base,expect,type Locator,type Page} from '@playwright/test';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
// Node orchestration is shared with the development command; no pre-existing servers.
// @ts-ignore JavaScript lifecycle helpers
import {backend,frontend,freePort,ready,start,stop} from '../../scripts/processes.mjs';
export const fixtureHeaders = { Authorization: 'Bearer fixture-alex' };

export async function signInAs(page: Page, name: 'alex' | 'sam' = 'alex') {
  await page.getByLabel('Email', {exact:true}).fill(`${name}@example.test`);
  await page.getByLabel('Password', {exact:true}).fill('fixture-only');
  await page.getByRole('button', {name:'Sign in', exact:true}).click();
  await expect(page.getByRole('navigation')).toBeVisible();
}

export const test=base.extend<{signedIn:boolean,services:{url:string,restart:()=>Promise<void>,restartAll:()=>Promise<void>,reset:()=>Promise<void>,expectedErrors:{path:string,status:number}[]}}>({
signedIn:[true,{option:true}],
storageState:async({services,signedIn},use)=>{
  const session={
    access_token:'fixture-alex',refresh_token:'fixture-alex',
    expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer',
    user:{id:'alex',email:'alex@example.test',user_metadata:{display_name:'Alex Rivera'}},
  };
  await use({
    cookies:[],
    origins:signedIn ? [{
      origin:services.url,
      localStorage:[{name:'accountable-auth',value:JSON.stringify(session)}],
    }] : [],
  });
},
services:async({},use)=>{
  const directory=await mkdtemp(join(tmpdir(),'accountable-e2e-'));
  const apiPort=await freePort(),webPort=await freePort();
  const env={ACCOUNTABLE_TEST:'1',ACCOUNTABLE_DB_PATH:join(directory,'test.sqlite3'),ACCOUNTABLE_TEST_TODAY:'2026-12-10'};
  let api:any,web:any;
  const launch=async()=>{api=backend(apiPort,env);await ready(`http://127.0.0.1:${apiPort}/auth/config`,api);};
  const launchWeb=async()=>{web=frontend(webPort,`http://127.0.0.1:${apiPort}`);await ready(`http://127.0.0.1:${webPort}`,web);};
  try{await launch();await launchWeb();await use({url:`http://127.0.0.1:${webPort}`,expectedErrors:[],restart:async()=>{await stop(api);await launch();},restartAll:async()=>{await stop(web);await stop(api);await launch();await launchWeb();},reset:async()=>{
    await stop(api);
    const child=start(process.execPath,['scripts/seed.mjs'],env);
    await new Promise<void>((resolve,reject)=>{
      child.once('error',reject);
      child.once('exit',(code:number)=>code===0?resolve():reject(new Error('Fixture reset failed: '+code)));
    });
    await launch();
  }});}
  finally{await stop(web);await stop(api);await rm(directory,{recursive:true,force:true,maxRetries:20,retryDelay:100});}
}});
test.beforeEach(async({page,services})=>{
  page.on('pageerror',error=>{throw error;});
  page.on('console',message=>{if(message.type()==='error'&&!services.expectedErrors.some(error=>message.location().url.endsWith(error.path)&&message.text().includes(`status of ${error.status}`)))throw new Error(message.text());});
});

export async function pickUpWithKeyboard(handle: Locator) {
  await handle.press('Space');
  await expect(handle).toHaveAttribute('aria-pressed','true');
  // dnd-kit registers its document keydown listener in a zero-delay timer.
  await handle.evaluate(() => new Promise<void>(resolve => setTimeout(resolve, 0)));
}

export {expect};
