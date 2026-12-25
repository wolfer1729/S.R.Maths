/* Every lesson. Each tab is data plus pure functions:
   controls  what the child can change          init   starting values
   norm      keeps values sensible              view   {eq, pic, say, steps} for a set of values
   rules     formula cards                      ask    one quiz question for a set of values
   ok        rejects dull quiz values           neg    wrong answers may be negative
   tune      nudges random values to suit a level
   easy / medium / hard   optional top values for that level; note = small print under the sliders */
'use strict';

const ctl = (key, label, min, max, step = 1, cls = '') => ({ key, label, min, max, step, cls });
const choice = (key, label, opts, cls = '') => ({ key, label, opts, cls });
const rule = (n, f, e = '') => ({ n, f, e });
const qm = '<b class="q">?</b>';
const eq = (a, op, b, c, sign = '=') => `${A(a)} ${op} ${B(b)} ${sign} ${C(c)}`;
const askSign = (x, y) => `<p>Which sign fits?</p> ${A(x)} ${qm} ${B(y)}`;
const pair = (x, y) => `<span class="nb">${x}</span> <span class="nb">${y}</span>`;
const askOp = (a, op, b) => `${A(a)} ${op} ${B(b)} = ${qm}`;
const F = { a: '<var>a</var>', b: '<var>b</var>', c: '<var>c</var>', d: '<var>d</var>' };

/* ---------- shared pieces ---------- */
const two = (max, step, la = 'First number', lb = 'Second number', min = 0) => [ctl('a', la, min, max, step, 'a'), ctl('b', lb, min, max, step, 'b')];
const fracCtl = (top = 8) => [ctl('an', 'First: top', 1, top, 1, 'a'), ctl('ad', 'First: bottom', 2, 8, 1, 'a'), ctl('bn', 'Second: top', 1, top, 1, 'b'), ctl('bd', 'Second: bottom', 2, 8, 1, 'b')];
const proper = s => { s.an = Math.min(s.an, s.ad); s.bn = Math.min(s.bn, s.bd); };
const sameBottoms = (s, lv) => { if (lv === 'easy') { s.bd = s.ad; s.bn = rand(1, s.bd); } };
const tenthsOnly = (s, lv) => { if (lv === 'easy') { s.a = r6(Math.round(s.a * 10) / 10); s.b = r6(Math.round(s.b * 10) / 10); } };
const noMore = 'To go below zero, open Negative numbers.';
const SIGNS = ['&lt; is smaller than', '= is equal to', '&gt; is bigger than'];
const compare = (x, y) => { const i = Math.sign(r6(x - y)) + 1; return { sign: ['&lt;', '=', '&gt;'][i], text: ['is smaller than', 'is equal to', 'is bigger than'][i], opt: SIGNS[i] }; };
const simplest = (n, d) => [...new Set([frac(n, d), frText(n, d), mixed(n, d)])].map(C).join(' = ');
const simplify = (n, d) => { const t = simplest(n, d); return t.includes(' = ') ? `Simplify: ${t}` : `${t} is already in its simplest form.`; };
const fracWrong = (n, d) => [[n + 1, d], [Math.max(1, n - 1), d], [n, d + 1], [n + 2, d], [n, d + 2], [d, Math.max(1, n)]].map(x => frText(...x));

function intHops(s, second) {
  const end = s.a + second, lo = Math.min(-10, s.a, end), hi = Math.max(10, s.a, end);
  return numberLine(lo, hi, [
    { from: 0, to: s.a, cls: 'a', label: num(s.a) },
    { from: s.a, to: end, cls: 'b', label: (second > 0 ? '+' : '') + num(second), lane: 1 }], end);
}
const way = v => (v > 0 ? `${plural(v, 'step')} right` : v < 0 ? `${plural(-v, 'step')} left` : 'nowhere');
function snapMultiple(s, key, old) {                               // keep a an exact multiple of b
  if (s.b === 0) s.b = old && old.b > 0 ? -1 : 1;
  const m = Math.abs(s.b), up = key === 'a' && old && s.a > old.a;
  s.a = r6((up ? Math.ceil : key === 'a' && old && s.a < old.a ? Math.floor : Math.round)(s.a / m) * m);
  while (s.a > 30) s.a -= m;
  while (s.a < -30) s.a += m;
}
const jumps = (count, size, back) => range(count).map(i => {
  const d = back ? -size : size;
  return { from: r6(d * i), to: r6(d * (i + 1)), cls: 'b', label: count <= 7 ? num(d) : '', i: i * 3 };
});
const lineFor = (end, jumpsList) => numberLine(Math.min(end, -Math.max(5, Math.ceil(Math.abs(end) / 5))), Math.max(end, Math.max(5, Math.ceil(Math.abs(end) / 5))), jumpsList, end);
const signTable = (op, a, b) => `<table class="signs"><tr><th></th><th>+</th><th>−</th></tr>${[1, -1].map(x => `<tr><th>${x > 0 ? '+' : '−'}</th>${[1, -1].map(y =>
  `<td class="${x * y > 0 ? 'pos' : 'neg'} ${Math.sign(a) === x && Math.sign(b) === y ? 'here' : ''}">${x * y > 0 ? '+' : '−'}</td>`).join('')}</tr>`).join('')}</table>`;
const signRules = op => [
  rule('Same signs', `(+) ${op} (+) = (+) &nbsp; (−) ${op} (−) = (+)`, `(−12) ${op} (−3) = ${op === '×' ? 36 : 4}`),
  rule('Different signs', `(+) ${op} (−) = (−) &nbsp; (−) ${op} (+) = (−)`, `(−12) ${op} 3 = ${op === '×' ? '−36' : '−4'}`)];

function commonBars(s, op) {
  const m = lcm(s.ad, s.bd), x = s.an * (m / s.ad), y = s.bn * (m / s.bd), t = op === '+' ? x + y : x - y;
  const cells = op === '+' ? [...fill(x, 'a'), ...fill(y, 'b')] : [...fill(t, 'c'), ...fill(y, 'x')];
  const pic = row(A(frac(s.an, s.ad)), frBar(fill(s.an, 'a'), s.ad)) + row(B(frac(s.bn, s.bd)), frBar(fill(s.bn, 'b'), s.bd)) +
    row(op === '+' ? 'Joined' : 'Taken away', frBar(cells, m)) + cap(`Every bar is one whole. Cutting them all into ${m} equal pieces makes the pieces match, so we can count them.`);
  const steps = [
    s.ad === s.bd ? `The bottoms already match: both are ${m}.` : `Find a bottom number both can use: ${s.ad} and ${s.bd} both go into <b>${m}</b>.`,
    `Rewrite both: ${A(frac(s.an, s.ad))} = ${A(frac(x, m))} and ${B(frac(s.bn, s.bd))} = ${B(frac(y, m))}`,
    `${op === '+' ? 'Add' : 'Subtract'} the tops, keep the bottom: ${A(frac(x, m))} ${op} ${B(frac(y, m))} = ${C(frac(t, m))}`,
    simplify(t, m)];
  return { m, x, y, t, pic, steps };
}

/* ================= THE FOUR OPERATIONS ================= */
const ADD = {
  id: 'add', name: 'Addition', sym: '+', group: 'The four operations', intro: 'Addition puts amounts together. The answer is called the sum.',
  tabs: [
    {
      id: 'whole', name: 'Whole numbers', controls: two(299, 1), init: { a: 47, b: 36 }, easy: { a: 20, b: 10 }, medium: { a: 99, b: 99 },
      view: ({ a, b }) => {
        const x = hto(a), y = hto(b), o = x[2] + y[2], t = x[1] + y[1] + (o > 9 ? 1 : 0), notes = [], u = a + b < 100 ? 11 : 7;
        if (o > 9) notes.push(`${o} ones make 1 ten and ${plural(o - 10, 'one')}`);
        if (t > 9) notes.push(`${t} tens make 1 hundred and ${plural(t - 10, 'ten')}`);
        return {
          eq: eq(num(a), '+', num(b), num(a + b)),
          pic: row(A(num(a)), blocks(x, 'a', { u })) + row(B(num(b)), blocks(y, 'b', { u, start: 8 })) + row(C(num(a + b)), blocks(hto(a + b), 'c', { u, start: 20 }), 'total') +
            cap(notes.length ? `Trade: ${notes.join(', and ')}.` : 'No trading needed. Just count each kind of block.'),
          say: `${num(a)} and ${num(b)} together make ${num(a + b)}.`,
          steps: ['Line up the ones, tens and hundreds.', 'Add each column, starting from the right.', notes.length ? 'When a column reaches 10 or more, carry 1 to the next column on the left.' : 'No column reaches 10, so there is nothing to carry.', colAdd(a, b)]
        };
      },
      ok: s => s.a > 1 && s.b > 1,
      ask: ({ a, b }) => ({ q: askOp(num(a), '+', num(b)), a: a + b, w: [a + b - 10, a + b + 10, a + b + 1] }),
      rules: [rule('Swap the order', `${F.a} + ${F.b} = ${F.b} + ${F.a}`, '3 + 5 = 5 + 3 = 8'), rule('Group any way', `(${F.a} + ${F.b}) + ${F.c} = ${F.a} + (${F.b} + ${F.c})`, '(2 + 3) + 4 = 2 + (3 + 4) = 9'), rule('Adding zero', `${F.a} + 0 = ${F.a}`, '7 + 0 = 7'), rule('Names of the parts', 'addend + addend = sum')]
    },
    {
      id: 'integers', name: 'Negative numbers', controls: two(10, 1, 'First number', 'Second number', -10), init: { a: -4, b: 7 }, neg: true,
      view: ({ a, b }) => {
        const p = Math.max(a, 0) + Math.max(b, 0), n = Math.max(-a, 0) + Math.max(-b, 0), z = Math.min(p, n), same = a * b >= 0;
        return {
          eq: eq(pn(a), '+', pn(b), num(a + b)),
          pic: intHops({ a }, b) + row('Counters', zeroPairs(p, n)) + cap(z ? `Each + and − pair cancels to zero. ${plural(z, 'pair')} cancelled, leaving ${C(num(a + b))}.` : 'All the counters have the same sign, so nothing cancels.'),
          say: `Start at zero. Go ${way(a)}, then ${way(b)}. You land on ${num(a + b)}.`,
          steps: same
            ? ['The signs are the same (or one number is zero), so add the sizes.', `${Math.abs(a)} + ${Math.abs(b)} = ${Math.abs(a) + Math.abs(b)}`, `Keep the sign: ${C(num(a + b))}`]
            : ['The signs are different, so subtract the smaller size from the bigger size.', `${Math.max(Math.abs(a), Math.abs(b))} − ${Math.min(Math.abs(a), Math.abs(b))} = ${Math.abs(Math.abs(a) - Math.abs(b))}`, a + b === 0 ? `The sizes are equal, so the answer is ${C(0)}` : `Take the sign of the bigger size: ${C(num(a + b))}`]
        };
      },
      ok: s => s.a && s.b && (s.a < 0 || s.b < 0),
      ask: ({ a, b }) => ({ q: askOp(pn(a), '+', pn(b)), a: a + b, w: [-(a + b), a - b, b - a] }),
      rules: [rule('Same signs', 'Add the sizes, keep the sign', '(−3) + (−5) = −8'), rule('Different signs', 'Subtract the sizes, take the sign of the bigger size', '(−9) + 4 = −5'), rule('Opposites make zero', `${F.a} + (−${F.a}) = 0`, '6 + (−6) = 0')]
    },
    {
      id: 'decimals', name: 'Decimals', controls: two(1.5, 0.01), init: { a: 0.45, b: 0.38 }, easy: { a: 0.9, b: 0.9 }, tune: tenthsOnly,
      view: ({ a, b }) => {
        const x = Math.round(a * 100), y = Math.round(b * 100);
        return {
          eq: eq(num(a), '+', num(b), num(a + b)),
          pic: hundredGrid([...fill(x, 'a'), ...fill(y, 'b')]) + cap(`One big square is 1 whole. A column is 0.1 and a small square is 0.01. ${A(x)} + ${B(y)} = ${C(x + y)} small squares, which is ${C(num(a + b))}.`),
          say: `${x} hundredths and ${y} hundredths make ${x + y} hundredths, which is ${num(a + b)}.`,
          steps: ['Write the numbers so the <b>decimal points line up</b>.', 'Fill any gaps on the right with zeros.', 'Add from the right, just like whole numbers, and keep the point in line.', colAdd(x, y, 2)]
        };
      },
      ok: s => s.a > 0.02 && s.b > 0.02,
      ask: ({ a, b }) => ({ q: askOp(num(a), '+', num(b)), a: r6(a + b), step: 0.01, w: [r6(a + b + 0.1), r6(a + b - 0.1), r6((a + b) * 10)] }),
      rules: [rule('Line up the points', 'ones under ones, tenths under tenths', '2.5 + 0.75 = 2.50 + 0.75 = 3.25'), rule('Extra zeros change nothing', '0.5 = 0.50 = 0.500')]
    },
    {
      id: 'fractions', name: 'Fractions', controls: fracCtl(), init: { an: 1, ad: 2, bn: 1, bd: 3 }, norm: proper, tune: sameBottoms,
      view: s => { const k = commonBars(s, '+'); return { eq: eq(frac(s.an, s.ad), '+', frac(s.bn, s.bd), mixed(k.t, k.m)), pic: k.pic, steps: k.steps, say: `Cut both into ${k.m} equal pieces. ${k.x} pieces and ${k.y} pieces make ${k.t} pieces out of ${k.m}.` }; },
      ok: s => s.an < s.ad && s.bn < s.bd,
      ask: s => { const m = lcm(s.ad, s.bd), t = s.an * m / s.ad + s.bn * m / s.bd; return { q: askOp(frac(s.an, s.ad), '+', frac(s.bn, s.bd)), a: frText(t, m), w: [frText(s.an + s.bn, s.ad + s.bd), ...fracWrong(t, m)] }; },
      rules: [rule('Same bottoms', `${vf(F.a, F.c)} + ${vf(F.b, F.c)} = ${vf(`${F.a} + ${F.b}`, F.c)}`, `${frac(1, 5)} + ${frac(2, 5)} = ${frac(3, 5)}`), rule('Different bottoms', `${vf(F.a, F.b)} + ${vf(F.c, F.d)} = ${vf(`${F.a}${F.d} + ${F.b}${F.c}`, `${F.b}${F.d}`)}`, `${frac(1, 2)} + ${frac(1, 3)} = ${frac(3, 6)} + ${frac(2, 6)} = ${frac(5, 6)}`)]
    }]
};

