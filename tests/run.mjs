// node tests/run.mjs : every test, side by side on all the computer's cores. Needs only Node.js 20 or newer
import { spawn } from 'node:child_process'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
const file = f => fileURLToPath(new URL(f, import.meta.url)), split = (f, n) => Array.from({ length: n }, (_, i) => [f, `${i + 1}/${n}`]);
const jobs = [...split('check.mjs', 8), ...split('telugu.mjs', 8), ...split('pictures.mjs', 6), ['files.mjs']];
const started = Date.now(), cores = os.availableParallelism();
let failed = 0;
await Promise.all(Array.from({ length: Math.max(1, cores - 2) }, async () => {
  while (jobs.length) {
    const [f, ...args] = jobs.shift();
    await new Promise(done => {
      const p = spawn(process.execPath, [file(f), ...args]);
      let out = '';
      p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
      p.on('close', code => { if (code) failed++; console.log(`${f} ${args.join(' ')}  ${out.trim()}`); done(); });
    });
  }
}));
console.log(`${failed ? `${failed} FAILED` : 'All passed'} in ${Math.round((Date.now() - started) / 1000)} seconds`);
process.exitCode = failed ? 1 : 0;
