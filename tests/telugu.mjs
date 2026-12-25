// node tests/telugu.mjs          the Telugu version says the same as the English one
// node tests/telugu.mjs 1/4      part 1 of 4, so the parts can run side by side
//
// 1. Every English text in the code has its Telugu in js/te.js, and js/te.js has no line that nothing uses.
// 2. Each Telugu line keeps the gaps, numbers, signs, sums and bold words of its English, and drops no word that can change.
// 3. Every lesson is run in both languages with the same luck. Both must show the same numbers in the same colours,
//    the same pictures and the same right answer, and no English word may be left in the Telugu.
//    Sentences such as "9 నుండి 4 తీసివేస్తే 5" are worked out, so their numbers cannot trade places.
import assert from 'node:assert/strict';
import { read, scripts, world, part, mine, attempt, finish } from './load.mjs';
const NAMES = 'LANGUAGES, TOPICS, SLIDES, WAYS, THING_NAMES, T, num, words, makeQuestion, deckFor, setNarrow, newThing, seed';
const LUCK = 'let luck = 1; const seed = n => { luck = n * 7919 + 1; }; Math.random = () => (luck = luck * 48271 % 2147483647) / 2147483647;';
const en = world('en', NAMES, LUCK), te = world('te', NAMES, LUCK), telugu = te.LANGUAGES.te.text;