const SUB = {
  id: 'subtract', name: 'Subtraction', sym: '−', group: 'The four operations', intro: 'Subtraction takes an amount away, or finds how far apart two numbers are. The answer is called the difference.',
  tabs: [
    {
      id: 'whole', name: 'Whole numbers', controls: two(399, 1, 'Start with', 'Take away'), init: { a: 52, b: 27 }, easy: { a: 20, b: 10 }, medium: { a: 99, b: 99 }, note: noMore,
      norm: s => { s.b = Math.min(s.a, s.b); },
      view: ({ a, b }) => {
        const x = hto(a), y = hto(b), t = borrow(x, y), traded = t.some((v, i) => v !== x[i]), u = a < 100 ? 11 : 7;
        return {
          eq: eq(num(a), '−', num(b), num(a - b)),
          pic: row(A(num(a)), blocks(x, 'a', { u })) + row(`Take away ${B(num(b))}`, blocks(t, 'a', { u, cross: y, start: 6 })) + row(C(num(a - b)), blocks(hto(a - b), 'c', { u, start: 26 }), 'total') +
            cap(traded ? 'Some blocks were traded: 1 ten became 10 ones, or 1 hundred became 10 tens. The amount is still the same.' : 'There are enough blocks of each kind, so no trading is needed.'),
          say: `Start with ${num(a)}, take away ${num(b)}, and ${num(a - b)} is left.`,
          steps: ['Line up the ones, tens and hundreds.', 'Subtract each column, starting from the right.', traded ? 'When the top digit is too small, borrow: take 1 from the column on the left and add 10 here.' : 'Every top digit is big enough, so there is no borrowing.', colSub(a, b), `Check by adding: ${C(num(a - b))} + ${B(num(b))} = ${A(num(a))}`]
        };
      },
      ok: s => s.b > 1 && s.a - s.b > 1,
      ask: ({ a, b }) => ({ q: askOp(num(a), '−', num(b)), a: a - b, w: [a - b + 10, a - b - 10, a - b + 1] }),
      rules: [rule('Names of the parts', 'minuend − subtrahend = difference'), rule('Check with addition', `If ${F.a} − ${F.b} = ${F.c}, then ${F.c} + ${F.b} = ${F.a}`, '9 − 4 = 5 because 5 + 4 = 9'), rule('Order matters', `${F.a} − ${F.b} is not the same as ${F.b} − ${F.a}`, '7 − 2 = 5 but 2 − 7 = −5'), rule('Zero', `${F.a} − 0 = ${F.a} &nbsp; ${F.a} − ${F.a} = 0`)]
    },
    {
      id: 'integers', name: 'Negative numbers', controls: two(10, 1, 'First number', 'Second number', -10), init: { a: 3, b: -5 }, neg: true,
      view: ({ a, b }) => {
        const p = Math.max(a, 0) + Math.max(-b, 0), n = Math.max(-a, 0) + Math.max(b, 0);
        return {
          eq: eq(pn(a), '−', pn(b), num(a - b)),
          pic: intHops({ a }, r6(-b)) + row('Counters', zeroPairs(p, n)) + cap(`Taking away ${B(num(b))} is the same as adding its opposite, ${B(num(-b))}. The counters show ${A(num(a))} joined with ${B(num(-b))}.`),
          say: `Start at zero. Go ${way(a)}. Subtracting ${num(b)} means go ${way(-b)}. You land on ${num(a - b)}.`,
          steps: ['<b>Keep</b> the first number.', '<b>Change</b> the minus to a plus.', '<b>Flip</b> the sign of the second number.', `${A(pn(a))} − ${B(pn(b))} = ${A(pn(a))} + ${B(pn(-b))} = ${C(num(a - b))}`]
        };
      },
      ok: s => s.a && s.b && (s.a < 0 || s.b < 0 || s.b > s.a),
      ask: ({ a, b }) => ({ q: askOp(pn(a), '−', pn(b)), a: a - b, w: [a + b, b - a, -(a + b)] }),
      rules: [rule('Keep, change, flip', `${F.a} − ${F.b} = ${F.a} + (−${F.b})`, '4 − 9 = 4 + (−9) = −5'), rule('Two minuses make a plus', `${F.a} − (−${F.b}) = ${F.a} + ${F.b}`, '3 − (−5) = 3 + 5 = 8')]
    },
    {
      id: 'decimals', name: 'Decimals', controls: two(2, 0.01, 'Start with', 'Take away'), init: { a: 1.2, b: 0.45 }, easy: { a: 1.5, b: 0.9 }, tune: tenthsOnly, note: noMore,
      norm: s => { s.b = Math.min(s.a, s.b); },
      view: ({ a, b }) => {
        const x = Math.round(a * 100), y = Math.round(b * 100);
        return {
          eq: eq(num(a), '−', num(b), num(a - b)),
          pic: hundredGrid([...fill(x - y, 'c'), ...fill(y, 'x')]) + cap(`Start with ${A(x)} small squares, cross out ${B(y)}, and ${C(x - y)} are left. That is ${C(num(a - b))}.`),
          say: `${x} hundredths take away ${y} hundredths leaves ${x - y} hundredths, which is ${num(a - b)}.`,
          steps: ['Line up the decimal points.', 'Fill any gaps on the right with zeros.', 'Subtract from the right, borrowing when you need to.', colSub(x, y, 2)]
        };
      },
      ok: s => s.b > 0.02 && s.a - s.b > 0.02,
      ask: ({ a, b }) => ({ q: askOp(num(a), '−', num(b)), a: r6(a - b), step: 0.01, w: [r6(a - b + 0.1), r6(a - b - 0.1), r6(a + b)] }),
      rules: [rule('Line up the points', 'Write missing places as zeros first', '1.2 − 0.45 = 1.20 − 0.45 = 0.75')]
    },
    {
      id: 'fractions', name: 'Fractions', controls: fracCtl(), init: { an: 3, ad: 4, bn: 1, bd: 3 }, tune: sameBottoms, note: 'The second fraction stays smaller here.',
      norm: s => { proper(s); s.bn = Math.min(s.bn, Math.floor(s.an * s.bd / s.ad)); if (s.bn < 1) { s.bn = 1; s.bd = Math.max(s.bd, Math.min(8, s.ad)); if (s.an * s.bd < s.bn * s.ad) s.an = Math.ceil(s.ad / s.bd); } },
      view: s => { const k = commonBars(s, '−'); return { eq: eq(frac(s.an, s.ad), '−', frac(s.bn, s.bd), mixed(k.t, k.m)), pic: k.pic, steps: k.steps, say: `Cut both into ${k.m} equal pieces. ${k.x} pieces take away ${k.y} pieces leaves ${k.t} pieces out of ${k.m}.` }; },
      ok: s => s.an * s.bd > s.bn * s.ad,
      ask: s => { const m = lcm(s.ad, s.bd), t = s.an * m / s.ad - s.bn * m / s.bd; return { q: askOp(frac(s.an, s.ad), '−', frac(s.bn, s.bd)), a: frText(t, m), w: fracWrong(t, m) }; },
      rules: [rule('Same bottoms', `${vf(F.a, F.c)} − ${vf(F.b, F.c)} = ${vf(`${F.a} − ${F.b}`, F.c)}`, `${frac(4, 5)} − ${frac(1, 5)} = ${frac(3, 5)}`), rule('Different bottoms', `${vf(F.a, F.b)} − ${vf(F.c, F.d)} = ${vf(`${F.a}${F.d} − ${F.b}${F.c}`, `${F.b}${F.d}`)}`, `${frac(3, 4)} − ${frac(1, 3)} = ${frac(9, 12)} − ${frac(4, 12)} = ${frac(5, 12)}`)]
    }]
};

function boxMethod(a, b) {
  const at = Math.floor(a / 10) * 10, ao = a % 10, bt = Math.floor(b / 10) * 10, bo = b % 10;
  const xs = [at, ao].filter(Boolean), ys = [bt, bo].filter(Boolean);
  const parts = xs.flatMap(x => ys.map(y => [x, y, x * y]));
  const size = v => Math.max(v, 30);            // small parts stay wide enough to read
  const html = `<div class="box" style="grid-template-columns:auto ${ys.map(y => size(y) + 'fr').join(' ')}"><span></span>${ys.map(y => `<b class="b">${y}</b>`).join('')}
    ${xs.map((x, i) => `<b class="a">${x}</b>${ys.map((y, j) => `<div class="cell k${i}${j} an" style="--i:${(i * 2 + j) * 5};min-height:${44 + size(x) * 0.9}px"><small>${x} × ${y}</small>${num(x * y)}</div>`).join('')}`).join('')}</div>`;
  return { html, parts };
}
const MUL = {
  id: 'multiply', name: 'Multiplication', sym: '×', group: 'The four operations', intro: 'Multiplication is adding equal groups. The answer is called the product.',
  tabs: [
    {
      id: 'whole', name: 'Whole numbers', controls: [ctl('a', 'How many rows', 1, 99, 1, 'a'), ctl('b', 'How many in each row', 1, 99, 1, 'b')], init: { a: 4, b: 6 }, easy: { a: 5, b: 10 }, medium: { a: 12, b: 12 }, hard: { a: 99, b: 20 },
      view: ({ a, b }) => {
        const small = a <= 12 && b <= 12, bx = boxMethod(a, b);
        return {
          eq: eq(num(a), '×', num(b), num(a * b)),
          pic: small ? dotArray(a, b) + cap(`${plural(a, 'row')} of ${b}. Turn it on its side and it is ${plural(b, 'row')} of ${a}: the same ${C(num(a * b))} dots.`)
            : bx.html + cap('Big numbers are easier in parts. Split each number into tens and ones, multiply every pair, then add the boxes.'),
          say: `${plural(a, 'group')} of ${num(b)} make ${num(a * b)}.`,
          steps: small
            ? [`As repeated addition: ${range(a).map(() => B(b)).join(' + ')} = ${C(a * b)}`, `Count up in ${b}s: ${range(a).map(i => (i === a - 1 ? C((i + 1) * b) : (i + 1) * b)).join(', ')}`]
            : ['Split into tens and ones.', ...bx.parts.map(([x, y, p]) => `${x} × ${y} = ${num(p)}`), bx.parts.length > 1 ? `Add the parts: ${bx.parts.map(p => num(p[2])).join(' + ')} = ${C(num(a * b))}` : `So the product is ${C(num(a * b))}`, b > 10 && b % 10 ? `The same thing in columns: ${a} × ${b % 10}, then ${a} × ${b - b % 10}, then add.${colMul(a, b)}` : `The same thing in columns:${colMul(a, b)}`]
        };
      },
      ok: s => s.a > 1 && s.b > 1,
      ask: ({ a, b }) => ({ q: askOp(num(a), '×', num(b)), a: a * b, w: [a * b + a, a * b - b, a * (b + 1) + 1, a * b + 10] }),
      rules: [rule('Swap the order', `${F.a} × ${F.b} = ${F.b} × ${F.a}`, '3 × 5 = 5 × 3 = 15'), rule('Group any way', `(${F.a} × ${F.b}) × ${F.c} = ${F.a} × (${F.b} × ${F.c})`, '(2 × 3) × 4 = 2 × (3 × 4) = 24'), rule('Split it up', `${F.a} × (${F.b} + ${F.c}) = ${F.a} × ${F.b} + ${F.a} × ${F.c}`, '6 × 14 = 6 × 10 + 6 × 4 = 84'), rule('One and zero', `${F.a} × 1 = ${F.a} &nbsp; ${F.a} × 0 = 0`), rule('Names of the parts', 'factor × factor = product')]
    },
    {
      id: 'integers', name: 'Negative numbers', controls: [ctl('a', 'How many jumps', -5, 5, 1, 'a'), ctl('b', 'Size of each jump', -6, 6, 1, 'b')], init: { a: 3, b: -4 }, neg: true,
      view: ({ a, b }) => ({
        eq: eq(pn(a), '×', pn(b), num(a * b)),
        pic: lineFor(a * b, a && b ? range(Math.abs(a)).map(i => { const d = a < 0 ? -b : b; return { from: d * i, to: d * (i + 1), cls: 'b', label: num(d), i: i * 4 }; }) : []) + `<div class="side">${signTable('×', a, b)}<p>Find the sign of the first number on the left and the second number on top. Where they meet is the sign of the answer.</p></div>`,
        say: !a || !b ? 'Anything times zero is zero.' : a > 0 ? `Make ${plural(a, 'jump')} of ${num(b)}. You land on ${num(a * b)}.` : `The first number is negative, so turn around: make ${plural(-a, 'jump')} of ${num(-b)}. You land on ${num(a * b)}.`,
        steps: [`Multiply the sizes: ${Math.abs(a)} × ${Math.abs(b)} = ${Math.abs(a * b)}`, !a || !b ? 'Zero has no sign.' : a * b > 0 ? 'The signs are the same, so the answer is positive.' : 'The signs are different, so the answer is negative.', `${A(pn(a))} × ${B(pn(b))} = ${C(num(a * b))}`]
      }),
      ok: s => s.a && s.b && (s.a < 0 || s.b < 0),
      ask: ({ a, b }) => ({ q: askOp(pn(a), '×', pn(b)), a: a * b, w: [-a * b, a + b, a * b + b] }), rules: signRules('×')
    },
    {
      id: 'decimals', name: 'Decimals', controls: [ctl('a', 'Across', 0.1, 2, 0.1, 'a'), ctl('b', 'Down', 0.1, 2, 0.1, 'b')], init: { a: 0.6, b: 0.4 },
      view: ({ a, b }) => {
        const x = Math.round(a * 10), y = Math.round(b * 10);
        return {
          eq: eq(num(a), '×', num(b), num(a * b)),
          pic: areaModel(x, 10, y, 10) + cap(`The thick square is 1 whole, cut into 100 small squares. The green part has ${A(x)} × ${B(y)} = ${C(x * y)} small squares, so it is ${C(num(a * b))}.`),
          say: `${num(a)} across and ${num(b)} down covers ${x * y} hundredths, which is ${num(a * b)}.`,
          steps: [`Forget the points for a moment: ${x} × ${y} = ${num(x * y)}`, 'Count the digits after both points: 1 + 1 = 2.', `Put 2 digits after the point in the answer: ${C((x * y / 100).toFixed(2))}${x * y % 10 ? '' : ` = ${C(num(a * b))}`}`]
        };
      },
      ok: s => s.a !== 1 && s.b !== 1 && !(s.a === 2 && s.b === 2),
      ask: ({ a, b }) => ({ q: askOp(num(a), '×', num(b)), a: r6(a * b), step: 0.01, w: [r6(a * b * 10), r6(a * b / 10), r6(a + b)] }),
      rules: [rule('Count the decimal places', 'places in the answer = places in both numbers added', '0.3 × 0.25 = 0.075 &nbsp; (1 + 2 = 3 places)'), rule('Smaller than 1 shrinks', 'Multiplying by a number between 0 and 1 makes a positive number smaller', '8 × 0.5 = 4')]
    },
    {
      id: 'fractions', name: 'Fractions', controls: fracCtl(), init: { an: 2, ad: 3, bn: 3, bd: 4 }, norm: proper,
      view: s => {
        const n = s.an * s.bn, d = s.ad * s.bd;
        return {
          eq: eq(frac(s.an, s.ad), '×', frac(s.bn, s.bd), frText(n, d)),
          pic: areaModel(s.an, s.ad, s.bn, s.bd) + cap(`Shade ${A(frac(s.an, s.ad))} across and ${B(frac(s.bn, s.bd))} down. They overlap on ${C(n)} pieces out of ${d}.`),
          say: `Take ${s.an} over ${s.ad} of ${s.bn} over ${s.bd}. That is ${n} pieces out of ${d}.`,
          steps: [`Multiply the tops: ${s.an} × ${s.bn} = ${n}`, `Multiply the bottoms: ${s.ad} × ${s.bd} = ${d}`, simplify(n, d)]
        };
      },
      ok: s => s.an < s.ad && s.bn < s.bd,
      ask: s => { const n = s.an * s.bn, d = s.ad * s.bd; return { q: askOp(frac(s.an, s.ad), '×', frac(s.bn, s.bd)), a: frText(n, d), w: [frText(n, s.ad + s.bd), frText(s.an * s.bd, s.ad * s.bn), ...fracWrong(n, d)] }; },
      rules: [rule('Top × top, bottom × bottom', `${vf(F.a, F.b)} × ${vf(F.c, F.d)} = ${vf(`${F.a} × ${F.c}`, `${F.b} × ${F.d}`)}`, `${frac(2, 3)} × ${frac(3, 4)} = ${frac(6, 12)} = ${frac(1, 2)}`), rule('“Of” means times', `${vf(F.a, F.b)} of ${F.c} = ${F.c} ÷ ${F.b} × ${F.a}`, `${frac(3, 4)} of 20 = 20 ÷ 4 × 3 = 15`)]
    }]
};

