// node tests/check.mjs          check everything
// node tests/check.mjs 1/8      part 1 of 8, so the parts can run side by side
//
// Solves every quiz question again from its wording alone, without using the lesson code, and checks that
// exactly one of the offered answers is right. Also works out every "=", "≈", "<" and ">" shown in headings,
// working, captions, slides and formula cards, and checks that each size of number is what its name says.
import assert from 'node:assert/strict';
import { load, part, parts, mine, attempt, finish } from './load.mjs';
const { TOPICS, SLIDES, makeQuestion, randomState, limits, shown, deckFor, colAdd, colSub, colMul, longDivision, setNarrow } = load('en', 'TOPICS, SLIDES, makeQuestion, randomState, limits, shown, deckFor, colAdd, colSub, colMul, longDivision, setNarrow');

const plain = h => h.replace(/<svg.*?<\/svg>/gs, '').replace(/<sup>(.*?)<\/sup>/g, '**($1)').replace(/<span class="fr"[^>]*><i>(.*?)<\/i><i>(.*?)<\/i><\/span>/g, (_, n, d) => `(${[n, d].map(x => (/ [+×÷−] /.test(x) ? `(${x})` : x)).join('/')})`)
  .replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/−/g, '-').trim();
const calc = t => Function(`return ${t.replace(/,/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/²/g, '**2').replace(/³/g, '**3').replace(/√(\d+)/g, 'Math.sqrt($1)').replace(/\|(.+?)\|/g, 'Math.abs($1)').replace(/([\d.]+)% of/g, '$1/100*')}`)();
const near = (x, y) => Math.abs(x - y) < 1e-6, one = x => Math.round(x * 10) / 10;
const hcf = (a, b) => { let h = 1; for (let i = 1; i <= Math.min(a, b); i++) if (a % i === 0 && b % i === 0) h = i; return h; };
const low = (a, b) => { let m = a; while (m % b) m += a; return m; };
const prime = n => n > 1 && ![...Array(n).keys()].some(i => i > 1 && n % i === 0);
const is = v => o => near(calc(o.replace('%', '')), v);
const RULES = [                                                    // [wording, (match, raw html) => test for one option]
  [/^How many are there\?$/, (m, raw) => is((raw.match(/class="an thing"/g) || raw.match(/<circle class="an"/g)).length)],
  [/^(\d+) \+ \? = (\d+)$/, m => is(m[2] - m[1])],
  [/^\((\d+)\/(\d+)\) = \(\?\/(\d+)\)$/, m => is(m[1] * m[3] / m[2])],
  [/^(\d+) ÷ (\d+) = \?$/, m => o => { const w = o.match(/^(\d+) remainder (\d+)$/); return w ? w[1] * m[2] + +w[2] === +m[1] && +w[2] < +m[2] : near(calc(o), m[1] / m[2]); }],
  [/^([^a-z]*|.*% of [\d,]+) = \?$/, m => is(calc(m[1]))],
  [/^Which sign fits\? (\S+) \? (\S+)$/, m => o => (o[0] === '<' ? calc(m[1]) < calc(m[2]) - 1e-9 : o[0] === '>' ? calc(m[1]) > calc(m[2]) + 1e-9 : near(calc(m[1]), calc(m[2])))],
  [/^What is the underlined digit worth/, (m, raw) => { const n = raw.match(/in (.*)\?/)[1].replace(/,/g, ''), i = `${n.replace(/<\/?u>/g, '')}.`.indexOf('.'), at = n.indexOf('<u>'); return is(n[at + 3] * 10 ** (at < i ? i - at - 1 : i - at)); }],
  [/^Round ([\d,]+) to the nearest (\d+)$/, m => is(Math.round(m[1].replace(',', '') / m[2]) * m[2])],
  [/^One circle is 1 whole\. What fraction is filled\?$/, (m, raw) => { const c = [...raw.matchAll(/cut into (\d+), (\d+) filled/g)], d = +c[0][1]; return o => { const [n, k] = o.match(/\d+/g).map(Number); return near(n / k, c.reduce((t, x) => t + +x[2], 0) / d); }; }],
  [/^One big square is 1 whole\. Which decimal is shown\?$/, (m, raw) => is([...raw.matchAll(/(\d+) squares? used/g)].reduce((t, x) => t + +x[1], 0) / 100)],
  [/^Write (.*) as a decimal$/, m => is(calc(m[1]))], [/^(\d+)% as a decimal$/, m => is(m[1] / 100)], [/^([\d.]+) as a percentage$/, m => is(m[1] * 100)],
  [/^(\d+)% as a fraction$/, m => is(m[1] / 100)], [/^Is (\d+) a prime number\?$/, m => o => o.startsWith('Yes') === prime(+m[1])],
  [/a factor of (\d+)\?$/, m => o => m[1] % o === 0], [/a multiple of (\d+)\?$/, m => o => o.replace(',', '') % m[1] === 0],
  [/^Highest common factor of (\d+) and (\d+)$/, m => is(hcf(+m[1], +m[2]))], [/^Lowest common multiple of (\d+) and (\d+)$/, m => is(low(+m[1], +m[2]))],
  [/^(\d+) goes up by (\d+)%/, m => is(m[1] * (1 + m[2] / 100))], [/^(\d+) goes down by (\d+)%/, m => is(m[1] * (1 - m[2] / 100))],
  [/^What percentage is (\d+) out of (\d+)\?$/, m => is(m[1] / m[2] * 100)],
  [/^Share ([\d,]+) in the ratio (\d+) : (\d+)\. How much is the first share\?$/, m => is(m[1].replace(',', '') * m[2] / (+m[2] + +m[3]))],
  [/^(\d+) pencils? costs? (\d+)\. How much do(?:es)? (\d+)/, m => is(m[2] / m[1] * m[3])],
  [/^Find the (mean|median|range) of (.*)$/, m => { const v = m[2].split(', ').map(Number).sort((x, y) => x - y); return is({ mean: v.reduce((x, y) => x + y) / v.length, median: v[2], range: v[4] - v[0] }[m[1]]); }],
  [/^What is the opposite of (.+)\?$/, m => is(-m[1])],
  [/^A rectangle is (\d+) long and (\d+) wide. What is its (area|perimeter)/, m => is(m[3] === 'area' ? m[1] * m[2] : 2 * m[1] + 2 * m[2])],
  [/^A triangle has base (\d+) and height (\d+)/, m => is(m[1] * m[2] / 2)],
  [/^A circle has radius (\d+). Roughly what is its (area|circumference)/, m => is(one(Math.PI * (m[2] === 'area' ? m[1] ** 2 : 2 * m[1])))],
  [/^A box is (\d+) long, (\d+) wide and (\d+) high/, m => is(m[1] * m[2] * m[3])]];

