// node tests/check.mjs          check everything
// node tests/check.mjs 1/4      part 1 of 4, so the parts can run side by side
//
// Solves every quiz question again from its wording alone, without using the lesson code,
// and checks that exactly one of the offered answers is right. Also works out every
// "=", "≈", "<" and ">" shown in headings, working, captions and formula cards.
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const read = f => fs.readFileSync(new URL('../js/' + f, import.meta.url), 'utf8');
vm.runInThisContext(read('core.js') + read('topics.js') + ';globalThis.X={TOPICS,makeQuestion,colAdd,colSub,colMul,longDivision,setNarrow}');
const { TOPICS, makeQuestion, colAdd, colSub, colMul, longDivision, setNarrow } = X;
const [part, parts] = (process.argv[2] || '1/1').split('/').map(Number);

const plain = h => h.replace(/<svg.*?<\/svg>/gs, '').replace(/<sup>(.*?)<\/sup>/g, '**($1)').replace(/<span class="fr"[^>]*><i>(.*?)<\/i><i>(.*?)<\/i><\/span>/g, '($1/$2)')
  .replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/−/g, '-').trim();
const calc = t => Function(`return ${t.replace(/,/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/²/g, '**2').replace(/³/g, '**3').replace(/√(\d+)/g, 'Math.sqrt($1)').replace(/\|(.+?)\|/g, 'Math.abs($1)').replace(/([\d.]+)% of/g, '$1/100*')}`)();
const near = (x, y) => Math.abs(x - y) < 1e-6, one = x => Math.round(x * 10) / 10;
const hcf = (a, b) => { let h = 1; for (let i = 1; i <= Math.min(a, b); i++) if (a % i === 0 && b % i === 0) h = i; return h; };
const low = (a, b) => { let m = a; while (m % b) m += a; return m; };
const prime = n => n > 1 && ![...Array(n).keys()].some(i => i > 1 && n % i === 0);
const is = v => o => near(calc(o.replace('%', '')), v);
const RULES = [                                                    // [wording, (match, raw html) => test for one option]
  [/^\((\d+)\/(\d+)\) = \(\?\/(\d+)\)$/, m => is(m[1] * m[3] / m[2])],
  [/^(\d+) ÷ (\d+) = \?$/, m => o => { const w = o.match(/^(\d+) remainder (\d+)$/); return w ? w[1] * m[2] + +w[2] === +m[1] && +w[2] < +m[2] : near(calc(o), m[1] / m[2]); }],
  [/^([^a-z]*|.*% of [\d,]+) = \?$/, m => is(calc(m[1]))],
  [/^Which sign fits\? (\S+) \? (\S+)$/, m => o => (o[0] === '<' ? calc(m[1]) < calc(m[2]) - 1e-9 : o[0] === '>' ? calc(m[1]) > calc(m[2]) + 1e-9 : near(calc(m[1]), calc(m[2])))],
  [/^What is the underlined digit worth/, (m, raw) => { const n = raw.match(/in (.*)\?/)[1].replace(/,/g, ''), i = n.replace(/<\/?u>/g, '').indexOf('.'), at = n.indexOf('<u>'); return is(n[at + 3] * 10 ** (at < i ? i - at - 1 : i - at)); }],
  [/^Round ([\d,]+) to the nearest (\d+)$/, m => is(Math.round(m[1].replace(',', '') / m[2]) * m[2])],
  [/^One circle is 1 whole\. What fraction is filled\?$/, (m, raw) => { const c = [...raw.matchAll(/cut into (\d+), (\d+) filled/g)], d = +c[0][1]; return o => { const [n, k] = o.match(/\d+/g).map(Number); return near(n / k, c.reduce((t, x) => t + +x[2], 0) / d); }; }],
  [/^One big square is 1 whole\. Which decimal is shown\?$/, (m, raw) => is([...raw.matchAll(/(\d+) squares used/g)].reduce((t, x) => t + +x[1], 0) / 100)],
  [/^Write (.*) as a decimal$/, m => is(calc(m[1]))], [/^(\d+)% as a decimal$/, m => is(m[1] / 100)], [/^([\d.]+) as a percentage$/, m => is(m[1] * 100)],
  [/^(\d+)% as a fraction$/, m => is(m[1] / 100)], [/^Is (\d+) a prime number\?$/, m => o => o.startsWith('Yes') === prime(+m[1])],
  [/a factor of (\d+)\?$/, m => o => m[1] % o === 0], [/a multiple of (\d+)\?$/, m => o => o.replace(',', '') % m[1] === 0],
  [/^Highest common factor of (\d+) and (\d+)$/, m => is(hcf(+m[1], +m[2]))], [/^Lowest common multiple of (\d+) and (\d+)$/, m => is(low(+m[1], +m[2]))],
  [/^(\d+) goes up by (\d+)%/, m => is(m[1] * (1 + m[2] / 100))], [/^(\d+) goes down by (\d+)%/, m => is(m[1] * (1 - m[2] / 100))],
  [/^What percentage is (\d+) out of (\d+)\?$/, m => is(m[1] / m[2] * 100)],
  [/^Share ([\d,]+) in the ratio (\d+) : (\d+)\. How much is the first share\?$/, m => is(m[1].replace(',', '') * m[2] / (+m[2] + +m[3]))],
  [/^(\d+) pencils cost (\d+)\. How much do (\d+)/, m => is(m[2] / m[1] * m[3])],
  [/^Find the (mean|median|range) of (.*)$/, m => { const v = m[2].split(', ').map(Number).sort((x, y) => x - y); return is({ mean: v.reduce((x, y) => x + y) / v.length, median: v[2], range: v[4] - v[0] }[m[1]]); }],
  [/^What is the opposite of (.+)\?$/, m => is(-m[1])],
  [/^A rectangle is (\d+) long and (\d+) wide. What is its (area|perimeter)/, m => is(m[3] === 'area' ? m[1] * m[2] : 2 * m[1] + 2 * m[2])],
  [/^A triangle has base (\d+) and height (\d+)/, m => is(m[1] * m[2] / 2)],
  [/^A circle has radius (\d+). Roughly what is its (area|circumference)/, m => is(one(Math.PI * (m[2] === 'area' ? m[1] ** 2 : 2 * m[1])))],
  [/^A box is (\d+) long, (\d+) wide and (\d+) high/, m => is(m[1] * m[2] * m[3])]];