const DIV = {
  id: 'divide', name: 'Division', sym: '÷', group: 'The four operations', intro: 'Division shares an amount equally, or counts how many groups fit. The answer is called the quotient.',
  tabs: [
    {
      id: 'whole', name: 'Whole numbers', controls: [ctl('a', 'Things to share', 0, 144, 1, 'a'), ctl('b', 'Number of groups', 1, 12, 1, 'b')], init: { a: 23, b: 4 }, easy: { a: 30, b: 5 }, medium: { a: 72, b: 9 },
      view: ({ a, b }) => {
        const q = Math.floor(a / b), r = a % b;
        return {
          eq: eq(num(a), '÷', num(b), num(q)) + (r ? ` <span class="rem-t">remainder ${r}</span>` : ''),
          pic: `<div class="plates">${range(b).map(g => `<div class="plate" style="width:${Math.max(5, Math.ceil(Math.sqrt(q) * 1.3)) * 18 + 24}px">${dots(q, 'dc', i => i * b + g)}<small>${q}</small></div>`).join('')}</div>` + (r ? row('Left over', dots(r, 'db', i => q * b + i)) : '') +
            cap(r ? `Everyone gets ${C(q)}. There are ${B(r)} left, which is not enough for another round.` : `Everything is shared fairly, with nothing left over.`),
          say: `Share ${num(a)} between ${plural(b, 'group')}. Each group gets ${num(q)}${r ? `, with ${r} left over` : ''}.`,
          steps: ['Go one digit at a time from the left: <b>divide, multiply, subtract, bring down</b>.', longDivision(a, b), `Check: ${C(q)} × ${B(b)}${r ? ` + ${r}` : ''} = ${A(num(a))}`, ...(r ? [`As a decimal: ${a} ÷ ${b} ${eqv(a / b)}`] : [])]
        };
      },
      ok: s => s.b > 1 && s.a > s.b,
      ask: ({ a, b }) => {
        const q = Math.floor(a / b), r = a % b, t = (x, y) => num(x) + (y ? ` remainder ${y}` : '');
        return { q: askOp(num(a), '÷', num(b)), a: t(q, r), w: [t(q + 1, r), t(q - 1, r), t(q, (r + 1) % b), t(q + 2, r), t(q + 1, (r + 1) % b)] };
      },
      rules: [rule('Names of the parts', 'dividend ÷ divisor = quotient'), rule('Check your answer', 'dividend = divisor × quotient + remainder', '23 = 4 × 5 + 3'), rule('One and itself', `${F.a} ÷ 1 = ${F.a} &nbsp; ${F.a} ÷ ${F.a} = 1`, `(${F.a} is not 0)`), rule('Zero', `0 ÷ ${F.a} = 0`, 'You can never divide <b>by</b> 0. No answer would work.')]
    },
    {
      id: 'integers', name: 'Negative numbers', controls: [ctl('a', 'Number to divide', -30, 30, 1, 'a'), ctl('b', 'Divide by', -6, 6, 1, 'b')], init: { a: -12, b: 3 }, neg: true, norm: snapMultiple,
      view: ({ a, b }) => {
        const q = r6(a / b), d = a < 0 ? -Math.abs(b) : Math.abs(b), k = Math.abs(q);
        return {
          eq: eq(pn(a), '÷', pn(b), num(q)),
          pic: lineFor(a, range(k).map(i => ({ from: d * i, to: d * (i + 1), cls: 'b', label: k <= 7 ? num(d) : '', i: i * 3 }))) + `<div class="side">${signTable('÷', a, b)}<p>The number line counts how many jumps of size ${Math.abs(b)} reach ${A(num(a))}. The table gives the sign.</p></div>`,
          say: a === 0 ? `Zero divided by ${num(b)} is zero.` : `${plural(k, 'jump')} of size ${Math.abs(b)} reach ${num(a)}. ${q > 0 ? 'The signs are the same, so the answer is positive.' : 'The signs are different, so the answer is negative.'}`,
          steps: [`Divide the sizes: ${Math.abs(a)} ÷ ${Math.abs(b)} = ${k}`, a === 0 ? 'Zero has no sign.' : q > 0 ? 'Same signs: the answer is positive.' : 'Different signs: the answer is negative.', `Check: ${C(pn(q))} × ${B(pn(b))} = ${A(num(a))}`]
        };
      },
      ok: s => s.a && (s.a < 0 || s.b < 0) && Math.abs(s.b) > 1,
      ask: ({ a, b }) => ({ q: askOp(pn(a), '÷', pn(b)), a: r6(a / b), w: [r6(-a / b), a - b, r6(a / b) + 1] }), rules: signRules('÷')
    },
    {
      id: 'decimals', name: 'Decimals', controls: [ctl('a', 'Length to cut', 0.1, 6, 0.1, 'a'), ctl('b', 'Size of each piece', 0.1, 2, 0.1, 'b')], init: { a: 2.4, b: 0.6 },
      tune: (s, lv) => { if (lv === 'easy') { s.b = r6(rand(2, 9) / 10); s.a = r6(s.b * rand(2, 6)); } },
      view: ({ a, b }) => {
        const x = Math.round(a * 10), y = Math.round(b * 10), full = Math.floor(x / y), left = x % y, v = rounded(x / y), places = [0, 1, 2, 3, 4].find(k => (x * 10 ** k) % y === 0) ?? 3;
        return {
          eq: eq(num(a), '÷', num(b), v.text, v.sign),
          pic: row(A(num(a)), `<div class="strip"><span class="f-a" style="flex:1"></span></div>`) + row(`Pieces of ${B(num(b))}`, `<div class="strip cut${full > 9 ? ' tight' : ''}">${range(full).map(i => `<span class="an f-b" style="flex:${y};--i:${i * 3}">${full <= 12 ? i + 1 : ''}</span>`).join('')}${left ? `<span class="an f-part" style="flex:${left};--i:${full * 3}"></span>` : ''}</div>`) +
            cap(left ? `${C(full)} whole ${full === 1 ? 'piece fits' : 'pieces fit'}. The striped bit is ${frac(left, y)} of another piece, so the answer is ${C(mixed(x, y))}.` : `Exactly ${C(full)} ${full === 1 ? 'piece fits' : 'pieces fit'}.`),
          say: `How many pieces of ${num(b)} fit into ${num(a)}? The answer is ${v.ends ? '' : 'about '}${v.text}.`,
          steps: ['Make the divisor a whole number: multiply <b>both</b> numbers by 10.', `${A(num(a))} ÷ ${B(num(b))} = ${A(x)} ÷ ${B(y)}`, `Now divide as usual${places ? ', adding zeros after the point to carry on' : ''}:${longDivision(x, y, places)}`, `${x} ÷ ${y} ${v.sign} ${C(v.text)}${v.ends ? '' : ' &nbsp; (the decimal never ends, so we round it to 2 places)'}`]
        };
      },
      ok: s => s.b !== 1 && s.a > s.b && isExact(s.a / s.b),
      ask: ({ a, b }) => ({ q: askOp(num(a), '÷', num(b)), a: r6(a / b), step: isExact(a / b, 0) ? 1 : 0.1, w: [r6(a / b * 10), r6(a / b / 10)] }),
      rules: [rule('Shift both points', `${F.a} ÷ ${F.b} = (${F.a} × 10) ÷ (${F.b} × 10)`, '2.4 ÷ 0.6 = 24 ÷ 6 = 4'), rule('Smaller than 1 grows', 'Dividing by a number between 0 and 1 makes a positive number bigger', '4 ÷ 0.5 = 8')]
    },
    {
      id: 'fractions', name: 'Fractions', controls: fracCtl(), init: { an: 3, ad: 4, bn: 1, bd: 8 }, norm: proper,
      view: s => {
        const m = lcm(s.ad, s.bd), x = s.an * m / s.ad, y = s.bn * m / s.bd, n = s.an * s.bd, d = s.ad * s.bn, full = Math.floor(x / y), left = x % y;
        const group = (k, len, cls) => `<div class="grp">${range(len).map(i => `<span class="an ${i < k ? cls : ''}" style="--i:${i}"></span>`).join('')}</div>`;
        return {
          eq: eq(frac(s.an, s.ad), '÷', frac(s.bn, s.bd), mixed(n, d)),
          pic: row(A(frac(s.an, s.ad)), frBar(fill(x, 'a'), m)) + row(B(frac(s.bn, s.bd)), frBar(fill(y, 'b'), m)) + row('Groups', `<div class="grps">${range(full).map(() => group(y, y, 'f-c')).join('')}${left ? group(left, y, 'f-c') : ''}</div>`) +
            cap(`Cut into pieces of ${frac(1, m)}: we have ${A(x)} pieces, and each group needs ${B(y)}. ${left ? `That makes ${full} full and ${frac(left, y)} of a group.` : `That makes ${plural(full, 'group')}.`}`),
          say: `How many groups of ${s.bn} over ${s.bd} fit into ${s.an} over ${s.ad}? ${x} pieces in groups of ${y}.`,
          steps: [`<b>Keep</b> the first fraction: ${A(frac(s.an, s.ad))}`, '<b>Change</b> ÷ to ×', `<b>Flip</b> the second fraction: ${B(frac(s.bn, s.bd))} becomes ${B(frac(s.bd, s.bn))}`, `${A(frac(s.an, s.ad))} × ${B(frac(s.bd, s.bn))} = ${simplest(n, d)}`]
        };
      },
      ok: s => s.an < s.ad && s.bn < s.bd,
      ask: s => { const n = s.an * s.bd, d = s.ad * s.bn; return { q: askOp(frac(s.an, s.ad), '÷', frac(s.bn, s.bd)), a: frText(n, d), w: [frText(d, n), frText(s.an * s.bn, s.ad * s.bd), ...fracWrong(n, d)] }; },
      rules: [rule('Keep, change, flip', `${vf(F.a, F.b)} ÷ ${vf(F.c, F.d)} = ${vf(F.a, F.b)} × ${vf(F.d, F.c)}`, `${frac(3, 4)} ÷ ${frac(1, 8)} = ${frac(3, 4)} × ${frac(8, 1)} = 6`)]
    }]
};

