import {spawn} from 'node:child_process';
import net from 'node:net';
import {fileURLToPath} from 'node:url';
export const root = fileURLToPath(new URL('../', import.meta.url));
export function start(command, args, env = {}) {
  return spawn(command, args, {cwd:root,env:{...process.env,...env},stdio:'inherit',windowsHide:true});
}
export async function stop(child) {
  if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return;
  if (process.platform === 'win32') {
    await new Promise(resolve => {const killer=spawn('taskkill',['/pid',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});killer.on('close',resolve);});
    if(child.exitCode === null) await Promise.race([new Promise(resolve=>child.once('exit',resolve)),new Promise(resolve=>setTimeout(resolve,3000))]);
  } else {
    child.kill('SIGTERM');
    await Promise.race([new Promise(resolve=>child.once('exit',resolve)),new Promise(resolve=>setTimeout(resolve,3000))]);
    if(child.exitCode === null) child.kill('SIGKILL');
  }
}
export async function freePort(port=0) {
  return new Promise((resolve,reject)=>{const server=net.createServer();server.once('error',reject);server.listen(port,'127.0.0.1',()=>{const selected=server.address().port;server.close(()=>resolve(selected));});});
}
export async function ready(url, child) {
  let spawnError;
  const recordError = error => { spawnError = error; };
  child.once('error', recordError);
  try {
    const end=Date.now()+30000;
    while(Date.now()<end) {
      if (spawnError) {
        const command = child.spawnfile;
        const detail = spawnError.code === 'ENOENT'
          ? 'Command not found. Make sure it is installed and on PATH.'
          : spawnError.message;
        throw new Error(`Could not start ${command}. ${detail}`, {cause:spawnError});
      }
      if(child.exitCode !== null || child.signalCode !== null) throw new Error(`Service exited before readiness: ${url}`);
      try {if((await fetch(url)).ok && child.pid) return;}catch{}
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    throw new Error(`Service readiness timed out: ${url}`);
  } finally {
    child.off('error', recordError);
  }
}
export function backend(port, env={}) {
  const entrypoint = env.ACCOUNTABLE_TEST === '1'
    ? ['backend.tests.fixture_app:launch', '--factory']
    : ['backend.app.main:app'];
  return start('uv',['run','--offline','--no-sync','python','-m','uvicorn',...entrypoint,'--host','127.0.0.1','--port',String(port)],env);
}
export function frontend(port, api) {return start(process.execPath,['node_modules/vite/bin/vite.js','frontend','--host','127.0.0.1','--port',String(port),'--strictPort'],{ACCOUNTABLE_API_URL:api});}
