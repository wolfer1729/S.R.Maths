/* Pieces used by more than one lesson. Each lesson (a tab) is data plus pure functions:

   controls   what the child can change            init    the numbers it opens with
   easy, medium, hard   how far each slider goes at that size: a top value, [from, to, step], or a list of choices.
              Anything left out gets a share of the full range.
   sizes      names for the three sizes            only    the sliders to show at a size, with their labels
   norm       keeps the numbers sensible           tune    nudges random numbers to suit a size
   ok         rejects dull quiz numbers            neg     wrong answers may be negative
   view       { eq, say, steps, ways } for a set of numbers; ways are the pictures, best one first
   ask        one quiz question: q, a = answer, w = wrong answers, hint = a picture that helps without telling
   rules      formula cards                        note    small print under the sliders */
'use strict';

const ctl = (key, label, min, max, step = 1, cls = '') => ({ key, label, min, max, step, cls });
const choice = (key, label, opts, cls = '') => ({ key, label, opts, cls });
const rule = (n, f, e = '') => ({ n, f, e });
const way = (id, draw) => ({ id, draw });
const ways = (...list) => list.filter(Boolean);

const SIZES = [T('Small numbers'), T('Bigger numbers'), T('Big numbers')];
const DIGITS = [T('1 digit'), T('2 digits'), T('3 digits')];
const F = { a: '<var>a</var>', b: '<var>b</var>', c: '<var>c</var>', d: '<var>d</var>' };
const qm = '<b class="q">?</b>';
const eq = (a, op, b, c, sign = '=') => `${A(a)} ${op} ${B(b)} ${sign} ${C(c)}`;
const askOp = (a, op, b) => `${A(a)} ${op} ${B(b)} = ${qm}`;
const askSign = (x, y) => `<p>${T('Which sign fits?')}</p> ${A(x)} ${qm} ${B(y)}`;
const pair = (x, y) => `<span class="nb">${x}</span> <span class="nb">${y}</span>`;
const two = (max, step, la = T('First number'), lb = T('Second number'), min = 0) => [ctl('a', la, min, max, step, 'a'), ctl('b', lb, min, max, step, 'b')];

const SIGNS = [T('&lt; is smaller than'), T('= is equal to'), T('&gt; is bigger than')];
const compare = (x, y) => {
  const i = Math.sign(r6(x - y)) + 1;
  return { sign: ['&lt;', '=', '&gt;'][i], opt: SIGNS[i], say: (p, q) => [T`${p} is smaller than ${q}.`, T`${p} is equal to ${q}.`, T`${p} is bigger than ${q}.`][i] };
};

/* ---------- counting ---------- */
const countTo = (from, n) => range(n).map(i => from + i + 1).join(', ');                   // after 3, four more: 4, 5, 6, 7
const countBack = (from, n) => range(n).map(i => from - i - 1).join(', ');
const inSteps = (size, n) => range(n).map(i => num(size * (i + 1))).join(', ');
const PLACE_NAMES = [T('Hundreds'), T('Tens'), T('Ones')];
const rods = (x, y = []) => PLACE_NAMES.map((name, i) => ({ name, beads: [...fill(x[i], 'a'), ...fill(y[i] || 0, 'b')] })).slice(x[0] || y[0] ? 0 : 1);

/* ---------- number lines for whole numbers ---------- */
const hopWidth = span => (narrow ? 274 : 588) / span;
/* one hop for every single step, or one each for hundreds, tens and ones */
const oneByOne = (from, n, cls, span) => range(Math.abs(n)).map(i => { const d = Math.sign(n); return { from: from + d * i, to: from + d * (i + 1), cls, label: hopWidth(span) > 25 ? (d > 0 ? '+1' : '−1') : '' }; });
function byPlace(from, n, cls) {
  let at = from;
  const d = Math.sign(n);
  return hto(Math.abs(n)).map((k, i) => k * [100, 10, 1][i]).filter(Boolean).map(v => { const h = { from: at, to: at + d * v, cls, label: (d > 0 ? '+' : '−') + num(v) }; at += d * v; return h; });
}
function wholeLine(a, n) {                                          // start at a, move n
  const end = a + n, small = Math.max(a, end) <= 20 && Math.abs(n) <= 10;
  if (small) { const top = Math.max(a, end) <= 10 ? 10 : 20; return numberLine(0, top, [...(n > 0 && a ? [{ from: 0, to: a, cls: 'a', label: num(a) }] : []), ...oneByOne(a, n, 'b', top)], end, n > 0 ? {} : { points: [{ v: a, cls: 'a', below: true }] }); }
  const k = Math.max(a, end) - Math.min(a, end) > 60 || Math.max(a, end) > 100 ? 100 : 10, lo = Math.floor(Math.min(a, end) / k) * k, hi = Math.max(lo + k, Math.ceil(Math.max(a, end) / k) * k);
  return numberLine(lo, hi, byPlace(a, n, 'b'), end, { unit: hi - lo > (narrow ? 50 : 100) ? 10 : 1, points: [{ v: a, cls: 'a', below: true }] });
}
const jumps = (count, size, back, from = 0) => range(count).map(i => {
  const d = back ? -size : size;
  return { from: r6(from + d * i), to: r6(from + d * (i + 1)), cls: 'b', label: count <= 7 ? (back && from ? '−' + num(size) : num(d)) : '', i: i * 3 };
});
const niceTop = v => [10, 20, 30, 50, 80, 100].find(t => v <= t) || Math.ceil(v / 20) * 20;

