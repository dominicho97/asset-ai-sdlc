import { backend, stop } from './processes.mjs';

const port = Number(process.env.PORT || 8000);
const child = backend(port);
process.on('SIGINT', () => void stop(child));
process.on('SIGTERM', () => void stop(child));
child.on('error', error => {
  console.error(error.message);
  process.exitCode = 1;
});
child.on('exit', code => { process.exitCode = code ?? 1; });