// every statement on show must be true
const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹';
let facts = 0;
function ev(t) {
  t = t.trim();
  while ((t.match(/\(/g) || []).length > (t.match(/\)/g) || []).length && t[0] === '(') t = t.slice(1);
  while ((t.match(/\)/g) || []).length > (t.match(/\(/g) || []).length && t.at(-1) === ')') t = t.slice(0, -1);
  return calc(t.replace(/([\d.]+)%/g, '($1/100)'));
}
function trueFacts(html, id) {
  const text = plain(html.replace(/<table.*?<\/table>/gs, ' ; ').replace(/ &nbsp; /g, ' ; ').replace(/<span class="nb">/g, ' ; '))
    .replace(/([\d,]+) ÷ (\d+) = (\d+) remainder (\d+)/g, '$1 = $3 × $2 + $4').replace(/([\d,]+)\((\d+)\/([\d,]+)\)/g, '($1+$2/$3)').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => '**' + SUPER.indexOf(c))
    .replace(/√([\d,]+)/g, (_, n) => Math.sqrt(n.replace(/,/g, ''))).replace(/∛([\d,]+)/g, (_, n) => Math.round(Math.cbrt(n.replace(/,/g, '')) * 1e9) / 1e9)
    .replace(/π/g, String(Math.PI)).replace(/([\d,]+) : ([\d,]+)/g, '($1/$2)').replace(/ out of (?=\d)/g, ' / ').replace(/ of (?=\d)/g, ' × ')
    .replace(/ up (\d+)%/g, ' × (1 + $1/100)').replace(/ down (\d+)%/g, ' × (1 - $1/100)');
  for (const clause of text.split(/[.,;:?](?=\s|$)/)) {
    const X = '[-(|]*\\d[\\d\\s,.()+\\-×÷/%|*]*';
    for (const [m] of clause.matchAll(new RegExp(`${X}(?:[=≈<>]\\s*${X})+`, 'g'))) {
      const bits = m.split(/([=≈<>])/);
      for (let i = 1; i < bits.length; i += 2) {
        let l, r; try { l = ev(bits[i - 1]); r = ev(bits[i + 1]); } catch { assert.fail(`${id}: cannot work out "${m}" in "${text}"`); }
        const op = bits[i], places = (bits[i + 1].match(/\.(\d+)/) || ['', ''])[1].length, slack = id === 'place-value/rounding' ? 50 : 0.5 * 10 ** -places * (/%/.test(bits[i + 1]) ? 0.01 : 1);
        const ok = op === '=' ? Math.abs(l - r) < 1e-6 : op === '<' ? l < r - 1e-9 : op === '>' ? l > r + 1e-9 : Math.abs(l - r) <= slack + 1e-9 && Math.abs(l - r) > 1e-9;
        assert(ok, `${id}: false statement "${m.trim()}" in "${text.trim()}"`); facts++;
      }
    }
  }
}
// formulas with letters: put in every mix of small numbers and see that they always hold
let formulas = 0;
function identity(html, id) {
  const src = html.replace(/<\/var><var>/g, '</var> × <var>').replace(/<\/var><span class="fr"/g, '</var> + <span class="fr"')    // ab means a × b; 2½ means 2 + ½
    .replace(/<span class="fr"[^>]*><i>(.*?)<\/i><i>(.*?)<\/i><\/span>/g, '(($1)/($2))');
  for (const one of src.split(' &nbsp; ')) {
    const wordy = plain(one.replace(/<sup>.*?<\/sup>/g, '').replace(/<var>.*?<\/var>/g, '1')).replace(/HCF|LCM| of |[Ii]f |,? then | when |π/g, ' ');
    if (!/[=<>]/.test(wordy) || /[a-z]/i.test(wordy)) continue;      // written in words, or a recipe with no equals sign
    let held = 0;
    for (const a of [1, 2, 3, 5]) for (const b of [1, 2, 3, 5]) for (const c of [1, 2, 3, 5]) for (const d of [1, 2, 4, 6]) for (const [m, n] of [[3, 2], [2, 1]]) {
      const v = { a, b, c, d, m, n, r: 3, ...(one.includes('<var>r</var>') ? { d: 6 } : {}) };
      const t = plain(one.replace(/<sup>(.*?)<\/sup>/g, (_, p) => `<sup>${p.replace(/[mn]/g, x => v[x])}</sup>`).replace(/<var>(.)<\/var>/g, (_, x) => `(${v[x]})`))
        .replace(/HCF/g, hcf(a, b)).replace(/LCM/g, low(a, b)).replace(/π/g, Math.PI).replace(/\((\d+)\)%/g, '($1/100)').replace(/ of /g, ' × ')
        .replace(/√/g, 'Math.sqrt').replace(/∛/g, 'Math.cbrt').replace(/⁰/g, '**0').replace(/¹/g, '**1');
      const side = x => { const p = x.split(' : '); return p.length === 2 ? calc(p[0]) / calc(p[1]) : calc(x); };
      const holds = x => { const p = x.split(/ ([=<>]) /); return p.every((_, i) => i % 2 === 0 || (p[i] === '=' ? near(side(p[i - 1]), side(p[i + 1])) : p[i] === '<' ? side(p[i - 1]) < side(p[i + 1]) - 1e-9 : side(p[i - 1]) > side(p[i + 1]) + 1e-9)); };
      const when = t.split(' when '), then = t.match(/^[Ii]f (.*?),? then (.*)$/);
      const ok = when[1] ? holds(when[0]) === holds(when[1]) : then ? !holds(then[1]) || holds(then[2]) : holds(t);
      assert(ok, `${id}: formula fails for a=${a}, b=${b}, c=${c}, d=${v.d}: ${t}`);
      held++;
    }
    assert(held); formulas++;
  }
}
function allTrue(v, id) {
  trueFacts(v.eq, id); v.steps.forEach(x => trueFacts(x, id));
  for (const [, c] of v.pic.matchAll(/<p class="cap">(.*?)<\/p>/gs)) trueFacts(c, id);
  for (const h of [v.pic, ...v.steps]) { const rungs = [...h.matchAll(/<div class="rung.*?<b>(.*?)<\/b><\/div>/gs)].map(x => ev(plain(x[1]))); rungs.forEach(x => { assert.equal(x, rungs[0], `${id}: lines of working disagree`); facts++; }); }
}
function noJunk(v, id) {
  allTrue(v, id);
  for (const [k, h] of Object.entries({ eq: v.eq, pic: v.pic, say: v.say, steps: v.steps.join() })) {
    const at = h ? h.search(/NaN|undefined|Infinity|null|\[object|\d\.\d{7}/) : 0;
    if (k !== 'pic' ? at !== -1 : /NaN|undefined|Infinity|null|\[object/.test(h)) assert.fail(`${id}: bad ${k}: ${h && h.slice(Math.max(0, at - 60), at + 40)}`);
  }
}

let n = 0, asked = 0, views = 0;
const faults = new Map();                                          // first few faults of each lesson, so one run shows them all
const attempt = (id, f) => { try { f(); } catch (e) { const l = faults.get(id) || []; if (l.length < 4 && !l.includes(e.message)) faults.set(id, [...l, e.message]); } };
for (const t of TOPICS) for (const b of t.tabs) {
  if (n++ % parts !== part - 1) continue;
  const id = `${t.id}/${b.id}`;
  assert(b.rules.length, `${id}: no formulas`);
  b.rules.forEach(r => attempt(id, () => { if (r.f.includes('<var>')) identity(r.f, id); else trueFacts(r.f, id + ' formula'); trueFacts(r.e, id + ' example'); }));
  for (const lv of ['easy', 'medium', 'hard']) for (let i = 0; i < 400; i++) attempt(id, () => {
    setNarrow(i % 2 === 1);
    const k = makeQuestion(b, lv), q = plain(k.q); asked++;
    if (b.ok) assert(b.ok(k.s), `${id}: dull numbers slipped through`);
    assert(k.fixed || k.opts.length === 4, `${id}: only ${k.opts.length} options`);
    assert.equal(new Set(k.opts).size, k.opts.length, `${id}: repeated option`);
    const found = RULES.map(([re, f]) => [q.match(re), f]).find(x => x[0]);
    assert(found, `${id}: checker cannot read "${q}"`);
    const right = k.opts.filter(o => found[1](found[0], k.q)(plain(o)));
    assert.deepEqual(right, [k.a], `${id} ${lv}: "${q}" says ${plain(k.a)}, checker says ${right.map(plain)} from ${k.opts.map(plain)}`);
    noJunk(b.view(k.s), id);
  });
  // every slider at both ends, in every combination
  const combos = b.controls.map(c => (c.opts ? c.opts.map(o => o[0]) : [c.min, c.max])).reduce((acc, e) => acc.flatMap(x => e.map(v => [...x, v])), [[]]);
  for (const c of combos) for (const small of [false, true]) attempt(id, () => { setNarrow(small); const s = { ...b.init }; b.controls.forEach((k, i) => { s[k.key] = c[i]; }); b.norm?.(s, b.controls[0].key, { ...b.init }); noJunk(b.view(s), id); views++; });
}

// written methods: read the digits back out of the tables
const text = h => h.replace(/<[^>]+>/g, ''), sum = h => +text(h.match(/<tr class="c sum">(.*?)<\/tr>/)[1]);
if (part === 1) for (let a = 0; a <= 400; a += 3) for (let b = 0; b <= a; b += 7) {
  assert.equal(sum(colAdd(a, b)), a + b); assert.equal(sum(colSub(a, b)), a - b);
  assert.equal(sum(colAdd(a, b, 2)), (a + b) / 100); assert.equal(sum(colSub(a, b, 2)), (a - b) / 100);
}
if (part === 1) for (let a = 1; a <= 99; a++) for (let b = 1; b <= 99; b++) {
  const h = colMul(a, b), ps = [...h.matchAll(/<tr class="part[^"]*">(.*?)<\/tr>/g)].map(m => +text(m[1]).replace('+', ''));
  assert.equal(sum(h), a * b); if (ps.length) assert.equal(ps[0] + ps[1], a * b);
}
if (part === parts) for (let a = 1; a <= 144; a++) for (let b = 1; b <= 20; b++) for (const p of [0, 1, 2, 3]) {
  const h = longDivision(a, b, p).split('</tr>').map(text), whole = Math.floor(a * 10 ** p / b);
  assert.equal(+h[0], +(whole / 10 ** p).toFixed(p), `${a}÷${b} to ${p} places`); assert.equal(+h.at(-2), a * 10 ** p - whole * b, `${a}÷${b} remainder`);
  if (p) assert.match(h[0], /^\d+\.\d+$/);
}
if (faults.size) { faults.forEach((l, id) => console.log(`FAULT ${id}\n    ${l.join('\n    ')}`)); process.exit(1); }
console.log(`OK part ${part}/${parts}: ${asked} questions solved again and matched, ${views} extreme pictures drawn, ${facts} statements worked out, ${formulas} letter formulas tried with 512 sets of numbers`);