/* ---------- numbers below zero ---------- */
function intHops(a, move) {
  const end = a + move, lo = Math.min(-10, a, end), hi = Math.max(10, a, end);
  return numberLine(lo, hi, [{ from: 0, to: a, cls: 'a', label: num(a) }, { from: a, to: end, cls: 'b', label: (move > 0 ? '+' : '') + num(move), lane: 1 }], end);
}
const stepsRight = v => (v > 0 ? T`${plural(v, 'step')} right` : v < 0 ? T`${plural(-v, 'step')} left` : T('nowhere'));
const lineFor = (end, list) => { const k = Math.max(5, Math.ceil(Math.abs(end) / 5)); return numberLine(Math.min(end, -k), Math.max(end, k), list, end); };
const signTable = (a, b) => `<table class="signs"><tr><th></th><th>+</th><th>−</th></tr>${[1, -1].map(x => `<tr><th>${x > 0 ? '+' : '−'}</th>${[1, -1].map(y =>
  `<td class="${x * y > 0 ? 'pos' : 'neg'} ${Math.sign(a) === x && Math.sign(b) === y ? 'here' : ''}">${x * y > 0 ? '+' : '−'}</td>`).join('')}</tr>`).join('')}</table>`;
const signRules = op => [
  rule(T('Same signs'), `(+) ${op} (+) = (+) &nbsp; (−) ${op} (−) = (+)`, `(−6) ${op} (−2) = ${op === '×' ? 12 : 3}`),
  rule(T('Different signs'), `(+) ${op} (−) = (−) &nbsp; (−) ${op} (+) = (−)`, `(−6) ${op} 2 = ${op === '×' ? '−12' : '−3'}`)];
function snapMultiple(s, key, old, level, lim) {                    // keep a an exact multiple of b
  if (s.b === 0) s.b = old && old.b > 0 ? -1 : 1;
  const m = Math.abs(s.b), top = lim ? lim.a.max : 30, up = key === 'a' && old && s.a > old.a;
  s.a = r6((up ? Math.ceil : key === 'a' && old && s.a < old.a ? Math.floor : Math.round)(s.a / m) * m);
  while (s.a > top) s.a -= m;
  while (s.a < -top) s.a += m;
}

/* ---------- fractions ---------- */
const fracCtl = (top = 8) => [ctl('an', T('First: top'), 1, top, 1, 'a'), ctl('ad', T('First: bottom'), 2, 8, 1, 'a'), ctl('bn', T('Second: top'), 1, top, 1, 'b'), ctl('bd', T('Second: bottom'), 2, 8, 1, 'b')];
const sameBottom = { easy: { an: T('First: top'), bn: T('Second: top'), ad: T('Bottom of both') } };
const proper = s => { s.an = Math.min(s.an, s.ad); s.bn = Math.min(s.bn, s.bd); };
const simplest = (n, d) => [...new Set([frac(n, d), frText(n, d), mixed(n, d)])].map(C).join(' = ');
const simplify = (n, d) => { const t = simplest(n, d); return t.includes(' = ') ? T`Simplify: ${t}` : T`${t} is already in its simplest form.`; };
const fracWrong = (n, d) => [[n + 1, d], [Math.max(1, n - 1), d], [n, d + 1], [n + 2, d], [n, d + 2], [d, Math.max(1, n)]].map(x => frText(...x));
const twoBars = s => row(A(frac(s.an, s.ad)), frBar(fill(s.an, 'a'), s.ad)) + row(B(frac(s.bn, s.bd)), frBar(fill(s.bn, 'b'), s.bd));
/* add or take away: cut both into pieces of one size, then count */
function samePieces(s, op) {
  const m = lcm(s.ad, s.bd), x = s.an * (m / s.ad), y = s.bn * (m / s.bd), plus = op === '+', t = plus ? x + y : x - y, a = A(frac(s.an, s.ad)), b = B(frac(s.bn, s.bd));
  const cells = plus ? [...fill(x, 'a'), ...fill(y, 'b')] : [...fill(t, 'c'), ...fill(y, 'x')], same = s.ad === s.bd;
  return {
    m, x, y, t, cells,
    steps: [
      same ? T`The bottoms already match: both are ${m}.` : T`Find a bottom number both can use: ${s.ad} and ${s.bd} both go into <b>${m}</b>.`,
      ...(same ? [] : [T`Rewrite both: ${a} = ${A(frac(x, m))} and ${b} = ${B(frac(y, m))}`]),
      plus ? T`Add the tops, keep the bottom: ${A(frac(x, m))} + ${B(frac(y, m))} = ${C(frac(t, m))}` : T`Subtract the tops, keep the bottom: ${A(frac(x, m))} − ${B(frac(y, m))} = ${C(frac(t, m))}`,
      simplify(t, m)],
    ways: ways(
      way('bar', () => twoBars(s) + row(plus ? T('Joined') : T('Taken away'), frBar(cells, m)) + cap(same ? T`Every bar is one whole, cut into ${m} equal pieces. The pieces are the same size, so just count them.` : T`Every bar is one whole. Cutting them all into ${m} equal pieces makes the pieces match, so we can count them.`)),
      m <= 24 && way('pie', () => cutPies(cells, m, 170) + cap(plus ? T`Each slice is ${frac(1, m)} of a circle. ${A(plural(x, 'slice'))} and ${B(plural(y, 'slice'))} make ${C(t)}.` : T`Each slice is ${frac(1, m)} of a circle. Start with ${A(plural(x, 'slice'))}, take away ${B(y)}, and ${C(t)} {3:is|are} left.`)),
      way('line', () => fracLine(Math.max(1, Math.ceil(Math.max(x, t) / m)), [{ n: t, d: m, cls: 'c' }], [{ from: 0, to: s.an / s.ad, n: s.an, d: s.ad, cls: 'a' }, { from: s.an / s.ad, to: t / m, n: s.bn, d: s.bd, cls: 'b' }]) +
        cap(plus ? T`Hop ${a} from zero, then hop ${b} more. You land on ${C(frac(t, m))}.` : T`Hop ${a} from zero, then hop back ${b}. You land on ${C(t ? frac(t, m) : 0)}.`)))
  };
}