/* ================= KINDS OF NUMBERS ================= */
const PLACES = [['Thousands', 1000], ['Hundreds', 100], ['Tens', 10], ['Ones', 1], ['Tenths', 0.1], ['Hundredths', 0.01]];
const PK = ['p3', 'p2', 'p1', 'p0', 'd1', 'd2'];
const placeVal = s => r6(PK.reduce((t, k, i) => t + s[k] * PLACES[i][1], 0));
const SHIFT = [4, 3, 2, 1, 0, -1, -2, -3], SHN = ['10,000s', '1,000s', '100s', '10s', '1s', '0.1s', '0.01s', '0.001s'];
function shiftRow(v, cls, cols) {
  const [w, f = ''] = v.toFixed(3).split('.'), dec = f.replace(/0+$/, '');
  return cols.map(p => { const ch = p >= 0 ? w[w.length - 1 - p] : dec[-p - 1]; return `<td class="${cls} ${p === 0 ? 'pt' : ''}">${ch ?? ''}</td>`; }).join('');
}
const PLACE = {
  id: 'place-value', name: 'Place value', sym: '123', group: 'Kinds of numbers', intro: 'The same digit is worth more or less depending on where it sits.',
  tabs: [
    {
      id: 'digits', name: 'What each digit is worth', controls: PK.map((k, i) => ctl(k, PLACES[i][0], 0, 9)), init: { p3: 4, p2: 3, p1: 0, p0: 6, d1: 2, d2: 5 },
      view: s => {
        const v = placeVal(s), on = PK.map((k, i) => [s[k], PLACES[i][1]]).filter(x => x[0]), dec = s.d1 * 10 + s.d2;
        return {
          eq: C(num(v)),
          pic: `<div class="pv">${PK.map((k, i) => `<div class="pvc p${i} ${i === 3 ? 'pt' : ''}"><small>${PLACES[i][0]}</small><b>${s[k]}</b><div class="disc">${range(s[k]).map(j => `<span class="an" style="--i:${i * 4 + j}">${num(PLACES[i][1])}</span>`).join('')}</div><i>${num(s[k] * PLACES[i][1])}</i></div>`).join('')}</div>` + cap('Each place is worth 10 times the place on its right.'),
          say: `${words(Math.floor(v))}${dec ? ' point ' + (s.d2 ? [s.d1, s.d2] : [s.d1]).map(words).join(' ') : ''}.`,
          steps: [`Expanded form: ${on.map(([d, p]) => num(d * p)).join(' + ') || 0} = ${C(num(v))}`, `As digit × place: ${on.map(([d, p]) => `${d} × ${num(p)}`).join(' + ') || 0}`, ...(s.p0 === 0 || s.p1 === 0 || s.p2 === 0 ? ['A 0 holds a place open so the other digits stay where they belong.'] : [])]
        };
      },
      ok: s => s.p3 > 0,
      ask: s => {
        const i = pick(range(6).filter(j => s[PK[j]])), d = s[PK[i]];
        const show = PK.map((k, j) => (j === 1 ? ',' : j === 4 ? '.' : '') + (j === i ? `<u>${s[k]}</u>` : s[k])).join('');
        return { q: `What is the underlined digit worth in ${show}?`, a: r6(d * PLACES[i][1]), w: shuffle(PLACES.map(p => r6(d * p[1]))) };
      },
      rules: [rule('Value of a digit', 'digit × place = value', '3 in the hundreds place = 3 × 100 = 300'), rule('Moving one place', 'left = 10 times bigger &nbsp; right = 10 times smaller')]
    },
    {
      id: 'shift', name: '× and ÷ by 10, 100, 1,000', controls: [ctl('a', 'Number', 0.1, 99.9, 0.1, 'a'), choice('k', 'Do this', [[1, '× 10'], [2, '× 100'], [3, '× 1,000'], [-1, '÷ 10'], [-2, '÷ 100']], 'b')], init: { a: 4.7, k: 2 },
      view: ({ a, k }) => {
        const v = r6(a * 10 ** k), t = num(10 ** Math.abs(k)), op = k > 0 ? '×' : '÷', n = Math.abs(k);
        const places = x => { const [w, f = ''] = String(x).split('.'); return [w.length - 1, -f.length]; }, [ta, ba] = places(a), [tv, bv] = places(v);
        const cols = narrow ? SHIFT.filter(q => q <= Math.max(ta, tv) && q >= Math.min(ba, bv, -1)) : SHIFT;   // phones show only the columns in use
        return {
          eq: eq(num(a), op, t, num(v)),
          pic: `<table class="shift"><tr>${cols.map(q => `<th class="${q === 0 ? 'pt' : ''}">${SHN[4 - q]}</th>`).join('')}</tr><tr>${shiftRow(a, 'a', cols)}</tr><tr>${shiftRow(v, 'c', cols)}</tr></table>` + cap(`The thick line is the decimal point. It stays still. Every digit slides ${plural(n, 'place')} to the ${k > 0 ? 'left' : 'right'}.`),
          say: `${num(a)} ${k > 0 ? 'times' : 'divided by'} ${t} is ${num(v)}. The digits slide ${plural(n, 'place')} ${k > 0 ? 'left' : 'right'}.`,
          steps: [`${t} has ${plural(n, 'zero')}, so slide ${plural(n, 'place')}.`, k > 0 ? 'Multiplying makes the number bigger: slide left.' : 'Dividing makes the number smaller: slide right.', 'Fill empty places up to the point with zeros.', `Answer: ${C(num(v))}`]
        };
      },
      ask: ({ a, k }) => { const v = r6(a * 10 ** k); return { q: askOp(num(a), k > 0 ? '×' : '÷', num(10 ** Math.abs(k))), a: v, w: [r6(v * 10), r6(v / 10), r6(v * 100), r6(a * 10 ** -k)] }; },
      rules: [rule('Times 10, 100, 1,000', 'slide the digits left, one place for each zero', '4.7 × 100 = 470'), rule('Divide by 10, 100, 1,000', 'slide the digits right, one place for each zero', '4.7 ÷ 10 = 0.47')]
    },
    {
      id: 'rounding', name: 'Rounding', controls: [ctl('a', 'Number', 0, 1000, 1, 'a'), choice('k', 'Round to the nearest', [[10, '10'], [100, '100']], 'b')], init: { a: 347, k: 10 },
      view: ({ a, k }) => {
        const lo = Math.floor(a / k) * k, hi = lo + k, v = Math.floor(a / k + 0.5) * k, d = Math.floor(a / (k / 10)) % 10, exact = a % k === 0;
        return {
          eq: `${A(num(a))} ${exact ? '=' : '≈'} ${C(num(v))}`,
          pic: numberLine(lo, hi, exact ? [] : [{ from: a, to: v, cls: 'b', label: v > a ? 'up' : 'down' }], v, { unit: k / 10, step: k / 10, points: exact ? [] : [{ v: a, cls: 'a', below: true }] }) + cap(exact ? `${num(a)} is already a multiple of ${k}.` : `${num(a)} is between ${num(lo)} and ${num(hi)}. Halfway is ${num(lo + k / 2)}. Halfway or more goes up.`),
          say: `${num(a)} rounded to the nearest ${k} is ${num(v)}.`,
          steps: [`Look at the digit just right of the ${k === 10 ? 'tens' : 'hundreds'} place. It is <b>${d}</b>.`, d >= 5 ? '5 or more: round up.' : '4 or less: round down.', `Answer: ${C(num(v))}`]
        };
      },
      ok: s => s.a % s.k !== 0 && s.a > s.k,
      ask: ({ a, k }) => { const v = Math.floor(a / k + 0.5) * k; return { q: `Round ${A(num(a))} to the nearest ${k}`, a: v, step: k, w: [v > a ? v - k : v + k, v + 2 * k] }; },
      rules: [rule('Which way?', 'next digit 0 to 4: round down &nbsp; 5 to 9: round up', '347 to the nearest 10 is 350'), rule('Works for decimals too', 'look one digit past the place you want', '3.276 to 2 decimal places is 3.28')]
    }]
};

const INTEGERS = {
  id: 'integers', name: 'Negative numbers', sym: '−3', group: 'Kinds of numbers', intro: 'Numbers below zero have a minus sign. Whole numbers, their negatives and zero are all called integers.',
  tabs: [
    {
      id: 'zero', name: 'Above and below zero', controls: [ctl('n', 'Number', -10, 10, 1, 'a')], init: { n: -4 }, neg: true,
      view: ({ n }) => {
        const z = Math.abs(n), o = r6(-n), hop = (to, cls) => ({ from: 0, to, cls, label: z >= (narrow ? 6 : 4) ? `${z} steps` : num(z) });
        return {
          eq: n ? `${A(num(n))} and ${B(num(o))} are opposites` : `${A(0)} is its own opposite`,
          pic: `<div class="boards">${thermometer(n)}<div class="grow">${numberLine(-10, 10, n ? [hop(n, 'a'), hop(o, 'b')] : [], undefined, { points: n ? [{ v: n, cls: 'a', below: true }, { v: o, cls: 'b', below: true }] : [{ v: 0, cls: 'a', below: true }] })}</div></div>` +
            cap(n ? `Both numbers are ${plural(z, 'step')} from zero, on opposite sides. ${A(num(n) + '°C')} is ${plural(z, 'degree')} ${n < 0 ? 'below' : 'above'} freezing.` : 'Zero is neither positive nor negative. Water freezes at 0°C.'),
          say: n ? `${num(n)} is ${plural(z, 'step')} ${n < 0 ? 'left' : 'right'} of zero. Its opposite is ${num(o)}.` : 'Zero is neither positive nor negative.',
          steps: ['Numbers right of zero are positive. Numbers left of zero are negative.', n ? `Flip the sign to get the opposite: ${A(num(n))} becomes ${B(num(o))}` : 'Zero has no sign to flip.', `The distance from zero is called the <b>absolute value</b>: |${A(num(n))}| = ${C(z)}`]
        };
      },
      ok: s => s.n !== 0, tune: s => { if (Math.random() < 0.5) s.n = -Math.abs(s.n); },
      ask: ({ n }) => (Math.random() < 0.5 ? { q: `What is the opposite of ${A(num(n))}?`, a: r6(-n), w: [n, 0, r6(-n + 1)] } : { q: `|${A(num(n))}| = ${qm}`, a: Math.abs(n), w: [-Math.abs(n), 0, Math.abs(n) + 1] }),
      rules: [rule('Integers', '… −3, −2, −1, 0, 1, 2, 3 …', 'Whole numbers, their negatives, and zero'), rule('Opposites', `−(−${F.a}) = ${F.a}`, '−(−4) = 4'), rule('Absolute value', `|${F.a}| = distance from 0`, '|−4| = 4 and |4| = 4')]
    },
    {
      id: 'compare', name: 'Which is bigger?', controls: two(10, 1, 'First number', 'Second number', -10), init: { a: -7, b: -3 }, neg: true,
      view: ({ a, b }) => {
        const k = compare(a, b), hi = a > b ? A(num(a)) : B(num(b)), lo = a > b ? B(num(b)) : A(num(a));
        return {
          eq: `${A(num(a))} ${k.sign} ${B(num(b))}`,
          pic: numberLine(-10, 10, [], undefined, { points: [{ v: a, cls: 'a' }, { v: b, cls: 'b' }] }) + cap('Numbers get bigger as you move right, so the number further right is always the bigger one.'),
          say: `${num(a)} ${k.text} ${num(b)}.`,
          steps: ['Find both numbers on the line.', a === b ? 'They are in the same place, so they are equal.' : `${hi} is further right than ${lo}, so ${hi} is bigger.`, ...(a < 0 && b < 0 && a !== b ? [`Careful: both are negative, so the one closer to zero is bigger. ${hi}°C is warmer than ${lo}°C.`] : [])]
        };
      },
      ok: s => s.a < 0 || s.b < 0,
      ask: ({ a, b }) => ({ q: askSign(num(a), num(b)), a: compare(a, b).opt, w: SIGNS, fixed: true }),
      rules: [rule('Around zero', 'negative &lt; 0 &lt; positive', '−8 &lt; 0 &lt; 2'), rule('Two negatives', 'closer to zero is bigger', '−3 &gt; −7'), rule('The signs', '&lt; smaller than &nbsp; &gt; bigger than', 'The wide end always faces the bigger number')]
    }]
};

const DECIMALS = {
  id: 'decimals', name: 'Decimals', sym: '0.1', group: 'Kinds of numbers', intro: 'Decimals show parts of a whole using tenths, hundredths and thousandths.',
  tabs: [
    {
      id: 'meaning', name: 'What is a decimal?', controls: [ctl('x', 'Number', 0, 2, 0.01, 'c')], init: { x: 0.37 }, easy: { x: 0.99 },
      view: ({ x }) => {
        const n = Math.round(x * 100), w = Math.floor(n / 100), t = Math.floor(n / 10) % 10, h = n % 10;
        const bits = [w && plural(w, 'whole'), t && plural(t, 'tenth'), h && plural(h, 'hundredth')].filter(Boolean);
        return {
          eq: `${C(num(x))} = ${C(frac(n, 100))}`,
          pic: hundredGrid(fill(n, 'c')) + cap(`A big square is 1 whole. A full column is 1 tenth. A small square is 1 hundredth. ${bits.length ? `Here we have ${andList(bits)}.` : 'Nothing is filled yet.'}`),
          say: `${num(x)} is ${andList(bits) || 'nothing at all'}.`,
          steps: [`Split it by place: ${num(x)} = ${w} + ${num(t / 10)} + ${num(h / 100)}`, `Count every small square: ${plural(n, 'hundredth')}, so ${C(num(x))} = ${frac(n, 100)}${gcd(n, 100) > 1 && n ? ` = ${C(mixed(n, 100))}` : ''}`, `If one whole is 1 metre, this is ${plural(n, 'centimetre')}.`]
        };
      },
      ok: s => s.x > 0 && s.x !== 1 && s.x !== 2,
      ask: ({ x }) => { const n = Math.round(x * 100), t = Math.floor(n / 10) % 10, h = n % 10; return { q: `${hundredGrid(fill(n, 'c'))}<p>One big square is 1 whole. Which decimal is shown?</p>`, a: x, step: 0.01, w: [r6(x * 10), r6(x / 10), r6(Math.floor(x) + h / 10 + t / 100)] }; },
      rules: [rule('Tenths', `0.1 = ${frac(1, 10)}`, '10 tenths make 1 whole'), rule('Hundredths', `0.01 = ${frac(1, 100)}`, '100 hundredths make 1 whole'), rule('Thousandths', `0.001 = ${frac(1, 1000)}`, '1,000 thousandths make 1 whole'), rule('Decimal to fraction', 'digits after the point, over 10, 100 or 1,000', `0.37 = ${frac(37, 100)}`)]
    },
    {
      id: 'compare', name: 'Which is bigger?', controls: two(1, 0.01), init: { a: 0.5, b: 0.45 },
      view: ({ a, b }) => {
        const k = compare(a, b), [p, q] = [a.toFixed(2), b.toFixed(2)], at = [0, 2, 3].find(i => p[i] !== q[i]), g = (v, label, cls) => `<figure>${hundredGrid(fill(v * 100, cls))}<figcaption>${label}</figcaption></figure>`;
        return {
          eq: `${A(num(a))} ${k.sign} ${B(num(b))}`,
          pic: `<div class="boards">${g(a, A(num(a)), 'a')}${g(b, B(num(b)), 'b')}</div>` + cap('A longer decimal is not always a bigger one. Look at how much is filled.'),
          say: `${num(a)} ${k.text} ${num(b)}.`,
          steps: [`Give both the same number of digits: ${A(p)} and ${B(q)}`, 'Compare one place at a time from the left: ones, then tenths, then hundredths.', at === undefined ? 'Every place matches, so they are equal.' : `The ${{ 0: 'ones', 2: 'tenths', 3: 'hundredths' }[at]} are the first to differ: ${A(p[at])} and ${B(q[at])}. So ${A(num(a))} ${k.text} ${B(num(b))}.`]
        };
      },
      ok: s => s.a > 0 && s.b > 0, tune: s => { if (Math.random() < 0.6) { const k = pick(['a', 'b']); s[k] = r6(Math.round(s[k] * 10) / 10); } },
      ask: ({ a, b }) => ({ q: askSign(num(a), num(b)), a: compare(a, b).opt, w: SIGNS, fixed: true }),
      rules: [rule('Fill with zeros first', '0.5 = 0.50', '0.50 &gt; 0.45, so 0.5 &gt; 0.45'), rule('Go from the left', 'the first place that differs decides', '0.62 &gt; 0.59 because 6 tenths &gt; 5 tenths')]
    },
    {
      id: 'zoom', name: 'Zoom in', controls: [ctl('x', 'Number', 0, 0.999, 0.001, 'c')], init: { x: 0.354 }, easy: { x: 0.999 }, medium: { x: 0.999 },
      view: ({ x }) => {
        const v = Math.round(x * 1000), [t, h, k] = [Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10];
        return {
          eq: `${C(num(x))} = ${C(frac(v, 1000))}`,
          pic: zoomLines(v) + cap('Each line takes one small piece of the line above and cuts it into 10 again. You could keep zooming in forever.'),
          say: `${num(x)} is ${plural(t, 'tenth')}, ${plural(h, 'hundredth')} and ${plural(k, 'thousandth')}.`,
          steps: [`The 1st digit after the point counts tenths. ${plural(t, 'tenth')} takes us to ${num(t / 10)}.`, `The 2nd digit counts hundredths. ${plural(h, 'more hundredth')} takes us to ${num((t * 10 + h) / 100)}.`, `The 3rd digit counts thousandths. ${plural(k, 'more thousandth')} takes us to ${C(num(x))}.`]
        };
      },
      ok: s => s.x > 0.009, tune: (s, lv) => { if (lv === 'easy') s.x = r6(rand(1, 99) / 100); },
      ask: ({ x }) => { const d = r6(x * 100) % 1 === 0 ? 100 : 1000; return { q: `Write ${frac(Math.round(x * d), d)} as a decimal`, a: x, step: 1 / d, w: [r6(x * 10), r6(x / 10), r6(x * 100)] }; },
      rules: [rule('Places after the point', 'tenths, hundredths, thousandths', '0.354 = 0.3 + 0.05 + 0.004'), rule('Over 1,000', `${vf(F.a, '1,000')} has 3 digits after the point`, `${frac(354, 1000)} = 0.354`)]
    }]
};