/* ---------- the texts in a script: T`…`, T('…') and plural(n, 'one', 'many') ---------- */
const gapsAt = {};                                                 // the code in the gaps of a T`…`, once for each place that uses it
function textsIn(src) {
  const found = new Set(), close = { '(': ')', '[': ']', '{': '}' };
  const quoted = i => { const q = src[i]; let s = ''; for (i++; src[i] !== q; i++) s += src[i] === '\\' ? src[++i] : src[i]; return [s, i]; };
  const template = i => { let s = ''; const gaps = []; for (i++; src[i] !== '`'; i++) { if (src[i] === '$' && src[i + 1] === '{') { const from = i + 2; i = skip(from, '}'); s += `{${gaps.push(src.slice(from, i)) - 1}}`; } else s += src[i] === '\\' ? src[++i] : src[i]; } return [s, i, gaps]; };
  /* goes to the closing bracket and gives the texts it passes to see */
  function skip(i, end, see = () => {}) {
    for (; src[i] !== end; i++) {
      assert(i < src.length, 'a bracket that never closes');
      if (close[src[i]]) i = skip(i + 1, close[src[i]]);
      else if (src[i] === '`') i = template(i)[1];
      else if (src[i] === "'" || src[i] === '"') { const [s, to] = quoted(i); see(s); i = to; }
    }
    return i;
  }
  for (const m of src.matchAll(/(?<![\w.])(T`|T\(|plural\()/g)) {
    if (m[0] === 'T`') { const [s, , gaps] = template(m.index + 1); found.add(s); (gapsAt[s] = gapsAt[s] || []).push(gaps); }
    else { const said = []; skip(m.index + m[0].length, ')', s => said.push(s)); if (m[0] === 'plural(' && said.length === 1) said.push(said[0] + 's'); said.forEach(s => found.add(s)); }
  }
  return found;
}
const used = new Set([...read('index.html').matchAll(/data-t>([^<]+)</g)].map(m => m[1]));
for (const f of scripts.filter(f => !/js\/(lang|te)\.js/.test(f))) textsIn(read(f).replace(/^\s*(\/\*.*?\*\/|\/\/.*)$/gms, '')).forEach(k => used.add(k));
Object.values(en.WAYS).forEach(w => used.add(w[0])); Object.values(en.THING_NAMES).flat().forEach(k => used.add(k));

/* ---------- one line at a time ---------- */
const sorted = l => [...l].sort().join('  '), GAP = /\{(\d+)(?:#|:[^|{}]*\|[^{}]*)?\}/g;
const digits = s => (s.replace(/\bnowhere\b/g, '0').match(/\d[\d,]*(?:\.\d+)?/g) || []).map(x => x.replace(/,/g, ''));
const keeps = {
  gaps: s => sorted(new Set([...s.matchAll(GAP)].map(m => m[1]))), numbers: s => sorted(digits(s.replace(GAP, ' '))), 'bold words and spaces': s => sorted(s.match(/<[^>]+>|&\w+;/g) || []),
  signs: s => sorted(s.replace(GAP, ' ').match(/[=+−×÷√∛≈π²³%°]/g) || [])
};
const sums = s => (s.replace(GAP, (m, i) => (m.includes(':') ? '¦' : `{${i}}`)).match(/[({|√∛]*[{\d](?:[\d,.}{()²³%|]| [=+−×÷≈] | ?&[lg]t; ?)*/g) || []).filter(x => / [=+−×÷≈] /.test(x)).map(x => x.replace(/[,.\s]+$/, ''));
if (part === 1) {
  attempt('js/te.js', () => {
    assert.deepEqual([...used].filter(k => !(k in telugu)), [], 'these texts have no Telugu:');
    assert.deepEqual(Object.keys(telugu).filter(k => !used.has(k)), [], 'nothing uses these lines any more:');
  });
  for (const [key, said] of Object.entries(telugu)) attempt(`js/te.js: ${key}`, () => {
    const from = key.split('||')[0];
    assert(!/[{}]/.test(said.replace(GAP, '')), `broken { }: ${said}`);
    for (const k in keeps) assert.equal(keeps[k](said), keeps[k](from), `other ${k} than the English: ${said}`);
    /* "3 of 20 = …" and "80 up 25% = …" put their numbers in another order in Telugu, so there the sum is compared from its = on */
    if (!/ of .* = .* of /.test(from)) for (const x of sums(from)) assert(said.includes(/ (of|up|down) $/.test(from.slice(0, from.indexOf(x))) ? x.slice(x.indexOf('=')) : x), `the sum ${x} is not in: ${said}`);
  });
  /* {0#} drops the word in the gap, so the Telugu writes that word itself. Then the code must always put the same word there */
  for (const [key, said] of Object.entries(telugu)) for (const [, n] of said.matchAll(/\{(\d+)#\}/g)) attempt(`js/te.js: ${key}`, () => {
    const word = new Set(gapsAt[key].map(gaps => (gaps[n].match(/'[^']+'/g) || []).join()));
    assert(word.size === 1 && !word.has(''), `{${n}#} is not possible here, the code puts different words in that gap (${[...word].join(' or ')}): ${said}`);
  });
  attempt('numbers in words', () => {
    const said = { 0: 'సున్నా', 7: 'ఏడు', 10: 'పది', 14: 'పద్నాలుగు', 20: 'ఇరవై', 21: 'ఇరవై ఒకటి', 99: 'తొంభై తొమ్మిది', 100: 'వంద', 101: 'నూట ఒకటి', 118: 'నూట పద్దెనిమిది', 200: 'రెండు వందలు', 205: 'రెండు వందల ఐదు', 1000: 'వెయ్యి', 1040: 'వెయ్యి నలభై', 3000: 'మూడు వేలు', 9876: 'తొమ్మిది వేల ఎనిమిది వందల డెబ్బై ఆరు' };
    for (const n in said) assert.equal(te.words(+n), said[n]);
  });
  attempt('endings after numbers', () => {
    const { polish } = te.LANGUAGES.te;
    for (const n of ['1', '8', '9', '10', '18', '19', '20', '50', '61', '1,000', '0.1', '2.08', '−9', '(−1)', '<b class="a">10</b>', '1,28,329']) assert.equal(polish(`${n} కు, ${n} ను.`), `${n} కి, ${n} ని.`);
    for (const n of ['0', '2', '7', '11', '12', '17', '24', '100', '113', '200', '2,000', '0.5', '1.10', '−3', '(−6)', '<b class="b">12</b>']) assert.equal(polish(`${n} కి, ${n} ని.`), `${n} కు, ${n} ను.`);
    assert.equal(polish('8 కుడి 9 నుండి 10 కూడండి'), '8 కుడి 9 నుండి 10 కూడండి');
  });
}

/* ---------- every lesson in both languages ---------- */
const labels = h => [...h.matchAll(/ (?:aria-label|title)="([^"]*)"/g)].map(m => m[1]), bare = h => h.replace(/ (?:aria-label|title)="[^"]*"/g, '');
const all = h => `${bare(h).replace(/<[^>]+>/g, ' ')} ${labels(h).join(' ')}`.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const coloured = h => sorted([...h.matchAll(/<b class="([abc])">(.*?)<\/b>/gs)].map(([, k, x]) => k + digits(all(x)).join('/')));
/* where a word sits and how big it is may depend on its length, and a full stop is kept beside a fraction only in English */
const picture = h => sorted((bare(h).match(/<[^>]+>/g) || []).filter(t => t !== '</span>' && t !== '<span class="nw">').map(t => t.replace(/^<(text|svg) .*/s, '<$1>')));
/* what a Telugu sentence says about its numbers must be true, so two numbers cannot trade places in a corrected line */
const N = '(\\(?−?\\d+(?:,\\d+)*(?:\\.\\d+)?\\)?(?:‹\\d+/\\d+›)?|‹\\d+/\\d+›)', CLAIMS = [
  [`${N}(?:°C)? కంటే ${N}(?:°C)? (?:చిన్నది|తక్కువ)`, (a, b) => b < a],
  [`${N}(?:°C)? కంటే ${N}(?:°C)? (?:పెద్దది|ఎక్కువ|వెచ్చగా|ఇంకా కుడి)`, (a, b) => b > a],
  [`${N}(?: ముక్కలు?)?, (?:ఇంకా )?${N}(?: ముక్కలు?)? కలిపితే ${N}`, (a, b, c) => near(a + b, c)],
  [`${N}(?: ముక్కల)? నుండి ${N}(?: ముక్కలు?)? తీసివేస్తే ${N}(?![\\d,.‹]| లో)`, (a, b, c) => near(a - b, c)],
  [`${N} ముక్కల నుండి ${N} ముక్కలు? తీసివేస్తే ${N} లో ${N}`, (a, b, whole, c) => near(a - b, c)],
  [`${N} చొప్పున ${N} [^\\d‹.]+? (?:కలిపితే|వేస్తే) ${N}`, (a, b, c) => near(a * b, c)],
  [`${N} (?:ను|ని) ${N} తో గుణిస్తే ${N}`, (a, b, c) => near(a * b, c)],
  [`${N} (?:ను|ని) ${N} తో భాగిస్తే ${N}`, (a, b, c) => near(a / b, c)],
  [`${N} లో ${N}(?:%| శాతం) (?:= )?${N}(?![\\d,.%‹]| [×÷]| లో)`, (a, b, c) => near(a * b / 100, c)],
  [`${N} లో ${N}% కనుక్కోండి: ${N} × ${N}`, (a, b, c, d) => a === c && b === d],
  [`${N} లో ${N} శాతం ${N}\\. దాన్ని కలిపితే ${N}`, (a, b, c, d) => near(a + c, d)],
  [`${N} లో ${N} శాతం ${N}\\. దాన్ని తీసివేస్తే ${N}`, (a, b, c, d) => near(a - c, d)],
  [`${N}(?:%| శాతం) లో ${N}`, () => false],                              // 100 లో 25%, never 25% లో 100
  [`${N} లో ${N} (?:=|అంటే) ${N}(?:%| శాతం)`, (a, b, c) => near(b / a * 100, c)],
  [`${N} (?:ను|ని) దగ్గరి ${N} (?:కు|కి) సవరిస్తే ${N}`, (a, b, c) => near(Math.floor(a / b + 0.5) * b, c)]
].map(([say, holds]) => [new RegExp(say, 'g'), holds]);
const near = (a, b) => Math.abs(a - b) < 1e-9, worth = x => { const [, minus, whole, top, bottom] = /^\(?(−?)([\d,.]*)\)?(?:‹(\d+)\/(\d+)›)?$/.exec(x); return (minus ? -1 : 1) * ((+whole.replace(/,/g, '') || 0) + (top ? top / bottom : 0)); };
let texts = 0, claims = 0;
function holdsTrue(html) {
  const said = bare(html).replace(/<svg.*?<\/svg>/gs, ' ').replace(/<span class="fr"[^>]*><i>(\d+)<\/i><i>(\d+)<\/i><\/span>/g, '‹$1/$2›').replace(/<[^>]+>|&nbsp;/g, ' ').replace(/\s+/g, ' ').replace(/ (?=[,.‹°%])/g, '');
  for (const [re, holds] of CLAIMS) for (const [all, ...n] of said.matchAll(re)) { claims++; assert(holds(...n.map(worth)), `not true: ${all}`); }
}
function same(what, a, b) {
  if (a === undefined && b === undefined) return;
  texts++;
  holdsTrue(b);
  const [x, y] = [a, b].map(h => all(h).replace(/S\.R\.Maths|BODMAS|PEMDAS|\b[a-d]{2}\b/g, '')), left = y.match(/[A-Za-z]{2,}/g);      // ad and bc are letters multiplied
  assert(!left, `English left in ${what}: ${left}: ${y}`);
  assert.equal(sorted(digits(y)), sorted(digits(x)), `other numbers in ${what}: ${y.trim()} | ${x.trim()}`);
  assert.equal(coloured(b), coloured(a), `other colours in ${what}: ${y.trim()} | ${x.trim()}`);
  assert.equal(picture(b), picture(a), `another picture in ${what}: ${y.trim()} | ${x.trim()}`);
  assert(!/[\u0C00-\u0C7F]/.test(x) && (!/[a-z]{3,}/i.test(x.replace(/\band\b/g, '')) || /[\u0C00-\u0C7F]/.test(y)), `not in Telugu: ${what}: ${y}`);
}
const both = f => [en, te].map(f);
en.TOPICS.forEach((t, i) => t.tabs.forEach((tab, j) => {
  if (!mine()) return;
  const id = `${t.id}/${tab.id}`, lesson = w => w.TOPICS[i].tabs[j], each = (what, f) => { const [a, b] = both(f); assert.equal(b.length, a.length, `${what}: ${a.length} in English, ${b.length} in Telugu`); a.forEach((x, k) => same(what, x, b[k])); };
  attempt(id, () => {
    each('the names', w => [w.TOPICS[i].name, w.TOPICS[i].intro, w.TOPICS[i].group, lesson(w).name, w.SLIDES[id].key, ...(lesson(w).sizes || []), ...lesson(w).controls.flatMap(c => [c.label, ...(c.opts || []).map(o => String(o[1]))]), ...lesson(w).rules.flatMap(r => [r.n, r.f, r.e || ''])]);
  });
  for (const level of ['easy', 'medium', 'hard']) for (let n = 0; n < 60; n++) attempt(id, () => {
    const [q, r] = both(w => { w.seed(n); w.setNarrow(n % 2 === 1); w.newThing(); return w.makeQuestion(lesson(w), level); });
    assert.deepEqual(JSON.stringify(r.s), JSON.stringify(q.s), 'the two languages did not get the same numbers');
    same('the question', q.q, r.q); same('the hint', q.hint, r.hint); q.opts.forEach((o, k) => same('an answer', o, r.opts[k]));
    assert.equal(r.opts.indexOf(r.a), q.opts.indexOf(q.a), `another right answer: ${r.q}`);
    each('Play', w => { const v = lesson(w).view(q.s); return [v.eq, v.say, ...v.steps, ...v.ways.map(x => x.draw())]; });
    each('the slides', w => { w.seed(n); return w.SLIDES[id].show(w.deckFor(lesson(w), id, level, n > 0)).flatMap(([say, pic, sum]) => [say, pic, sum || '']); });
  });
}));
finish(`${texts} texts the same in both languages, ${claims} statements worked out in Telugu`);
