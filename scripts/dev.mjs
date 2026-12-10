import {backend,frontend,freePort,ready,stop} from './processes.mjs';
const children=[];
let closing=false;
async function close(code=0){if(closing)return;closing=true;await Promise.all(children.map(stop));process.exit(code);}
process.on('SIGINT',()=>close());process.on('SIGTERM',()=>close());
try {
  await freePort(8000);await freePort(5173);
  const api=backend(8000);children.push(api);api.once('exit',()=>close(closing?0:1));
  await ready('http://127.0.0.1:8000/api/health',api);
  const web=frontend(5173,'http://127.0.0.1:8000');children.push(web);web.once('exit',()=>close(closing?0:1));
  await ready('http://127.0.0.1:5173',web);
  console.log('Accountable: http://127.0.0.1:5173 — press Ctrl+C to stop both services');
}catch(error){console.error(error.message);await close(1);}