/* ---------- every statement on show must be true ---------- */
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
  for (const [m, a, b, c] of text.matchAll(/(?<![\d,.] ?[+×÷=-] |[\d.,])([\d,.]+) and ([\d,.]+)(?: more| together| blue)? makes? ([\d,.]*\d)/g)) { assert(near(calc(a) + calc(b), calc(c)), `${id}: false statement "${m}" in "${text}"`); facts++; }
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
const captions = h => [...h.matchAll(/<p class="cap">(.*?)<\/p>|<div class="row-l">(.*?)<\/div>|<figcaption>(.*?)<\/figcaption>/gs)].map(m => m[1] ?? m[2] ?? m[3]);
/* the lines of a worked calculation, one under another, must all have the same value */
function sameLines(h, id) { const r = [...h.matchAll(/<div class="rung.*?<b>(.*?)<\/b><\/div>/gs)].map(x => plain(x[1])).filter(x => !x.includes('?')).map(ev); r.forEach(x => { assert.equal(x, r[0], `${id}: lines of working disagree`); facts++; }); }
const clean = (h, id, what) => { const at = h.search(/NaN|undefined|Infinity|null|\[object/); assert(at < 0, `${id}: bad ${what}: ${h.slice(Math.max(0, at - 60), at + 40)}`); };
const MANY = 'things|fingers|pieces|slices|squares|cubes|counters|dots|rows|columns|plates|groups|jumps|steps|hops|parts|places|tens|ones|hundreds|tenths|hundredths|thousandths|units|layers|strips|litres|degrees|rupees|pencils|copies|zeros|hours';
const tidy = (h, id, what) => {
  clean(h, id, what);
  const t = plain(h.replace(/<table.*?<\/table>/gs, '▦'));
  assert(!/\d\.\d{7}/.test(t), `${id}: a number too long in ${what}: ${t}`);
  assert(!/ [.,](\s|$)|\(\)/.test(t) && (!/: *$/.test(t) || what === 'slide text'), `${id}: something is missing in ${what}: ${t}`);
  assert(!new RegExp(`(?<![\\d.,/-])1 (?:\\w+ )?(?:${MANY})\\b|\\bare 1 (?:left|more|out)|(?<![\\d.,/-])1 are left`).test(t), `${id}: "1" with a word for many in ${what}: ${t}`);
};

/* ---------- formulas with letters: put in every mix of small numbers and see that they always hold ---------- */
let formulas = 0, wordy = 0;
/* formulas written in words, each tried with these numbers. One without "=" must come to the number called is */
const IN_WORDS = {
  'b = whole - a': { whole: 10, a: 3, b: 7 }, 'addend + addend = sum': { addend: 4, sum: 8 }, 'minuend - subtrahend = difference': { minuend: 9, subtrahend: 4, difference: 5 }, 'factor × factor = product': { factor: 3, product: 9 },
  'dividend ÷ divisor = quotient': { dividend: 12, divisor: 4, quotient: 3 }, 'dividend = divisor × quotient + remainder': { dividend: 14, divisor: 4, quotient: 3, remainder: 2 }, 'digit × place = value': { digit: 3, place: 100, value: 300 },
  'top ÷ bottom': { top: 3, bottom: 4, is: 0.75 }, '(percent/100) × number': { percent: 30, number: 200, is: 60 }, '(part/whole) × 100%': { part: 12, whole: 40, is: 0.3 }, 'whole = part ÷ percent × 100': { part: 12, percent: 30, whole: 40 },
  'new = start × ((100 + percent)/100)': { new: 100, start: 80, percent: 25 }, '((new - old)/old) × 100%': { new: 100, old: 80, is: 0.25 }, 'profit = selling price - cost price': { profit: 20, 'selling price': 100, 'cost price': 80 }, '(profit/cost price) × 100%': { profit: 20, 'cost price': 80, is: 0.25 },
  '((principal × rate × time)/100)': { principal: 1000, rate: 5, time: 2, is: 100 }, 'new = start × ((100 - percent)/100)': { new: 48, start: 60, percent: 20 }, '((old - new)/old) × 100%': { old: 60, new: 48, is: 0.2 }, 'sale price = price - discount': { 'sale price': 45, price: 50, discount: 5 },
  '((cost price - selling price)/cost price) × 100%': { 'cost price': 80, 'selling price': 60, is: 0.25 }, 'total ÷ (sum of the parts)': { total: 25, 'sum of the parts': 5, is: 5 }, 'number of parts × one part': { 'number of parts': 2, 'one part': 5, is: 10 },
  'cost of many = (total cost/how many) × how many you want': { 'cost of many': 28, 'total cost': 12, 'how many': 3, 'how many you want': 7 }, 'speed = distance ÷ time': { speed: 60, distance: 120, time: 2 }, 'distance = speed × time': { speed: 60, distance: 120, time: 2 },
  '(sum of all the values/how many values)': { 'sum of all the values': 15, 'how many values': 5, is: 3 }, 'biggest - smallest': { biggest: 4, smallest: 1, is: 3 }, 'length × width': { length: 4, width: 3, is: 12 }, '2 × (length + width)': { length: 4, width: 3, is: 14 }, 'area = side²': { area: 25, side: 5 },
  'perimeter = 4 × side': { perimeter: 20, side: 5 }, '(1/2) × base × height': { base: 8, height: 5, is: 20 }, 'base × height': { base: 8, height: 5, is: 40 }, '(1/2) × (a + b) × height': { a: 3, b: 5, height: 4, is: 16 }, 'π × r²': { r: 2, π: 3.14, is: 12.56 },
  'length × width × height': { length: 4, width: 3, height: 2, is: 24 }, '2 × (lw + wh + lh)': { lw: 12, wh: 6, lh: 8, is: 52 }, 'volume = side³': { volume: 27, side: 3 }, 'surface area = 6 × side²': { 'surface area': 54, side: 3 }
};
function inWords(html, id) {
  const t = plain(html), is = IN_WORDS[t];
  if (!is) {                                                        // letter formulas are tried below, and a rule told in words is no formula
    const word = (t.replace(/HCF|LCM|\b(when|then|too|and)\b/gi, '').match(/[a-z]{3,}/i) || [])[0], sentence = /^(left|right) = 10 times|distance from|digits after|^\(numerator|^places in|same|remainder$|round (up|down)$|^(negative|add|brackets|square|cube)\b/i.test(t);
    assert(!word || sentence || !/ [=+×÷-] |\w\/\w/.test(t), `${id}: the test has no numbers for the formula "${t}"`);
    return;
  }
  const [l, r] = Object.keys(is).sort((x, y) => y.length - x.length).reduce((x, w) => x.split(w).join(`(${is[w]})`), t).split(' = ').map(ev);
  assert(near(l, r ?? is.is), `${id}: "${t}" fails: ${l} is not ${r ?? is.is}`); wordy++;
}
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

/* ---------- what each name for a size promises ---------- */
const every = f => s => Object.values(s).every(f), tens = x => near(x * 10, Math.round(x * 10));
const PROMISE = {
  'To 10': s => s.n <= 10, 'To 20': s => s.n > 10 && s.n <= 20, 'To 100': s => s.n > 20 && s.n <= 100,
  '1 digit': every(x => x < 10), '2 digits': s => s.a > 9 && s.a < 100 && s.b < 100, '3 digits': s => s.a > 99 && s.a < 1000, 'Up to 12': every(x => x <= 12),
  'Tens and ones': s => s.p1 && s.p0 && !s.p2 && !s.p3 && !s.d1 && !s.d2, 'To thousands': s => (s.p3 || s.p2) && !s.d1 && !s.d2, 'With decimals': s => s.d1 || s.d2,
  Tenths: every(tens), Hundredths: every(x => x <= 1), 'Less than 1': s => s.n < s.d, 'Big numbers': () => true, Mixed: () => true,
  '2 places': s => near(s.x * 100, Math.round(s.x * 100)), '3 places': () => true, 'Small digits': s => s.x < 0.1,
  'In tens': s => s.p % 10 === 0, 'In fives': s => s.p % 5 === 0, 'Any number': () => true, 'More than 1': s => (s.d ? s.n > s.d : s.x > 1)
};
/* an easy question has single digits, or numbers a child of that lesson can picture */
const SMALL = { 'divide/whole': 20, 'percent/of': 100, 'percent/what': 20, 'percent/increase': 100, 'percent/decrease': 100, 'same-amount/convert': 100, 'place-value/rounding': 99, 'factors/factors': 12 };

/* ---------- blue is the first number, orange the second and green the answer, in every sentence ---------- */
const mode = v => { const n = x => v.filter(y => y === x).length, top = Math.max(...v.map(n)); return v.filter(x => n(x) === top); }, five = s => [0, 1, 2, 3, 4].map(i => s['v' + i]);
const tenths = (...xs) => xs.flatMap(x => [x, x * 10, x * 100]), bits = s => { const m = low(s.ad, s.bd); return { m, x: s.an * m / s.ad, y: s.bn * m / s.bd }; };
const ALSO = {                                                     // other numbers that may have the colour in a lesson
  'count/count': s => ({ c: [s.n - s.n % 10] }), 'more-less/compare': s => ({ a: [Math.floor(s.a / 10), s.a % 10, s.a - s.a % 10], b: [Math.floor(s.b / 10), s.b % 10, s.b - s.b % 10], c: [Math.abs(s.a - s.b)] }),
  'make-ten/make': s => ({ b: [s.w - s.a, 10 - s.a % 10, s.w - s.a - 10 + s.a % 10] }),
  'add/decimals': s => ({ a: tenths(s.a), b: tenths(s.b), c: [...tenths(s.a + s.b), 0.1, 0.01] }), 'subtract/decimals': s => ({ a: tenths(s.a), b: tenths(s.b), c: [...tenths(s.a - s.b), 0.1, 0.01] }),
  'multiply/decimals': s => ({ a: tenths(s.a), b: tenths(s.b), c: [s.a * s.b * 100] }), 'divide/decimals': s => ({ a: tenths(s.a), b: tenths(s.b), c: [s.a / s.b, Math.floor(s.a / s.b + 1e-9)] }),
  'add/fractions': s => { const { m, x, y } = bits(s); return { a: [x, x / m], b: [y, y / m], c: [x + y, (x + y) / m] }; }, 'subtract/fractions': s => { const { m, x, y } = bits(s); return { a: [x, x / m], b: [y, y / m], c: [x - y, (x - y) / m] }; },
  'multiply/fractions': s => ({ a: [s.an / s.ad], b: [s.bn / s.bd], c: [s.an * s.bn, s.an * s.bn / s.ad / s.bd] }), 'divide/fractions': s => { const { m, x, y } = bits(s); return { a: [x, x / m], b: [y, y / m, m / y], c: [x / y, Math.floor(x / y)] }; },
  'subtract/integers': s => ({ b: [-s.b] }), 'divide/whole': s => ({ b: [s.a % s.b] }), 'place-value/shift': s => ({ b: [10 ** Math.abs(s.k)] }), 'integers/zero': s => ({ b: [-s.n], c: [Math.abs(s.n)] }),
  'decimals/meaning': () => ({ c: [1, 0.1, 0.01] }), 'decimals/compare': s => ({ a: [Math.floor(s.a), Math.floor(s.a * 10 + 1e-9), Math.round(s.a * 100) % 10], b: [Math.floor(s.b), Math.floor(s.b * 10 + 1e-9), Math.round(s.b * 100) % 10] }),
  'fractions/meaning': s => ({ c: [s.n, s.n / s.d, Math.ceil(s.n / s.d)] }), 'fractions/equal': s => ({ a: [s.n / s.d], c: [s.n * s.k, s.n / s.d] }), 'fractions/compare': s => { const { m, x, y } = bits(s); return { a: [x, x / m, s.an * s.bd], b: [y, y / m, s.bn * s.ad] }; },
  'same-amount/convert': s => ({ a: [s.p / 100], b: [s.p / 100] }), 'factors/factors': s => { const f = [...Array(s.n + 1).keys()].filter(i => i && s.n % i === 0); return { a: f, b: f, c: f }; }, 'factors/multiples': s => ({ c: [...Array(100).keys()].map(i => (i + 1) * s.n) }),
  'factors/hcf-lcm': s => ({ c: [hcf(s.a, s.b), low(s.a, s.b)] }), 'percent/increase': s => ({ b: [s.a * s.p / 100] }), 'percent/decrease': s => ({ b: [s.a * s.p / 100] }),
  'order/times-first': s => ({ b: [s.c, s.b * s.c] }), 'order/brackets': s => ({ a: [s.a * s.c], b: [s.b * s.c] }), 'ratio/share': s => ({ a: [s.a * s.u], b: [s.b * s.u] }),
  'powers/any': s => ({ c: [...Array(s.n + 1).keys()].map(i => s.a ** i) }), 'average/average': s => { const v = five(s).sort((x, y) => x - y); return { c: [v[2], v[4] - v[0], ...mode(v)] }; },
  'shapes/rectangle': s => ({ c: [2 * (s.l + s.w)] }), 'shapes/circle': s => ({ b: [one(2 * Math.PI * s.r)] })
};
const inside = h => { const t = plain(h).replace(/^(\d+)\((\d+)\/(\d+)\)/, '($1+$2/$3)'), m = t.match(/^(\(?-?[\d,.]+(?:[+/][\d,.]+)*(?:\/[\d,.]+)?\)?)(?:%|°C)?(?: [a-z ]+)?$/); return m ? ev(m[1]) : undefined; };
let coloured = 0;
function palette(b, s, id) {                                        // the numbers each colour may have
  const eq = b.view(s).eq, out = ALSO[id] ? ALSO[id](s) : {}, by = k => b.controls.filter(c => c.cls === k).map(c => s[c.key]);
  return { a: [...by('a'), ...(out.a || [])], b: [...by('b'), ...(out.b || [])], c: [...by('c'), ...(out.c || []), ...[...eq.matchAll(/<b class="c">(.*?)<\/b>/gs)].map(m => inside(m[1])).filter(x => x !== undefined)] };
}
const inColour = (h, may, id, what) => { for (const [, k, x] of h.matchAll(/<b class="([abc])">(.*?)<\/b>/gs)) { const v = inside(x); if (v === undefined) continue; coloured++; assert(may[k].some(y => near(v, y)), `${id}: ${plain(x)} should not be ${{ a: "blue", b: "orange", c: "green" }[k]} in ${what}: ${plain(h)}`); } };

/* the sum above a slide asks for the lesson's own answer, and sums in columns use the lesson's own numbers */
const left = h => { const m = plain(h).match(/^([^=≈?]*\d[^=≈?]*) [=≈] /); try { return m && !/[a-z]/i.test(m[1]) ? ev(m[1]) : undefined; } catch { return undefined; } };
function inColumns(h, s, id) {
  for (const [t] of h.matchAll(/<table class="col".*?<\/table>/gs)) {
    const [a, b] = ['a', 'b'].map(k => { const r = t.match(new RegExp(`<tr class="${k}">(.*?)</tr>`)); return r && +plain(r[1]).replace(/[^\d.]/g, ''); });
    if (typeof a !== 'number' || typeof s.a !== 'number') continue;
    const undo = id.startsWith('subtract') && plain(t).includes('+');  // the check at the end: what is left and what was taken make the first number again
    assert(undo ? near(a + b, s.a) && (near(a, s.b) || near(b, s.b)) : near(a, s.a) && near(b, s.b), `${id}: the column sum shows ${a} and ${b} for ${JSON.stringify(s)}`);
  }
}

let asked = 0, views = 0, slides = 0;
function whole(b, s, id) {                                          // a set of numbers in Play: every word and every kind of picture
  const v = b.view(s), may = palette(b, s, id);
  for (const [what, h] of [['heading', v.eq], ['spoken text', v.say], ...v.steps.map(x => ['working', x])]) { tidy(h, id, what); trueFacts(h, id); sameLines(h, id); inColour(h, may, id, what); inColumns(h, s, id); }
  assert(v.ways.length, `${id}: no pictures for ${JSON.stringify(s)}`);
  assert.equal(new Set(v.ways.map(w => w.id)).size, v.ways.length, `${id}: the same kind of picture twice`);
  for (const w of v.ways) { const h = w.draw(); clean(h, id, w.id); captions(h).forEach(c => { tidy(c, id, w.id); trueFacts(c, id); inColour(c, may, id, w.id); }); sameLines(h, id); inColumns(h, s, id); views++; }
}
for (const t of TOPICS) for (const b of t.tabs) {
  if (!mine()) continue;
  const id = `${t.id}/${b.id}`;
  attempt(id, () => { assert(b.rules.length, `${id}: no formulas`); assert(SLIDES[id], `${id}: no slideshow`); tidy(SLIDES[id].key, id, 'key'); });
  b.rules.forEach(r => attempt(id, () => { r.f.split(' &nbsp; ').forEach(f => inWords(f, id)); if (r.f.includes('<var>')) identity(r.f, id); else trueFacts(r.f, id + ' formula'); trueFacts(r.e, id + ' example'); }));
  ['easy', 'medium', 'hard'].forEach((lv, at) => {
    const lim = Object.fromEntries(b.controls.map(c => [c.key, limits(b, c, lv)])), promise = b.sizes && PROMISE[b.sizes[at].replace(/<[^>]+>/g, '')];
    if (b.sizes) attempt(id, () => assert(promise, `${id}: the test does not know the size "${b.sizes[at]}"`));
    for (let i = 0; i < 250; i++) attempt(id, () => {
      setNarrow(i % 2 === 1);
      const k = makeQuestion(b, lv), q = plain(k.q); asked++;
      if (b.ok) assert(b.ok(k.s, lv), `${id}: dull numbers slipped through`);
      if (promise) assert(promise(k.s), `${id}: "${b.sizes[at]}" gave ${JSON.stringify(k.s)}`);
      if (lv === 'easy') assert(Object.values(k.s).every(x => Math.abs(x) <= (SMALL[id] || 10)), `${id}: too big for the easy size: ${JSON.stringify(k.s)}`);
      for (const c of shown(b, lv)) { const l = lim[c.key], x = k.s[c.key]; assert(l.opts ? l.opts.some(o => o[0] === x) : x >= l.min - 1e-9 && x <= l.max + 1e-9 && near((x - l.min) / l.step, Math.round((x - l.min) / l.step)), `${id}: the slider for ${c.key} cannot show ${x} at ${lv}`); }
      assert(k.fixed || k.opts.length === 4, `${id}: only ${k.opts.length} options`);
      assert.equal(new Set(k.opts).size, k.opts.length, `${id}: repeated option`);
      assert(k.hint && /<(svg|div|span|table)/.test(k.hint), `${id}: no picture to help`); clean(k.hint, id, 'hint'); sameLines(k.hint, id);
      const found = RULES.map(([re, f]) => [q.match(re), f]).find(x => x[0]);
      assert(found, `${id}: checker cannot read "${q}"`);
      const right = k.opts.filter(o => found[1](found[0], k.q)(plain(o)));
      assert.deepEqual(right, [k.a], `${id} ${lv}: "${q}" says ${plain(k.a)}, checker says ${right.map(plain)} from ${k.opts.map(plain)}`);
      whole(b, k.s, id);
    });
    for (let i = 0; i < 40; i++) attempt(id, () => {                 // the slideshow
      setNarrow(i % 2 === 1);
      const s = deckFor(b, id, lv, i > 0), d = SLIDES[id].show(s), may = palette(b, s, id), goal = left(b.view(s).eq);
      if (SLIDES[id].ok) assert(SLIDES[id].ok(s) || i === 0, `${id}: numbers the slides cannot show: ${JSON.stringify(s)}`);
      assert(d.length >= 3 && d.length <= 14, `${id}: ${d.length} slides`);
      for (const [say, pic, sum = ''] of d) {
        for (const [what, h] of [['slide text', say], ['slide sum', sum], ...captions(pic).map(c => ['slide caption', c])]) { tidy(h, id, what); trueFacts(h, id); inColour(h, may, id, what); }
        if (/ = <b class="q">\?<\/b>$/.test(sum) && goal !== undefined && left(sum) !== undefined) assert(near(left(sum), goal), `${id}: the slide asks ${plain(sum)} but the lesson is ${plain(b.view(s).eq)}`);
        inColumns(pic, s, id);
        clean(pic, id, 'slide picture'); sameLines(pic, id);
        assert(plain(say).length <= 112, `${id}: too much to read on one slide (${plain(say).length}): ${plain(say)}`);
        slides++;
      }
    });
    // every slider at both ends, in every combination
    const combos = b.controls.map(c => { const l = lim[c.key]; return l.opts ? l.opts.map(o => o[0]) : [l.min, l.max]; }).reduce((acc, e) => acc.flatMap(x => e.map(v => [...x, v])), [[]]);
    for (const c of combos) for (const small of [false, true]) attempt(id, () => { setNarrow(small); const s = { ...b.init }; b.controls.forEach((k, i) => { s[k.key] = c[i]; }); b.norm?.(s, b.controls[0].key, { ...b.init }, lv, lim); whole(b, s, id); });
  });
}

/* ---------- written methods: read the digits back out of the tables ---------- */
const text = h => h.replace(/<[^>]+>/g, ''), sum = h => +text(h.match(/<tr class="c sum">(.*?)<\/tr>/)[1]);
if (part === 1) for (let a = 0; a <= 400; a += 3) for (let b = 0; b <= a; b += 7) attempt('column methods', () => {
  assert.equal(sum(colAdd(a, b)), a + b); assert.equal(sum(colSub(a, b)), a - b);
  assert.equal(sum(colAdd(a, b, 2)), (a + b) / 100); assert.equal(sum(colSub(a, b, 2)), (a - b) / 100);
});
if (part === 1) for (let a = 1; a <= 99; a++) for (let b = 1; b <= 99; b++) attempt('column multiplication', () => {
  const h = colMul(a, b), ps = [...h.matchAll(/<tr class="part[^"]*">(.*?)<\/tr>/g)].map(m => +text(m[1]).replace('+', ''));
  assert.equal(sum(h), a * b); if (ps.length) assert.equal(ps[0] + ps[1], a * b);
});
if (part === parts) for (let a = 1; a <= 144; a++) for (let b = 1; b <= 20; b++) for (const p of [0, 1, 2, 3]) attempt('long division', () => {
  const h = longDivision(a, b, p).split('</tr>').map(text), whole = Math.floor(a * 10 ** p / b);
  assert.equal(+h[0], +(whole / 10 ** p).toFixed(p), `${a}÷${b} to ${p} places`); assert.equal(+h.at(-2), a * 10 ** p - whole * b, `${a}÷${b} remainder`);
  if (p) assert.match(h[0], /^\d+\.\d+$/);
});
finish(`${asked} questions solved again and matched, ${coloured} coloured numbers in the right colour, ${views} pictures and ${slides} slides read, ${facts} statements worked out, ${formulas} letter formulas tried with 512 sets of numbers, ${wordy} in words tried too`);