/* ---------- how far each slider goes at a size, and random numbers that fit it ---------- */
const LEVELS = { easy: 0.35, medium: 0.65, hard: 1 };                // share of the full range when a lesson does not say
const BELOW_ZERO = { easy: 0.5, medium: 0.8, hard: 1 };             // the same, for sliders that go below zero
function limits(tab, c, level) {
  const x = (tab[level] || {})[c.key];
  if (c.opts) return { opts: x ? c.opts.filter(o => x.includes(o[0])) : c.opts };
  if (Array.isArray(x)) return { min: x[0], max: x[1], step: x[2] || c.step };
  if (x !== undefined) return { min: c.min, max: x, step: c.step };
  const k = (c.min < 0 ? BELOW_ZERO : LEVELS)[level], steps = Math.round((c.max - c.min) / c.step);
  if (c.min < 0) return { min: Math.ceil(c.min * k), max: Math.floor(c.max * k), step: c.step };
  return { min: c.min, max: r6(c.min + Math.min(steps, Math.max(Math.floor(steps * k), 4)) * c.step), step: c.step };
}
const allLimits = (tab, level) => Object.fromEntries(tab.controls.map(c => [c.key, limits(tab, c, level)]));
/* the sliders a child sees at this size */
const shown = (tab, level) => { const only = (tab.only || {})[level]; return only ? tab.controls.filter(c => only[c.key]).map(c => ({ ...c, label: only[c.key] })) : tab.controls; };
function randomState(tab, level) {
  const lim = allLimits(tab, level);
  for (let tries = 0; tries < 500; tries++) {
    const s = { ...tab.init };
    shown(tab, level).forEach(c => { const l = lim[c.key]; s[c.key] = l.opts ? pick(l.opts)[0] : r6(l.min + rand(0, Math.round((l.max - l.min) / l.step)) * l.step); });
    if (tab.norm) tab.norm(s, null, null, level, lim);
    if (tab.tune) { tab.tune(s, level); if (tab.norm) tab.norm(s, null, null, level, lim); }
    if (!tab.ok || tab.ok(s, level)) return s;
  }
  return { ...tab.init };
}
function makeQuestion(tab, level) {
  const s = randomState(tab, level), k = tab.ask(s, level), numeric = typeof k.a === 'number';
  if (k.fixed) return { s, q: k.q, a: k.a, opts: k.w, fixed: true, hint: k.hint };
  let wrong = k.w;
  if (numeric) {
    const st = k.step || 1, extra = [1, -1, 2, -2, 3, 4, 5].map(i => r6(k.a + i * st));
    wrong = [...wrong.map(r6), ...extra].filter(x => Number.isFinite(x) && (tab.neg || x >= 0)).map(num);
  }
  const a = numeric ? num(k.a) : k.a, opts = [a];
  wrong.forEach(x => { if (opts.length < 4 && !opts.includes(x)) opts.push(x); });
  return { s, q: k.q, a, opts: shuffle(opts), hint: k.hint };
}