const FRACTIONS = {
  id: 'fractions', name: 'Fractions', sym: '½', group: 'Kinds of numbers', intro: 'A fraction is a number made of equal parts of a whole.',
  tabs: [
    {
      id: 'meaning', name: 'What is a fraction?', controls: [ctl('n', 'Top: parts we have', 0, 24, 1, 'c'), ctl('d', 'Bottom: parts in a whole', 1, 12)], init: { n: 3, d: 4 }, norm: s => { s.n = Math.min(s.n, s.d * 4); },
      view: ({ n, d }) => ({
        eq: `${C(frac(n, d))}${n >= d && d > 1 ? ` = ${C(mixed(n, d))}` : ''}`,
        pic: pies(n, d) + frBar(fill(n, 'c'), d) + cap(`Each whole is cut into ${plural(d, 'equal part')}. We have ${C(n)}.`),
        say: `${n} over ${d} means ${plural(n, 'part')}, when a whole is cut into ${plural(d, 'equal part')}.`,
        steps: ['The <b>top</b> (numerator) counts the parts we have.', 'The <b>bottom</b> (denominator) says how many equal parts make one whole.', n < d ? 'The top is smaller than the bottom, so this is less than 1 whole.' : n === d ? 'The top equals the bottom, so this is exactly 1 whole.' : `The top is bigger, so this is more than 1 whole: ${n} ÷ ${d} = ${Math.floor(n / d)}${n % d ? ` remainder ${n % d}, or ${C(mixed(n, d))}` : ''}.`, `As a decimal: ${n} ÷ ${d} ${eqv(n / d, 3)}`]
      }),
      ok: s => s.d > 1 && s.n > 0 && s.n < 2 * s.d && s.n !== s.d,
      ask: ({ n, d }) => ({ q: `${pies(n, d)}<p>One circle is 1 whole. What fraction is filled?</p>`, a: frac(n, d), w: [frac(d, n), n < d ? frac(d - n, d) : frac(n + 1, d), frac(n, d + 1), frac(n + 1, d), frac(n, d + 2)] }),
      rules: [rule('The parts', vf('numerator', 'denominator')), rule('A fraction is a division', `${vf(F.a, F.b)} = ${F.a} ÷ ${F.b}`, `${frac(3, 4)} = 3 ÷ 4 = 0.75`), rule('Mixed to improper', `${F.a}${vf(F.b, F.c)} = ${vf(`${F.a} × ${F.c} + ${F.b}`, F.c)}`, `2${frac(1, 3)} = ${frac(7, 3)}`)]
    },
    {
      id: 'equal', name: 'Equal fractions', controls: [ctl('n', 'Top', 1, 8, 1, 'a'), ctl('d', 'Bottom', 2, 8, 1, 'a'), ctl('k', 'Cut each part into', 1, 6, 1, 'b')], init: { n: 2, d: 3, k: 4 }, norm: s => { s.n = Math.min(s.n, s.d); },
      view: ({ n, d, k }) => ({
        eq: `${A(frac(n, d))} = ${C(frac(n * k, d * k))}`,
        pic: row(A(frac(n, d)), frBar(fill(n, 'a'), d)) + row(C(frac(n * k, d * k)), frBar(fill(n * k, 'c'), d * k)) + cap('The filled length is the same. There are more pieces, but each piece is smaller.'),
        say: `${n} over ${d} is the same amount as ${n * k} over ${d * k}.`,
        steps: [`Multiply top and bottom by the same number: ${frac(`${n}`, d)} → ${n} × ${B(k)} = ${n * k} and ${d} × ${B(k)} = ${d * k}`, `To simplify, go back: divide both by their highest common factor, ${gcd(n * k, d * k)}.`, `Simplest form: ${C(frText(n, d))}`]
      }),
      ok: s => s.k > 1 && s.n < s.d,
      ask: ({ n, d, k }) => ({ q: `${A(frac(n, d))} = ${vf(qm, d * k)}`, a: n * k, w: [n + k, n * k + 1, n + d * k - d] }),
      rules: [rule('Make an equal fraction', `${vf(F.a, F.b)} = ${vf(`${F.a} × ${F.c}`, `${F.b} × ${F.c}`)}`, `${frac(2, 3)} = ${frac(8, 12)}`), rule('Simplify', `${vf(F.a, F.b)} = ${vf(`${F.a} ÷ HCF`, `${F.b} ÷ HCF`)}`, `${frac(8, 12)} = ${frac(2, 3)} &nbsp; (HCF is 4)`)]
    },
    {
      id: 'compare', name: 'Which is bigger?', controls: fracCtl(), init: { an: 3, ad: 4, bn: 2, bd: 3 }, norm: proper,
      view: s => {
        const x = s.an * s.bd, y = s.bn * s.ad, m = lcm(s.ad, s.bd), k = compare(x, y);
        return {
          eq: `${A(frac(s.an, s.ad))} ${k.sign} ${B(frac(s.bn, s.bd))}`,
          pic: row(A(frac(s.an, s.ad)), frBar(fill(s.an, 'a'), s.ad)) + row(B(frac(s.bn, s.bd)), frBar(fill(s.bn, 'b'), s.bd)) + cap('Compare the filled lengths. The longer one is the bigger fraction.'),
          say: `${s.an} over ${s.ad} ${k.text} ${s.bn} over ${s.bd}.`,
          steps: [`Give both the same bottom, ${m}: ${A(frac(s.an * m / s.ad, m))} and ${B(frac(s.bn * m / s.bd, m))}`, 'Now just compare the tops.', `Shortcut, cross-multiply: ${s.an} × ${s.bd} = ${A(x)} and ${s.bn} × ${s.ad} = ${B(y)}`]
        };
      },
      ok: s => s.an < s.ad && s.bn < s.bd,
      ask: s => ({ q: askSign(frac(s.an, s.ad), frac(s.bn, s.bd)), a: compare(s.an * s.bd, s.bn * s.ad).opt, w: SIGNS, fixed: true }),
      rules: [rule('Cross-multiply', `${vf(F.a, F.b)} &gt; ${vf(F.c, F.d)} when ${F.a} × ${F.d} &gt; ${F.b} × ${F.c}`, `${frac(3, 4)} &gt; ${frac(2, 3)} because 9 &gt; 8`), rule('Same top', 'the smaller bottom is the bigger fraction', `${frac(1, 3)} &gt; ${frac(1, 5)}`)]
    }]
};

const CONVERT = {
  id: 'same-amount', name: 'Fraction, decimal, percent', sym: '¼', group: 'Kinds of numbers', intro: 'Three ways to write exactly the same amount.',
  tabs: [{
    id: 'convert', name: 'Convert', controls: [ctl('p', 'Squares filled out of 100', 0, 100, 1, 'c')], init: { p: 25 },
    view: ({ p }) => ({
      eq: `${A(frText(p, 100))} = ${B(num(p / 100))} = ${C(p + '%')}`,
      pic: hundredGrid(fill(p, 'c')) + percentBar(p ? [{ p, cls: 'c', label: p + '%' }] : [], 1) + cap('The bar has percentages on top and decimals underneath.'),
      say: `${p} squares out of 100 is ${p} percent, or ${num(p / 100)}.`,
      steps: [`Percent means “out of 100”: ${C(p + '%')} = ${frac(p, 100)}`, `Simplify the fraction: ${A(frText(p, 100))}`, `Divide by 100 for the decimal: ${p} ÷ 100 = ${B(num(p / 100))}`,
        `<table class="ref"><tr><th>Fraction</th><th>Decimal</th><th>Percent</th></tr>${[[1, 2], [1, 4], [3, 4], [1, 5], [1, 10], [1, 3], [2, 3], [1, 8]].map(([n, d]) => `<tr><td>${frac(n, d)}</td><td>${n / d === Math.round(n / d * 1000) / 1000 ? num(n / d) : (n / d === 1 / 3 ? '0.333…' : '0.666…')}</td><td>${d === 3 ? `${n === 1 ? 33 : 66}${frac(n, 3)}` : num(n / d * 100)}%</td></tr>`).join('')}</table>`]
    }),
    ok: s => s.p > 0 && s.p < 100,
    ask: ({ p }) => {
      const t = rand(0, 2);
      if (t === 0) return { q: `${C(p + '%')} as a decimal`, a: r6(p / 100), step: 0.01, w: [r6(p / 10), p, r6(p / 1000)] };
      if (t === 1) return { q: `${B(num(p / 100))} as a percentage`, a: p + '%', w: [num(p / 10) + '%', num(p / 100) + '%', num(p * 10) + '%', (p + 1) + '%'] };
      return { q: `${C(p + '%')} as a fraction`, a: frText(p, 100), w: [frText(p, 10), frText(100 - p, 100), ...fracWrong(p, 100)] };
    },
    rules: [rule('Fraction to decimal', 'top ÷ bottom', `${frac(3, 4)} = 3 ÷ 4 = 0.75`), rule('Decimal to percent', '× 100%', '0.75 × 100% = 75%'), rule('Percent to decimal', '÷ 100', '75% = 75 ÷ 100 = 0.75'), rule('Fraction to percent', `${vf(F.a, F.b)} × 100%`, `${frac(3, 4)} × 100% = 75%`)]
  }]
};

