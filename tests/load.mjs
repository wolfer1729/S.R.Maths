// Runs the scripts the page uses (all but js/app.js), so the tests check the code that children see.
import fs from 'node:fs'; import vm from 'node:vm';
export const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
export const scripts = [...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
export const lessonScripts = scripts.filter(f => f !== 'js/app.js');

/* the lessons in one language, sharing this program's world: returns the names asked for */
export function load(lang, names) {
  globalThis.START_LANG = lang;
  lessonScripts.forEach(f => vm.runInThisContext(read(f), { filename: f }));
  return vm.runInThisContext(`({ ${names} })`);
}
/* the same in a world of their own, so two languages can be compared */
export function world(lang, names, before = '') {
  const w = vm.createContext({ START_LANG: lang });
  if (before) vm.runInContext(before, w);
  lessonScripts.forEach(f => vm.runInContext(read(f), w, { filename: f }));
  return vm.runInContext(`({ ${names} })`, w);
}
/* node tests/x.mjs 2/8 does part 2 of 8. Lessons are dealt out like cards */
export const [part, parts] = (process.argv[2] || '1/1').split('/').map(Number);
let dealt = 0;
export const mine = () => dealt++ % parts === part - 1;

/* keeps the first few faults of each lesson, so one run shows them all */
const faults = new Map();
export const attempt = (id, f, about = '') => { try { f(); } catch (e) { const l = faults.get(id) || [], say = `${about}${e.message.split('\n').slice(0, 3).join(' ')}`; if (l.length < 4 && !l.includes(say)) faults.set(id, [...l, say]); } };
export function finish(done) {
  if (!faults.size) { console.log(`OK ${done}`); return; }
  faults.forEach((l, id) => console.log(`FAULT ${id}\n    ${l.join('\n    ')}`));
  process.exitCode = 1;
}
