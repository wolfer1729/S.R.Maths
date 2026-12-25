// node tests/pictures.mjs          check everything
// node tests/pictures.mjs 1/4      part 1 of 4, so the parts can run side by side
//
// Counts what each picture really draws (blocks, squares, dots, jumps…) and compares it with the
// numbers, then checks every line of the written methods, including carried and borrowed digits.
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const read = f => fs.readFileSync(new URL('../js/' + f, import.meta.url), 'utf8');
vm.runInThisContext(read('core.js') + read('topics.js') + ';globalThis.X={TOPICS,randomState,HEX,colAdd,colSub,colMul,longDivision,setNarrow}');
const { TOPICS, randomState, HEX, colAdd, colSub, colMul, longDivision, setNarrow } = X;
const [part, parts] = (process.argv[2] || '1/1').split('/').map(Number);

const count = (h, x) => h.split(x).length - 1, ink = (h, c) => count(h, `fill="${HEX[c] || c}"`), eq = assert.equal;
const near = (x, y, why) => assert(Math.abs(x - y) < 1e-6, `${why || ''} ${x} is not ${y}`);
const val = t => Number(t.replace(/<[^>]+>/g, '').replace(/,/g, '').replace('−', '-'));
const rows = h => h.split('<div class="row ').slice(1), hundred = x => Math.round(x * 100), ten = x => Math.round(x * 10);
const lcm = (a, b) => { let m = a; while (m % b) m += a; return m; };
const land = h => val(h.match(/landing on ([−\d,]+)/)[1]), marks = h => h.match(/marking ([^"]+)"/)[1].split(' and ').map(val), jumps = h => count(h, 'fill="none" stroke=');
const blocks = h => [...h.matchAll(/<svg class="an blk"[^>]*viewBox="-1 -1 (\d+) (\d+)"[^>]*>(.*?)<\/svg>/gs)].reduce((t, [, w, H, body]) => {
  const v = w > 40 ? 100 : H > 40 ? 10 : 1; return { all: t.all + v, gone: t.gone + (body.includes('opacity=".25"') ? v : 0) };
}, { all: 0, gone: 0 });
const bar = h => { const w = [...h.matchAll(/<rect x="[\d.]+" y="34" width="([\d.]+)"/g)].map(m => +m[1]); return w.slice(1).map(x => x / w[0] * 100); };
const listed = (h, cls) => [...h.matchAll(new RegExp(`<span class="an ${cls}"[^>]*>([\\d,]+)</span>`, 'g'))].map(m => val(m[1]));

const PIECE = 'style="--i:';                                      // one cell of a bar
const PICTURES = {
  'add/whole': (h, { a, b }) => { const r = rows(h).map(blocks); eq(r[0].all, a); eq(r[1].all, b); eq(r[2].all, a + b); },
  'add/integers': (h, { a, b }) => { eq(land(h), a + b); eq(count(h, 'chip pos') - count(h, 'chip neg'), a + b); eq(jumps(h), !!a + !!b); },
  'add/decimals': (h, { a, b }) => { eq(ink(h, 'a'), hundred(a)); eq(ink(h, 'b'), hundred(b)); },
  'add/fractions': (h, s) => { const r = rows(h), m = lcm(s.ad, s.bd); eq(count(r[0], 'f-a'), s.an); eq(count(r[1], 'f-b'), s.bn); near(count(r[2], 'f-a') / m, s.an / s.ad); near(count(r[2], 'f-b') / m, s.bn / s.bd); eq(count(r[2], PIECE) % m, 0); },
  'subtract/whole': (h, { a, b }) => { const r = rows(h).map(blocks); eq(r[0].all, a); eq(r[1].all, a, 'traded blocks changed the amount'); eq(r[1].gone, b); eq(r[2].all, a - b); },
  'subtract/integers': (h, { a, b }) => { eq(land(h), a - b); eq(count(h, 'chip pos') - count(h, 'chip neg'), a - b); },
  'subtract/decimals': (h, { a, b }) => { eq(ink(h, 'c'), hundred(a) - hundred(b)); eq(ink(h, '#fbd9cb'), hundred(b)); },
  'subtract/fractions': (h, s) => { const r = rows(h), m = lcm(s.ad, s.bd); near(count(r[2], 'f-c') / m, s.an / s.ad - s.bn / s.bd); near(count(r[2], 'f-x') / m, s.bn / s.bd); },
  'multiply/whole': (h, { a, b }) => { if (a <= 12 && b <= 12) eq(count(h, '<circle'), a * b); else near([...h.matchAll(/<\/small>([\d,]+)<\/div>/g)].reduce((t, m) => t + val(m[1]), 0), a * b); },
  'multiply/integers': (h, { a, b }) => { eq(land(h), a * b || 0); eq(jumps(h), b ? Math.abs(a) : 0); },
  'multiply/decimals': (h, { a, b }) => eq(ink(h, 'c'), ten(a) * ten(b)),
  'multiply/fractions': (h, s) => { eq(ink(h, 'c'), s.an * s.bn); eq(ink(h, 'c') + ink(h, '#cfe0fa') + ink(h, '#fbd9cb') + ink(h, 'off'), s.ad * s.bd); },
  'divide/whole': (h, { a, b }) => { eq(count(h, 'class="plate"'), b); eq(count(h, 'an dc'), Math.floor(a / b) * b); eq(count(h, 'an db'), a % b); },
  'divide/integers': (h, { a, b }) => { eq(land(h), a); eq(jumps(h), Math.abs(a / b)); },
  'divide/decimals': (h, { a, b }) => { const full = Math.floor(ten(a) / ten(b)); eq(count(h, 'an f-b'), full); eq(count(h, 'an f-part'), +(ten(a) % ten(b) > 0)); },
  'divide/fractions': (h, s) => { const m = lcm(s.ad, s.bd), x = s.an * m / s.ad, y = s.bn * m / s.bd, g = rows(h)[2]; eq(count(g, 'f-c'), x); eq(count(g, 'class="grp"'), Math.ceil(x / y)); eq(count(g, PIECE), Math.ceil(x / y) * y); },
  'place-value/digits': (h, s) => near([...h.matchAll(/<span class="an"[^>]*>([\d.,]+)<\/span>/g)].reduce((t, m) => t + val(m[1]), 0), s.p3 * 1000 + s.p2 * 100 + s.p1 * 10 + s.p0 + s.d1 / 10 + s.d2 / 100),
  'place-value/shift': (h, { a, k }) => { const v = h.split('<tr>').slice(2).map(r => [...r.matchAll(/<td class="([^"]*)">(\d?)<\/td>/g)].reduce((t, m) => t + m[2] + (m[1].includes('pt') ? '.' : ''), '')); near(+v[0], a); near(+v[1], a * 10 ** k); },
  'place-value/rounding': (h, { a, k }) => eq(land(h), Math.round(a / k) * k),
  'integers/zero': (h, { n }) => { assert.deepEqual(marks(h), n ? [n, -n] : [0]); eq(val(h.match(/showing ([−\d]+) degrees/)[1]), n); },
  'integers/compare': (h, { a, b }) => assert.deepEqual(marks(h), [a, b]),
  'decimals/meaning': (h, { x }) => eq(ink(h, 'c'), hundred(x)),
  'decimals/compare': (h, { a, b }) => { eq(ink(h, 'a'), hundred(a)); eq(ink(h, 'b'), hundred(b)); },
  'decimals/zoom': (h, { x }) => { near(val(h.match(/zooming in on ([\d.]+)"/)[1]), x); const t = [...h.matchAll(/<text[^>]*>([\d.]+)<\/text>/g)].map(m => +m[1]), n = (t.length - 1) / 3, [lo, hi] = [t[2 * n], t[3 * n - 1]]; assert(lo <= x + 1e-9 && x < hi, `last line runs ${lo} to ${hi}`); near(hi - lo, 0.01); },
  'fractions/meaning': (h, { n, d }) => { const [p, b] = h.split('<div class="bars">'); eq(ink(p, 'c'), n); eq(count(b, 'f-c'), n); eq(count(b, PIECE) % d, 0); },
  'fractions/equal': (h, { n, d, k }) => { const r = rows(h); eq(count(r[0], 'f-a'), n); eq(count(r[0], PIECE), d); eq(count(r[1], 'f-c'), n * k); eq(count(r[1], PIECE), d * k); },
  'fractions/compare': (h, s) => { const r = rows(h); eq(count(r[0], 'f-a'), s.an); eq(count(r[0], PIECE), s.ad); eq(count(r[1], 'f-b'), s.bn); eq(count(r[1], PIECE), s.bd); },
  'same-amount/convert': (h, { p }) => { eq(ink(h, 'c'), p + (p > 0)); if (p) near(bar(h)[0], p); },
  'factors/factors': (h, { n }) => { const f = h.split('<figure>').slice(1); f.forEach(x => eq(ink(x, 'c'), n)); eq(f.length, [...Array(n)].filter((_, i) => n % (i + 1) === 0 && (i + 1) ** 2 <= n).length); },
  'factors/multiples': (h, { n }) => { eq(count(h, 'class="on an'), Math.floor(100 / n)); eq(count(h, ' prime"'), 25); },
  'factors/hcf-lcm': (h, { a, b }) => { const r = rows(h).map(x => listed(x, 'best')); const l = lcm(a, b), g = a * b / l; assert.deepEqual(r, [[g], [g], [l], [l]]); },
  'percent/of': (h, { p }) => { eq(ink(h, 'c'), p + (p > 0)); if (p) near(bar(h)[0], p); },
  'percent/what': (h, { a, b }) => { if (a) near(bar(h)[0], a / b * 100); },
  'percent/increase': (h, { p }) => { near(bar(h)[0], 100); near(bar(h)[1], p); },
  'percent/decrease': (h, { p }) => { near(bar(h)[0], 100 - p); near(bar(h)[1], p); },
  'order/times-first': (h, { a, b, c }) => { eq(count(h, 'an da'), a); eq(count(h, '<circle'), b * c); },
  'order/brackets': (h, { a, b, c }) => { eq(ink(h, 'a'), a * c); eq(ink(h, 'b'), b * c); },
  'order/long': h => eq(count(h, 'class="rung'), 5),
  'ratio/share': (h, { a, b, u }) => { assert.deepEqual(listed(h, 'f-a'), Array(a).fill(u)); assert.deepEqual(listed(h, 'f-b'), Array(b).fill(u)); },
  'ratio/unit': (h, { n, u, m }) => { assert.deepEqual(listed(h, 'f-a'), Array(n).fill(u)); assert.deepEqual(listed(h, 'f-b'), Array(m).fill(u)); },
  'powers/squares': (h, { n }) => eq(ink(h, 'c'), n * n),
  'powers/cubes': (h, { n }) => eq(count(h, '<path'), 3 * n * n),
  'powers/any': (h, { a, n }) => assert.deepEqual([...h.matchAll(/<b>([\d,]+)<\/b><\/div>/g)].map(m => val(m[1])), Array.from({ length: n + 1 }, (_, i) => a ** i)),
  'average/average': (h, s) => { const v = [0, 1, 2, 3, 4].map(i => s['v' + i]), T = v.reduce((x, y) => x + y); eq(count(h, '<rect'), T); near((230 - h.match(/M8 ([\d.]+)H/)[1]) / 22, T / 5); },
  'shapes/rectangle': (h, { l, w }) => eq(ink(h, '#bfe8d6'), l * w),
  'shapes/triangle': (h, { b, h: H, t }) => { const m = h.match(/d="M0 ([\d.]+)L([\d.]+) 0L([\d.]+) [\d.]+Z"/).slice(1).map(Number), s = m[2] / b; near(m[0] / s, H); near(m[1] / s, t); },
  'shapes/circle': (h, { r }) => { eq(count(h.match(/<path d="([^"]*)"/)[1], 'M'), 2 * (2 * r + 1)); eq(count(h, 'Z" fill='), 16); },
  'shapes/box': (h, { l, w, h: H }) => eq(count(h, '<path'), l * w + w * H + l * H)
};

let n = 0, drawn = 0;
const faults = new Map(), attempt = (id, s, f) => { try { f(); } catch (e) { if ((faults.get(id) || []).length < 3) faults.set(id, [...(faults.get(id) || []), `${JSON.stringify(s)} ${e.message.split('\n')[0]}`]); } };
for (const t of TOPICS) for (const b of t.tabs) {
  if (n++ % parts !== part - 1) continue;
  const id = `${t.id}/${b.id}`, check = PICTURES[id], states = [{ ...b.init }];
  if (!check) { faults.set(id, ['no picture check written']); continue; }
  for (const lv of ['easy', 'medium', 'hard']) for (let i = 0; i < 200; i++) states.push(randomState(b, lv));
  b.controls.map(c => (c.opts ? c.opts.map(o => o[0]) : [c.min, c.max])).reduce((acc, e) => acc.flatMap(x => e.map(v => [...x, v])), [[]])
    .forEach(c => { const s = { ...b.init }; b.controls.forEach((k, i) => { s[k.key] = c[i]; }); b.norm?.(s, b.controls[0].key, { ...b.init }); states.push(s); });
  for (const s of states) for (const small of [false, true]) { setNarrow(small); attempt(id, s, () => check(b.view(s).pic, s)); drawn++; }
}

// written methods, line by line
const text = h => h.replace(/<[^>]+>/g, '');
const cells = (h, cls) => [...h.match(new RegExp(`<tr class="${cls}">(.*?)</tr>`))[1].matchAll(/<td>(.*?)<\/td>/g)].slice(1).map(m => text(m[1])).filter(x => x !== '.');
const digits = (h, cls, p) => { const c = cells(h, cls); if (p && cls === 'carry') c.splice(c.length - p - 1, 1); return c.map(x => (x === '' ? 0 : +x)); };
if (part === 1) for (let a = 0; a <= 400; a++) for (let b = 0; b <= a; b += 3) for (const p of [0, 2]) attempt('column methods', { a, b, p }, () => {
  const h = colAdd(a, b, p), [k, x, y, z] = ['carry', 'a', 'b', 'c sum'].map(c => digits(h, c, p));
  z.forEach((d, i) => eq(x[i] + y[i] + k[i], d + 10 * (i ? k[i - 1] : 0), 'carrying'));
  const q = colSub(a, b, p), [t0, u, w, r] = ['carry', 'a', 'b', 'c sum'].map(c => cells(q, c)); if (p) t0.splice(t0.length - p - 1, 1);
  const top = t0.map((v, i) => +(v === '' ? u[i] || 0 : v));
  top.forEach((d, i) => eq(d - (w[i] || 0), +(r[i] || 0), 'borrowing')); eq(top.reduce((s, d) => s * 10 + d, 0), a, 'borrowing changed the number');
});
if (part === parts) for (let a = 1; a <= 144; a++) for (let b = 1; b <= 20; b++) for (const p of [0, 1, 2, 3, 4]) attempt('long division', { a, b, p }, () => {
  const l = longDivision(a, b, p).split('</tr>').slice(2, -1).map(text), rem = +l.pop();
  const takes = l.filter(x => x.includes('−')).map(x => +x.replace('−', '')), curs = l.filter(x => !x.includes('−')).map(Number);
  eq(takes.reduce((s, x) => s * 10 + x, 0), a * 10 ** p - rem, 'taken away'); assert(rem < b);
  takes.forEach((x, i) => { eq(x % b, 0); if (i) { const left = curs[i - 1] - x; assert(left >= 0 && left < b); eq(left, i < takes.length - 1 ? Math.floor(curs[i] / 10) : rem, 'bring down'); } });
});
if (part === parts) for (let a = 1; a <= 99; a++) for (let b = 1; b <= 99; b++) attempt('column multiplication', { a, b }, () => {
  const ps = [...colMul(a, b).matchAll(/<tr class="part[^"]*">(.*?)<\/tr>/g)].map(m => +text(m[1]).replace('+', ''));
  if (ps.length) assert.deepEqual(ps, [a * (b % 10), a * (b - b % 10)]);
});
if (faults.size) { faults.forEach((l, id) => console.log(`FAULT ${id}\n    ${l.join('\n    ')}`)); process.exit(1); }
console.log(`OK part ${part}/${parts}: ${drawn} pictures counted and correct`);