const multiplesUpTo = (n, top) => range(Math.floor(top / n)).map(i => n * (i + 1));
const FACTORS = {
  id: 'factors', name: 'Factors and multiples', sym: '3·4', group: 'Kinds of numbers', intro: 'Factors divide a number exactly. Multiples are its times table.',
  tabs: [
    {
      id: 'factors', name: 'Factors and primes', controls: [ctl('n', 'Number', 1, 60, 1, 'c')], init: { n: 12 },
      view: ({ n }) => {
        const f = factors(n), pairs = f.filter(x => x * x <= n), pf = primeFactors(n);
        return {
          eq: `${C(n)} ${n === 1 ? 'has one factor' : isPrime(n) ? 'is prime' : `has ${f.length} factors`}`,
          pic: `<div class="boards rects">${pairs.map(x => { const w = n / x, s = fit(20, w); return `<figure>${svg(w * s + 2, x * s + 2, range(x).map(r => range(w).map(c => `<rect ${an(r + c)} x="${1 + c * s}" y="${1 + r * s}" width="${s}" height="${s}" fill="${HEX.c}" stroke="#fff"/>`).join('')).join(''), `${x} by ${w} rectangle`)}<figcaption>${A(x)} × ${B(w)}</figcaption></figure>`; }).join('')}</div>` +
            cap(n === 1 ? '1 is special. It is not prime, because a prime has exactly two factors.' : isPrime(n) ? 'Only one rectangle is possible, so this number is prime.' : `Every rectangle you can build from ${n} squares shows a pair of factors.`),
          say: `The factors of ${n} are ${f.join(', ')}.`,
          steps: [`Try 1, 2, 3… and keep the ones that divide ${n} exactly.`, `Factors: ${f.map(x => C(x)).join(', ')}`, n === 1 ? '1 has no prime factors.' : `Prime factors: ${n} = ${pf.join(' × ')}`]
        };
      },
      ok: s => s.n > 5,
      ask: ({ n }) => {
        const f = factors(n), non = range(n + 3).map(i => i + 2).filter(x => n % x);
        if (Math.random() < 0.4) return { q: `Is ${C(n)} a prime number?`, a: isPrime(n) ? 'Yes, prime' : 'No, not prime', w: ['Yes, prime', 'No, not prime'], fixed: true };
        return { q: `Which of these is a factor of ${C(n)}?`, a: num(pick(f.length > 2 ? f.slice(1, -1) : f)), w: shuffle(non).map(num) };
      },
      rules: [rule('Factor', `${F.b} is a factor of ${F.a} when ${F.a} ÷ ${F.b} has no remainder`, '3 is a factor of 12'), rule('Prime number', 'exactly two factors: 1 and itself', '2, 3, 5, 7, 11, 13, 17, 19, 23, 29…'), rule('Quick tests', 'by 2: ends in 0, 2, 4, 6, 8 &nbsp; by 5: ends in 0 or 5 &nbsp; by 3: digits add to a multiple of 3', '51: 5 + 1 = 6, so 3 divides 51')]
    },
    {
      id: 'multiples', name: 'Multiples', controls: [ctl('n', 'Multiples of', 1, 12, 1, 'c')], init: { n: 3 },
      view: ({ n }) => ({
        eq: `Multiples of ${C(n)}`,
        pic: `<div class="hundred">${range(100).map(i => `<span class="${(i + 1) % n === 0 ? 'on an' : ''} ${isPrime(i + 1) ? 'prime' : ''}" style="--i:${Math.floor(i / 2)}">${i + 1}</span>`).join('')}</div>` + cap('Green squares are multiples. Look for the pattern they make. Ringed numbers are prime.'),
        say: `The multiples of ${n} are ${multiplesUpTo(n, n * 6).join(', ')}, and so on.`,
        steps: [`Keep adding ${n}, or multiply ${n} by 1, 2, 3…`, `${multiplesUpTo(n, n * 10).map(x => C(x)).join(', ')}…`]
      }),
      ok: s => s.n > 1,
      ask: ({ n }) => { const m = n * rand(3, 12); return { q: `Which of these is a multiple of ${C(n)}?`, a: num(m), w: shuffle(range(n * 11).map(i => n + 1 + i).filter(x => x % n)).map(num) }; },
      rules: [rule('Multiple', `${F.a} × 1, ${F.a} × 2, ${F.a} × 3, …`, '7, 14, 21, 28…')]
    },
    {
      id: 'hcf-lcm', name: 'HCF and LCM', controls: [ctl('a', 'First number', 2, 30, 1, 'a'), ctl('b', 'Second number', 2, 30, 1, 'b')], init: { a: 12, b: 18 },
      view: ({ a, b }) => {
        const h = gcd(a, b), l = lcm(a, b), common = x => a % x === 0 && b % x === 0;
        const list = (arr, hit, best) => `<div class="tags">${arr.map((x, i) => `<span class="an ${x === best ? 'best' : hit(x) ? 'hit' : ''}" style="--i:${i}">${num(x)}</span>`).join('')}</div>`;
        const m = n => { const all = multiplesUpTo(n, l); return all.length > 14 ? list(all.slice(0, 11), () => 0, 0) + '…' + list([l], () => 0, l) : list(all, () => 0, l); };
        return {
          eq: pair(`HCF ${C(h)}`, `LCM ${C(num(l))}`),
          pic: row(`Factors of ${A(a)}`, list(factors(a), common, h)) + row(`Factors of ${B(b)}`, list(factors(b), common, h)) + row(`Multiples of ${A(a)}`, m(a)) + row(`Multiples of ${B(b)}`, m(b)) + cap('Outlined numbers are shared factors. Solid green marks the highest shared factor and the lowest shared multiple.'),
          say: `The highest common factor of ${a} and ${b} is ${h}. The lowest common multiple is ${l}.`,
          steps: [`Break into primes: ${A(a)} = ${primeFactors(a).join(' × ')} and ${B(b)} = ${primeFactors(b).join(' × ')}`, `HCF: multiply the primes they share. ${primeFactors(h).join(' × ') || 'They share none, so it is 1'}${h > 1 ? ` = ${C(h)}` : ''}`, `LCM: ${a} × ${b} ÷ ${h} = ${C(num(l))}`]
        };
      },
      ok: s => s.a !== s.b,
      ask: ({ a, b }) => { const h = gcd(a, b), l = lcm(a, b), H = Math.random() < 0.5; return { q: `${H ? 'Highest common factor' : 'Lowest common multiple'} of ${A(a)} and ${B(b)}`, a: H ? h : l, w: H ? [l, 1, 2, 3, h * 2] : [h, a * b, l * 2, a + b, l + a] }; },
      rules: [rule('Highest common factor', 'the biggest number that divides both'), rule('Lowest common multiple', 'the smallest number in both times tables'), rule('They are linked', `HCF × LCM = ${F.a} × ${F.b}`, '6 × 36 = 12 × 18 = 216')]
    }]
};

/* ================= USING NUMBERS ================= */
const friendly = key => (s, lv) => {
  if (lv === 'easy') { s.p = pick([10, 25, 50]); s[key] = 20 * rand(1, 10); }
  if (lv === 'medium') s.p = 10 * rand(1, 9);
};
function changeTab(up) {
  const op = up ? '+' : '−', dirn = up ? 'up' : 'down';
  return {
    id: up ? 'increase' : 'decrease', name: up ? 'Increase' : 'Decrease', controls: [ctl('a', 'Start amount', 10, 500, 10, 'a'), ctl('p', up ? 'Increase %' : 'Decrease %', 0, 100, 5, 'b')], init: up ? { a: 80, p: 25 } : { a: 60, p: 20 }, tune: friendly('a'),
    view: ({ a, p }) => {
      const d = r6(a * p / 100), v = r6(up ? a + d : a - d);
      return {
        eq: `${A(num(a))} ${dirn} ${B(p + '%')} = ${C(num(v))}`,
        pic: percentBar(up ? [{ p: 100, cls: 'a', label: num(a) }, { p, cls: 'b', label: '+' + num(d) }] : [{ p: 100 - p, cls: 'c', label: num(v) }, { p, cls: 'b', label: '−' + num(d) }], a) + cap(up ? `The whole bar is now ${100 + p}% of the start.` : `What is left is ${100 - p}% of the start.`),
        say: `${p} percent of ${num(a)} is ${num(d)}. ${up ? 'Add it on' : 'Take it off'} to get ${num(v)}.`,
        steps: [`Find ${p}% of ${num(a)}: ${num(a)} × ${p} ÷ 100 = ${B(num(d))}`, `${up ? 'Add it to' : 'Take it from'} the start: ${A(num(a))} ${op} ${B(num(d))} = ${C(num(v))}`, `In one go: ${num(a)} × ${num((up ? 100 + p : 100 - p) / 100)} = ${C(num(v))}`]
      };
    },
    ok: s => s.p > 0 && s.p < 100,
    ask: ({ a, p }) => { const d = r6(a * p / 100), v = r6(up ? a + d : a - d); return { q: `${A(num(a))} goes ${dirn} by ${B(p + '%')}. What is it now?`, a: v, step: a / 10, w: [r6(up ? a - d : a + d), d, up ? a + p : Math.abs(a - p)] }; },
    rules: up
      ? [rule('Increase', `new = start × ${vf('100 + percent', 100)}`, '80 up 25% = 80 × 1.25 = 100'), rule('Percent increase', `${vf('new − old', 'old')} × 100%`, `80 to 100: ${frac(20, 80)} × 100% = 25%`), rule('Profit', 'profit = selling price − cost price', ''), rule('Profit percent', `${vf('profit', 'cost price')} × 100%`), rule('Simple interest', `${vf('principal × rate × time', 100)}`, '1,000 at 5% a year for 2 years: 1,000 × 5 × 2 ÷ 100 = 100')]
      : [rule('Decrease', `new = start × ${vf('100 − percent', 100)}`, '60 down 20% = 60 × 0.8 = 48'), rule('Percent decrease', `${vf('old − new', 'old')} × 100%`, `60 to 48: ${frac(12, 60)} × 100% = 20%`), rule('Discount', 'sale price = price − discount'), rule('Loss percent', `${vf('cost price − selling price', 'cost price')} × 100%`)]
  };
}
const PERCENT = {
  id: 'percent', name: 'Percentages', sym: '%', group: 'Using numbers', intro: 'Percent means “out of 100”. Picture every amount cut into 100 equal parts.',
  tabs: [
    {
      id: 'of', name: 'Percent of a number', controls: [ctl('p', 'Percent', 0, 100, 5, 'a'), ctl('n', 'Of this amount', 10, 500, 10, 'b')], init: { p: 30, n: 200 }, tune: friendly('n'),
      view: ({ p, n }) => {
        const v = r6(p * n / 100);
        return {
          eq: `${A(p + '%')} of ${B(num(n))} = ${C(num(v))}`,
          pic: percentBar(p ? [{ p, cls: 'c', label: num(v) }] : [], n) + hundredGrid(fill(p, 'c')) + cap(`${B(num(n))} shared over 100 squares puts ${num(n / 100)} in each. We want ${A(p)} squares: ${p} × ${num(n / 100)} = ${C(num(v))}.`),
          say: `${p} percent of ${num(n)} is ${num(v)}.`,
          steps: [`Find 1%: ${num(n)} ÷ 100 = ${num(n / 100)}`, `Multiply by ${p}: ${num(n / 100)} × ${p} = ${C(num(v))}`, `Quick way: 10% is ${num(n / 10)} (just divide by 10), then build up to ${p}%.`]
        };
      },
      ok: s => s.p > 0 && s.p < 100,
      ask: ({ p, n }) => ({ q: `${A(p + '%')} of ${B(num(n))} = ${qm}`, a: r6(p * n / 100), step: n / 10, w: [r6(p * n / 1000), r6(n - p * n / 100), p] }),
      rules: [rule('Percent of a number', `${vf('percent', 100)} × number`, `30% of 200 = ${frac(30, 100)} × 200 = 60`), rule('Handy ones', `50% = ${frac(1, 2)} &nbsp; 25% = ${frac(1, 4)} &nbsp; 10% = ${frac(1, 10)} &nbsp; 1% = ${frac(1, 100)}`, '10% of 80 = 80 ÷ 10 = 8'), rule('It swaps!', `${F.a}% of ${F.b} = ${F.b}% of ${F.a}`, '4% of 50 = 50% of 4 = 2')]
    },
    {
      id: 'what', name: 'What percent is it?', controls: [ctl('a', 'Part', 0, 100, 1, 'a'), ctl('b', 'Whole', 5, 100, 5, 'b')], init: { a: 12, b: 40 }, norm: s => { s.a = Math.min(s.a, s.b); },
      tune: (s, lv) => { if (lv === 'easy') { s.b = pick([10, 20, 50, 100]); s.a = rand(1, s.b - 1); } },
      view: ({ a, b }) => {
        const p = a / b * 100, v = rounded(p, 1);
        return {
          eq: `${A(a)} out of ${B(b)} ${v.sign} ${C(v.text + '%')}`,
          pic: percentBar(a ? [{ p, cls: 'a', label: String(a) }] : [], b) + cap('Read the bottom scale for the part, then look straight up for the percentage.'),
          say: `${a} out of ${b} is ${v.ends ? '' : 'about '}${v.text} percent.`,
          steps: [`Write it as a fraction: ${frac(a, b)}`, `Divide: ${a} ÷ ${b} ${eqv(a / b, 4)}`, `Multiply by 100%: ${C(v.text + '%')}`]
        };
      },
      ok: s => s.a > 0 && s.a < s.b && isExact(s.a / s.b * 100, 0),
      ask: ({ a, b }) => { const p = Math.round(a / b * 100); return { q: `What percentage is ${A(a)} out of ${B(b)}?`, a: p + '%', w: [100 - p, a, p + 10, p - 10, p + 5, p + 20].filter(x => x > 0).map(x => x + '%') }; },
      rules: [rule('What percent?', `${vf('part', 'whole')} × 100%`, `${frac(12, 40)} × 100% = 30%`), rule('Find the whole', 'whole = part ÷ percent × 100', '12 is 30% of what? 12 ÷ 30 × 100 = 40')]
    }, changeTab(true), changeTab(false)]
};

const RUNGS = ['Brackets', 'Orders (powers)', 'Divide or multiply', 'Add or subtract', 'Answer'];
const ladder = lines => `<div class="ladder">${lines.map(([r, txt], i) => `<div class="rung an" style="--i:${i * 6}"><span>${i && r < 4 ? 'then ' + RUNGS[r].toLowerCase() : RUNGS[r]}</span><b>${txt}</b></div>`).join('')}</div>`;
const mk = t => `<mark>${t}</mark>`;
const bodmas = [rule('BODMAS / PEMDAS', 'Brackets, Orders, Divide and Multiply, Add and Subtract'), rule('Equal partners', '÷ and × rank the same: go left to right &nbsp; + and − too', '10 − 4 + 3 = 9 &nbsp; 12 ÷ 3 × 2 = 8')];
const ORDER = {
  id: 'order', name: 'Order of operations', sym: '( )', group: 'Using numbers', intro: 'When a calculation has several operations, everyone does them in the same order.',
  tabs: [
    {
      id: 'times-first', name: 'Times before plus', controls: [ctl('a', 'First', 0, 12, 1, 'a'), ctl('b', 'Second', 1, 8, 1, 'b'), ctl('c', 'Third', 1, 10, 1, 'b')], init: { a: 2, b: 3, c: 4 },
      view: ({ a, b, c }) => ({
        eq: `${A(a)} + ${B(`${b} × ${c}`)} = ${C(a + b * c)}`,
        pic: `<div class="plus">${dots(a, 'da')}<b>+</b>${dotArray(b, c, { bare: 1, color: () => HEX.b })}</div>` + cap(`The ${B(`${b} × ${c}`)} is one block of ${b * c}. Only then do we join the ${A(a)}.`),
        say: `Do ${b} times ${c} first. That is ${b * c}. Then add ${a} to get ${a + b * c}.`,
        steps: [ladder([[2, `${a} + ${mk(`${b} × ${c}`)}`], [3, mk(`${a} + ${b * c}`)], [4, C(a + b * c)]]), a && c && b > 0 && (a + b) * c !== a + b * c ? `Going straight left to right gives ${(a + b) * c}, which is wrong.` : 'Multiply first, even though the + comes first on the page.']
      }),
      ok: s => s.a > 0 && s.b > 1 && s.c > 1,
      ask: ({ a, b, c }) => ({ q: `${a} + ${b} × ${c} = ${qm}`, a: a + b * c, w: [(a + b) * c, a * b + c, a + b + c] }), rules: bodmas
    },
    {
      id: 'brackets', name: 'Brackets first', controls: [ctl('a', 'First in bracket', 1, 8, 1, 'a'), ctl('b', 'Second in bracket', 1, 8, 1, 'b'), ctl('c', 'Times', 1, 8)], init: { a: 2, b: 3, c: 4 },
      view: ({ a, b, c }) => ({
        eq: `(${A(a)} + ${B(b)}) × ${c} = ${C((a + b) * c)}`,
        pic: dotArray(c, a + b, { bare: 1, color: (r, k) => (k < a ? HEX.a : HEX.b) }) + cap(`The bracket makes one row of ${a + b}. Then we take ${plural(c, 'row')}, so <b>both</b> colours are multiplied.`),
        say: `Do the bracket first. ${a} plus ${b} is ${a + b}. Then times ${c} is ${(a + b) * c}.`,
        steps: [ladder([[0, `${mk(`(${a} + ${b})`)} × ${c}`], [2, mk(`${a + b} × ${c}`)], [4, C((a + b) * c)]]), `Same as multiplying each part: ${a} × ${c} + ${b} × ${c} = ${a * c} + ${b * c} = ${C((a + b) * c)}`]
      }),
      ok: s => s.c > 1,
      ask: ({ a, b, c }) => ({ q: `(${a} + ${b}) × ${c} = ${qm}`, a: (a + b) * c, w: [a + b * c, a * c + b, a + b + c] }), rules: [rule('Brackets', `(${F.a} + ${F.b}) × ${F.c} = ${F.a} × ${F.c} + ${F.b} × ${F.c}`, '(2 + 3) × 4 = 8 + 12 = 20'), ...bodmas]
    },
    {
      id: 'long', name: 'All together', controls: [ctl('a', 'First number', 1, 20), ctl('b', 'Second number', 1, 9), ctl('c', 'Third number', 2, 9), ctl('d', 'Fourth number', 1, 8)], init: { a: 5, b: 3, c: 6, d: 4 }, norm: (s, k) => { if (s.d >= s.c) { if (k === 'd') s.c = s.d + 1; else s.d = s.c - 1; } },
      view: ({ a, b, c, d }) => {
        const e = c - d, v = a + b * e * e;
        return {
          eq: `${a} + ${b} × (${c} − ${d})² = ${C(num(v))}`,
          pic: ladder([[0, `${a} + ${b} × ${mk(`(${c} − ${d})`)}²`], [1, `${a} + ${b} × ${mk(`${e}²`)}`], [2, `${a} + ${mk(`${b} × ${e * e}`)}`], [3, mk(`${a} + ${b * e * e}`)], [4, C(num(v))]]) + cap('Work out the yellow part, copy everything else down, and move to the next line.'),
          say: `Brackets, then powers, then times, then plus. The answer is ${num(v)}.`,
          steps: [`<b>B</b>rackets: ${c} − ${d} = ${e}`, `<b>O</b>rders: ${e}² = ${e * e}`, `<b>M</b>ultiply: ${b} × ${e * e} = ${b * e * e}`, `<b>A</b>dd: ${a} + ${b * e * e} = ${C(num(v))}`]
        };
      },
      ok: s => s.b > 1 && s.c - s.d > 1,
      ask: ({ a, b, c, d }) => { const e = c - d; return { q: `${a} + ${b} × (${c} − ${d})² = ${qm}`, a: a + b * e * e, w: [(a + b) * e * e, a + (b * e) ** 2, a + b * e * 2] }; }, rules: bodmas
    }]
};

const RATIO = {
  id: 'ratio', name: 'Ratio', sym: 'a:b', group: 'Using numbers', intro: 'A ratio compares amounts: for every this many, there are that many.',
  tabs: [
    {
      id: 'share', name: 'Share in a ratio', controls: [ctl('a', 'Blue parts', 1, 9, 1, 'a'), ctl('b', 'Orange parts', 1, 9, 1, 'b'), ctl('u', 'In each part', 1, 20)], init: { a: 2, b: 3, u: 5 },
      view: ({ a, b, u }) => {
        const T = (a + b) * u, s = simp(a, b);
        return {
          eq: `${A(a)} : ${B(b)} = ${A(num(a * u))} : ${B(num(b * u))}`,
          pic: row('Blue', `<div class="parts">${range(a).map(i => `<span class="an f-a" style="--i:${i * 2}">${u}</span>`).join('')}</div>`) + row('Orange', `<div class="parts">${range(b).map(i => `<span class="an f-b" style="--i:${(a + i) * 2}">${u}</span>`).join('')}</div>`) + cap(`There are ${a + b} equal parts and each is worth ${u}, so ${num(T)} is shared into ${A(num(a * u))} and ${B(num(b * u))}.`),
          say: `Share ${num(T)} in the ratio ${a} to ${b}. One gets ${num(a * u)} and the other gets ${num(b * u)}.`,
          steps: [`Add the parts: ${a} + ${b} = ${a + b}`, `Find one part: ${num(T)} ÷ ${a + b} = ${u}`, `Multiply: ${a} × ${u} = ${A(num(a * u))} and ${b} × ${u} = ${B(num(b * u))}`, `Simplest form of the ratio: ${s.n} : ${s.d}`]
        };
      },
      ok: s => s.a !== s.b,
      ask: ({ a, b, u }) => ({ q: `Share ${num((a + b) * u)} in the ratio ${A(a)} : ${B(b)}. How much is the ${A('first')} share?`, a: a * u, w: [b * u, u, a * u + u, (a + b) * u] }),
      rules: [rule('One part', 'total ÷ (sum of the parts)', '25 in 2 : 3 → 25 ÷ 5 = 5'), rule('Each share', 'number of parts × one part', '2 × 5 = 10 and 3 × 5 = 15'), rule('Equal ratios', `${F.a} : ${F.b} = ${F.a}${F.c} : ${F.b}${F.c}`, '2 : 3 = 4 : 6')]
    },
    {
      id: 'unit', name: 'Find one first', controls: [ctl('n', 'This many things', 1, 10, 1, 'a'), ctl('u', 'Cost of each', 1, 12), ctl('m', 'How many you want', 1, 12, 1, 'b')], init: { n: 3, u: 4, m: 7 },
      view: ({ n, u, m }) => ({
        eq: `${A(n)} cost ${n * u}, so ${B(m)} cost ${C(m * u)}`,
        pic: row(`${A(n)} things`, `<div class="parts">${range(n).map(i => `<span class="an f-a" style="--i:${i}">${u}</span>`).join('')}</div>`) + row('1 thing', `<div class="parts"><span class="an f-c" style="--i:${n + 2}">${u}</span></div>`) + row(`${B(m)} things`, `<div class="parts">${range(m).map(i => `<span class="an f-b" style="--i:${n + 5 + i}">${u}</span>`).join('')}</div>`),
        say: `${n} cost ${n * u}, so one costs ${u}, and ${m} cost ${m * u}.`,
        steps: [`Divide to find one: ${n * u} ÷ ${n} = ${u}`, `Multiply for ${m}: ${u} × ${m} = ${C(m * u)}`]
      }),
      ok: s => s.n > 1 && s.m > 1 && s.n !== s.m && s.u > 1,
      ask: ({ n, u, m }) => ({ q: `${A(n)} pencils cost ${n * u}. How much do ${B(m)} pencils cost?`, a: m * u, w: [n * u + m, n * u * m, m * u + u, n * u + (m - n)] }),
      rules: [rule('Unitary method', `cost of many = ${vf('total cost', 'how many')} × how many you want`, '3 cost 12, so 7 cost 12 ÷ 3 × 7 = 28'), rule('Proportion', `if ${vf(F.a, F.b)} = ${vf(F.c, F.d)} then ${F.a} × ${F.d} = ${F.b} × ${F.c}`), rule('Speed', 'speed = distance ÷ time &nbsp; distance = speed × time', '120 km in 2 hours is 60 km per hour')]
    }]
};

const SUP = n => String(n).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const POWERS = {
  id: 'powers', name: 'Powers and roots', sym: 'x²', group: 'Using numbers', intro: 'A power multiplies a number by itself. A root undoes it.',
  tabs: [
    {
      id: 'squares', name: 'Squares and square roots', controls: [ctl('n', 'Side', 1, 15, 1, 'a')], init: { n: 5 },
      view: ({ n }) => ({
        eq: pair(`${A(n)}² = ${C(n * n)}`, `√${C(n * n)} = ${A(n)}`),
        pic: areaModel(n, n, n, n).replace(/aria-label="[^"]*"/, `aria-label="Square with side ${n}, ${n * n} small squares"`) + cap(`A square with side ${A(n)} holds ${C(n * n)} small squares. That is why it is called “squared”.`),
        say: `${n} squared is ${n * n}. The square root of ${n * n} is ${n}.`,
        steps: [`${n}² = ${n} × ${n} = ${C(n * n)}`, `The square root asks: which number times itself makes ${n * n}? It is ${A(n)}.`]
      }),
      ok: s => s.n > 1,
      ask: ({ n }) => (Math.random() < 0.5 ? { q: `${A(n)}² = ${qm}`, a: n * n, w: [n * 2, n * n + n, (n - 1) ** 2] } : { q: `√${C(n * n)} = ${qm}`, a: n, w: [n + 1, n - 1, n * 2] }),
      rules: [rule('Square', `${F.a}² = ${F.a} × ${F.a}`, '5² = 25'), rule('Square root', `√(${F.a}²) = ${F.a}`, `√25 = 5 &nbsp; (${F.a} is not negative)`)]
    },
    {
      id: 'cubes', name: 'Cubes', controls: [ctl('n', 'Side', 1, 8, 1, 'a')], init: { n: 3 },
      view: ({ n }) => ({ eq: `${A(n)}³ = ${C(n ** 3)}`, pic: iso(n, n, n) + cap(n === 1 ? 'Just one little cube.' : `There are ${n} layers. Each layer has ${n} × ${n} = ${n * n} little cubes, so there are ${n} × ${n * n} = ${C(n ** 3)} altogether.`), say: `${n} cubed is ${n ** 3}.`, steps: [`${n}³ = ${n} × ${n} × ${n}`, `${n} × ${n} = ${n * n}`, `${n * n} × ${n} = ${C(n ** 3)}`, `The cube root goes back: ∛${n ** 3} = ${A(n)}`] }),
      ok: s => s.n > 1,
      ask: ({ n }) => ({ q: `${A(n)}³ = ${qm}`, a: n ** 3, w: [n * 3, n * n, n ** 3 + n] }),
      rules: [rule('Cube', `${F.a}³ = ${F.a} × ${F.a} × ${F.a}`, '3³ = 27'), rule('Cube root', `∛(${F.a}³) = ${F.a}`, '∛27 = 3')]
    },
    {
      id: 'any', name: 'Any power', controls: [ctl('a', 'Base', 1, 10, 1, 'a'), ctl('n', 'Power', 0, 6, 1, 'b')], init: { a: 2, n: 5 },
      view: ({ a, n }) => ({
        eq: `${A(a)}<sup>${B(n)}</sup> = ${C(num(a ** n))}`,
        pic: `<div class="pow">${range(n + 1).map(i => `<div class="an" style="--i:${i * 4}"><span>${a}${SUP(i)}</span><i style="width:${a === 1 ? 2 : Math.max(1, 100 * a ** i / a ** Math.max(n, 1))}%"></i><b>${num(a ** i)}</b></div>`).join('')}</div>` + cap(`Every step multiplies by ${a} again.${a > 1 ? ' See how fast it grows.' : ' With 1, nothing ever changes.'}`),
        say: `${a} to the power ${n} is ${num(a ** n)}.`,
        steps: [n ? `Multiply ${plural(n, `copy`, 'copies')} of ${a}: ${range(n).map(() => A(a)).join(' × ')} = ${C(num(a ** n))}` : `Any number except 0, to the power 0, is ${C(1)}.`, 'The big number is the <b>base</b>. The small raised one is the <b>power</b> (or index).']
      }),
      ok: s => s.a > 1 && s.n > 1 && s.a ** s.n <= 10000,
      ask: ({ a, n }) => ({ q: `${A(a)}<sup>${B(n)}</sup> = ${qm}`, a: a ** n, w: [a * n, a ** (n - 1), a ** (n + 1), a ** n + a] }),
      rules: [rule('Multiply: add powers', '<var>a</var><sup>m</sup> × <var>a</var><sup>n</sup> = <var>a</var><sup>m + n</sup>', '2³ × 2² = 2⁵ = 32'), rule('Divide: subtract powers', '<var>a</var><sup>m</sup> ÷ <var>a</var><sup>n</sup> = <var>a</var><sup>m − n</sup>', '2⁵ ÷ 2² = 2³ = 8'), rule('Power of a power', '(<var>a</var><sup>m</sup>)<sup>n</sup> = <var>a</var><sup>m × n</sup>', '(2²)³ = 2⁶ = 64'), rule('Zero and one', `${F.a}⁰ = 1 &nbsp; ${F.a}¹ = ${F.a}`, `(${F.a} is not 0)`)]
    }]
};

const AVERAGE = {
  id: 'average', name: 'Averages', sym: 'x̄', group: 'Using numbers', intro: 'An average is one number that stands for a whole group.',
  tabs: [{
    id: 'average', name: 'Mean, median, mode, range', controls: range(5).map(i => ctl('v' + i, `Tower ${i + 1}`, 0, 10, 1, 'a')), init: { v0: 3, v1: 7, v2: 4, v3: 7, v4: 9 },
    view: s => {
      const v = range(5).map(i => s['v' + i]), T = v.reduce((x, y) => x + y, 0), m = T / 5, o = [...v].sort((x, y) => x - y), cnt = x => v.filter(y => y === x).length, top = Math.max(...v.map(cnt));
      const mode = top === 1 ? [] : [...new Set(o.filter(x => cnt(x) === top))], u = 22, H = 10 * u, W = 400;
      let g = '';
      v.forEach((x, i) => { range(x).forEach(j => { g += `<rect ${an(j)} x="${20 + i * 75}" y="${H - (j + 1) * u + 10}" width="56" height="${u - 2}" rx="3" fill="${j + 1 <= m ? HEX.a : HEX.b}"/>`; }); g += `<text x="${48 + i * 75}" y="${H + 30}" text-anchor="middle" font-size="17" font-weight="700">${x}</text>`; });
      g += `<path d="M8 ${H - m * u + 10}H${W - 8}" stroke="${HEX.c}" stroke-width="4" stroke-dasharray="9 6"/>`;
      return {
        eq: `Mean = ${C(num(m))}`,
        pic: svg(W, H + 40, g, `Five towers of heights ${v.join(', ')} with a line at the mean, ${num(m)}`) + cap('The green line is the mean. Move the blocks above it into the gaps below, and every tower becomes the same height.'),
        say: `The mean is ${num(m)}. The median is ${o[2]}. ${mode.length ? `The mode is ${mode.join(' and ')}.` : 'There is no mode.'} The range is ${o[4] - o[0]}.`,
        steps: [`<b>Mean</b>: add them and divide by how many. ${v.join(' + ')} = ${T}, and ${T} ÷ 5 = ${C(num(m))}`, `<b>Median</b>: put them in order and take the middle. ${o.map((x, i) => (i === 2 ? C(x) : x)).join(', ')}`, `<b>Mode</b>: the most common. ${mode.length ? mode.map(x => C(x)).join(' and ') : 'Every number appears once, so there is no mode.'}`, `<b>Range</b>: biggest take away smallest. ${o[4]} − ${o[0]} = ${C(o[4] - o[0])}`]
      };
    },
    ok: s => new Set(range(5).map(i => s['v' + i])).size > 2,
    ask: s => {
      const v = range(5).map(i => s['v' + i]), T = v.reduce((x, y) => x + y, 0), o = [...v].sort((x, y) => x - y), k = pick(['mean', 'median', 'range']), all = { mean: T / 5, median: o[2], range: o[4] - o[0] };
      return { q: `Find the <b>${k}</b> of ${v.join(', ')}`, a: r6(all[k]), w: [...Object.values(all), v[2], T] };
    },
    rules: [rule('Mean', vf('sum of all the values', 'how many values'), '(3 + 7 + 4 + 7 + 9) ÷ 5 = 6'), rule('Median', 'middle value when in order', 'With an even count, take the mean of the middle two'), rule('Mode', 'value that appears most often'), rule('Range', 'biggest − smallest')]
  }]
};

const r1 = x => Math.round(x * 10) / 10;
function sectors(r) {
  const N = 16, R = 90, h = R * Math.sin(Math.PI / N), cy = R * Math.cos(Math.PI / N);
  let g = '';
  range(N).forEach(i => {
    const x = 34 + h * (i + 1), up = i % 2 === 0;
    g += up ? `<path ${an(i * 2)} d="M${x} ${R + 12}L${x - h} ${R + 12 - cy}A${R} ${R} 0 0 1 ${x + h} ${R + 12 - cy}Z" fill="${HEX.c}" stroke="#fff"/>` : `<path ${an(i * 2)} d="M${x} 12L${x - h} ${12 + cy}A${R} ${R} 0 0 0 ${x + h} ${12 + cy}Z" fill="#5cc79b" stroke="#fff"/>`;
  });
  const W = h * (N + 1);
  g += `<text x="28" y="62" text-anchor="end" font-size="16" font-weight="700" fill="${HEX.a}">r</text><text x="${34 + W / 2}" y="${R + 36}" text-anchor="middle" font-size="16" font-weight="700" fill="${HEX.b}">about π × r</text>`;
  return svg(W + 50, R + 44, g, 'Circle slices rearranged into a shape like a rectangle');
}
const unitGrid = (w, h, s) => `<path d="${range(w + 1).map(i => `M${i * s} 0V${h * s}`).join('')}${range(h + 1).map(i => `M0 ${i * s}H${w * s}`).join('')}" stroke="${HEX.line}" fill="none"/>`;
const SHAPES = {
  id: 'shapes', name: 'Shapes', sym: '△', group: 'Using numbers', intro: 'Perimeter is the distance around. Area is the space inside. Volume is the space a solid fills.',
  tabs: [
    {
      id: 'rectangle', name: 'Rectangle', controls: [ctl('l', 'Length', 1, 12, 1, 'a'), ctl('w', 'Width', 1, 8, 1, 'b')], init: { l: 7, w: 4 },
      view: ({ l, w }) => {
        const s = fit(32, l), g = `<g transform="translate(34 30)">${range(w).map(j => range(l).map(i => `<rect ${an(j * 3 + i)} x="${i * s}" y="${j * s}" width="${s}" height="${s}" fill="#bfe8d6" stroke="#fff"/>`).join('')).join('')}<path d="M0 0H${l * s}M0 ${w * s}H${l * s}" stroke="${HEX.a}" stroke-width="6"/><path d="M0 0V${w * s}M${l * s} 0V${w * s}" stroke="${HEX.b}" stroke-width="6"/><text x="${l * s / 2}" y="-11" text-anchor="middle" font-weight="700" font-size="17" fill="${HEX.a}">${l}</text><text x="-12" y="${w * s / 2 + 6}" text-anchor="end" font-weight="700" font-size="17" fill="${HEX.b}">${w}</text></g>`;
        return { eq: pair(`Area = ${C(l * w)}`, `Perimeter = ${2 * (l + w)}`), pic: svg(l * s + 44, w * s + 40, g, `Rectangle ${l} by ${w}`) + cap('Count the squares inside for the area. Walk along the coloured edges for the perimeter.'), say: `The area is ${l * w} square units. The perimeter is ${2 * (l + w)} units.`, steps: [`Area = ${A(l)} × ${B(w)} = ${C(l * w)} square units`, `Perimeter = 2 × (${A(l)} + ${B(w)}) = 2 × ${l + w} = ${2 * (l + w)} units`, ...(l === w ? ['All sides are equal, so this rectangle is a square.'] : [])] };
      },
      ok: s => s.l > 1 && s.w > 1,
      ask: ({ l, w }) => { const ar = Math.random() < 0.5; return { q: `A rectangle is ${A(l)} long and ${B(w)} wide. What is its ${ar ? 'area' : 'perimeter'}?`, a: ar ? l * w : 2 * (l + w), w: [l * w, 2 * (l + w), l + w, l * w + l] }; },
      rules: [rule('Rectangle area', 'length × width'), rule('Rectangle perimeter', '2 × (length + width)'), rule('Square', 'area = side² &nbsp; perimeter = 4 × side')]
    },
    {
      id: 'triangle', name: 'Triangle', controls: [ctl('b', 'Base', 1, 12, 1, 'a'), ctl('h', 'Height', 1, 8, 1, 'b'), ctl('t', 'Slide the top point', 0, 12)], init: { b: 8, h: 5, t: 3 }, norm: s => { s.t = Math.min(s.t, s.b); },
      view: ({ b, h, t }) => {
        const s = fit(32, b), W = b * s, H = h * s, T = t * s, g = `<g transform="translate(34 8)"><rect width="${W}" height="${H}" fill="#eef4fb"/>${unitGrid(b, h, s)}<path ${an(0)} d="M0 ${H}L${T} 0L${W} ${H}Z" fill="${HEX.c}" opacity=".85"/><path d="M0 ${H}H${W}" stroke="${HEX.a}" stroke-width="6"/><path d="M${T} 0V${H}" stroke="${HEX.b}" stroke-width="5" stroke-dasharray="8 5"/><text x="${W / 2}" y="${H + 24}" text-anchor="middle" font-weight="700" font-size="17" fill="${HEX.a}">${b}</text><text x="-10" y="${H / 2 + 6}" text-anchor="end" font-weight="700" font-size="17" fill="${HEX.b}">${h}</text></g>`;
        return { eq: `Area = ${C(num(b * h / 2))}`, pic: svg(W + 44, H + 42, g, `Triangle with base ${b} and height ${h}`) + cap('The dashed line cuts the box in two. The triangle fills exactly half of each side, so it is always half of the box. Slide the top point and check.'), say: `The triangle is half of a ${b} by ${h} rectangle, so its area is ${num(b * h / 2)} square units.`, steps: [`Area of the box: ${A(b)} × ${B(h)} = ${b * h}`, `Take half: ${b * h} ÷ 2 = ${C(num(b * h / 2))} square units`] };
      },
      ok: s => s.b > 1 && s.h > 1,
      ask: ({ b, h }) => ({ q: `A triangle has base ${A(b)} and height ${B(h)}. What is its area?`, a: b * h / 2, w: [b * h, b + h, b * h / 2 + b, 2 * (b + h)] }),
      rules: [rule('Triangle area', `${frac(1, 2)} × base × height`, `${frac(1, 2)} × 8 × 5 = 20`), rule('Triangle perimeter', 'add all three sides'), rule('Angles in a triangle', 'always add to 180°'), rule('Parallelogram area', 'base × height'), rule('Trapezium area', `${frac(1, 2)} × (${F.a} + ${F.b}) × height`, `${F.a} and ${F.b} are the parallel sides`)]
    },
    {
      id: 'circle', name: 'Circle', controls: [ctl('r', 'Radius', 1, 10, 1, 'a')], init: { r: 4 },
      view: ({ r }) => {
        const s = 100 / r, g = `${unitGrid(2 * r, 2 * r, s)}<circle ${an(0)} cx="100" cy="100" r="100" fill="${HEX.c}" opacity=".8"/><circle cx="100" cy="100" r="100" fill="none" stroke="${HEX.b}" stroke-width="4"/><path d="M100 100H200" stroke="${HEX.a}" stroke-width="5"/><circle cx="100" cy="100" r="4" fill="${HEX.ink}"/><text x="150" y="92" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">r = ${r}</text>`;
        return { eq: pair(`Area ≈ ${C(num(r1(Math.PI * r * r)))}`, `Around ≈ ${B(num(r1(2 * Math.PI * r)))}`), pic: `<div class="boards"><svg viewBox="-4 -4 208 208" style="width:208px" role="img" aria-label="Circle with radius ${r}">${g}</svg>${sectors(r)}</div>` + cap('Cut the circle into thin slices and fit them together. They make almost a rectangle: π × r long and r tall. So the area is π × r × r.'), say: `A circle with radius ${r} has an area of about ${num(r1(Math.PI * r * r))} square units. The distance around is about ${num(r1(2 * Math.PI * r))} units.`, steps: [`Diameter = 2 × ${r} = ${2 * r}`, `Circumference = 2 × π × ${r} ≈ ${B(num(r1(2 * Math.PI * r)))}`, `Area = π × ${r}² = π × ${r * r} ≈ ${C(num(r1(Math.PI * r * r)))}`, 'π (say “pie”) is about 3.14159. It never ends and never repeats.'] };
      },
      ok: s => s.r > 1,
      ask: ({ r }) => { const ar = Math.random() < 0.5, x = r1(Math.PI * r * r), y = r1(2 * Math.PI * r); return { q: `A circle has radius ${A(r)}. Roughly what is its ${ar ? 'area' : 'circumference'}?`, a: ar ? x : y, w: [x, y, r1(Math.PI * r), r1(4 * Math.PI * r * r), r * r] }; },
      rules: [rule('Diameter', `<var>d</var> = 2 × <var>r</var>`), rule('Circumference', `2 × π × <var>r</var> = π × <var>d</var>`), rule('Circle area', `π × <var>r</var>²`, `π ≈ 3.14 or ${frac(22, 7)}`)]
    },
    {
      id: 'box', name: 'Box', controls: [ctl('l', 'Length', 1, 8, 1, 'a'), ctl('w', 'Width', 1, 8, 1, 'b'), ctl('h', 'Height', 1, 8)], init: { l: 4, w: 3, h: 2 },
      view: ({ l, w, h }) => { const V = l * w * h, S = 2 * (l * w + w * h + l * h); return { eq: `Volume = ${C(V)}`, pic: iso(l, w, h) + cap(`One layer has ${l} × ${w} = ${l * w} cubes, and there ${h === 1 ? 'is 1 layer' : `are ${h} layers`}.`), say: `The volume is ${V} cubic units.`, steps: [`Volume = ${A(l)} × ${B(w)} × ${h} = ${C(V)} cubic units`, `Surface area = 2 × (${l * w} + ${w * h} + ${l * h}) = ${S} square units`] }; },
      ok: s => s.l > 1 && s.w > 1 && s.h > 1,
      ask: ({ l, w, h }) => ({ q: `A box is ${A(l)} long, ${B(w)} wide and ${h} high. What is its volume?`, a: l * w * h, w: [l + w + h, l * w, l * w * h + l * w, 2 * (l * w + w * h + l * h)] }),
      rules: [rule('Box volume', 'length × width × height'), rule('Box surface area', '2 × (<var>l</var><var>w</var> + <var>w</var><var>h</var> + <var>l</var><var>h</var>)'), rule('Cube', 'volume = side³ &nbsp; surface area = 6 × side²')]
    }]
};

const TOPICS = [ADD, SUB, MUL, DIV, PLACE, INTEGERS, DECIMALS, FRACTIONS, CONVERT, FACTORS, PERCENT, ORDER, RATIO, POWERS, AVERAGE, SHAPES];

/* ---------- quiz ---------- */
const LEVELS = { easy: 0.35, medium: 0.65, hard: 1 };                // how much of each slider's range to use
const BELOW_ZERO = { easy: 0.5, medium: 0.8, hard: 1 };             // the same, for sliders that go below zero
function randomState(tab, level) {
  const tops = tab[level] || {};
  for (let tries = 0; tries < 500; tries++) {
    const s = { ...tab.init }, full = tries > 250;                  // late tries use the full range so a strict `ok` can always be met
    tab.controls.forEach(c => {
      if (c.opts) { s[c.key] = pick(c.opts)[0]; return; }
      let lo = c.min, hi = c.max;
      if (!full && c.min < 0) { lo *= BELOW_ZERO[level]; hi *= BELOW_ZERO[level]; }
      else if (!full) hi = tops[c.key] ?? Math.max(c.min + (c.max - c.min) * LEVELS[level], Math.min(c.max, c.min + 4 * c.step));
      s[c.key] = r6(rand(Math.ceil(lo / c.step - 1e-9), Math.floor(hi / c.step + 1e-9)) * c.step);
    });
    if (tab.norm) tab.norm(s, null, null);
    if (tab.tune) { tab.tune(s, level); if (tab.norm) tab.norm(s, null, null); }
    if (!tab.ok || tab.ok(s)) return s;
  }
  return { ...tab.init };
}
function makeQuestion(tab, level) {
  const s = randomState(tab, level), k = tab.ask(s), numeric = typeof k.a === 'number';
  if (k.fixed) return { s, q: k.q, a: k.a, opts: k.w, fixed: true };
  let wrong = k.w;
  if (numeric) {
    const st = k.step || 1, extra = [1, -1, 2, -2, 3, 4, 5].map(i => r6(k.a + i * st));
    wrong = [...wrong.map(r6), ...extra].filter(x => Number.isFinite(x) && (tab.neg || x >= 0)).map(num);
  }
  const a = numeric ? num(k.a) : k.a, opts = [a];
  wrong.forEach(x => { if (opts.length < 4 && !opts.includes(x)) opts.push(x); });
  return { s, q: k.q, a, opts: shuffle(opts) };
}
