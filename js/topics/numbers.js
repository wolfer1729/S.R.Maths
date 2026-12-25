/* Kinds of numbers: place value, negative numbers, decimals, fractions, percentages as amounts, factors. */
'use strict';
const KINDS = T('Kinds of numbers');

/* ---------- place value ---------- */
const PLACES = [[T('Thousands'), 1000], [T('Hundreds'), 100], [T('Tens'), 10], [T('Ones'), 1], [T('Tenths'), 0.1], [T('Hundredths'), 0.01]];
const PK = ['p3', 'p2', 'p1', 'p0', 'd1', 'd2'];
const placeVal = s => r6(PK.reduce((t, k, i) => t + s[k] * PLACES[i][1], 0));
/* the places in use: at least tens and ones */
const usedPlaces = s => { const from = Math.min(2, PK.findIndex(k => s[k] > 0) + 7 * (PK.every(k => !s[k]))), to = s.d2 ? 5 : s.d1 ? 4 : 3; return range(6).filter(i => i >= from && i <= to); };
const placeTable = (s, totals = true) => { const used = usedPlaces(s); return `<div class="pv" style="--n:${used.length}">${used.map(i => `<div class="pvc p${i} ${i === 3 && used.length > 1 && used[used.length - 1] > 3 ? 'pt' : ''}"><small>${PLACES[i][0]}</small><b>${s[PK[i]]}</b><div class="disc">${range(s[PK[i]]).map(j => `<span class="an" style="--i:${i * 4 + j}">${num(PLACES[i][1])}</span>`).join('')}</div>${totals ? `<i>${num(s[PK[i]] * PLACES[i][1])}</i>` : ''}</div>`).join('')}</div>`; };
const SHIFT = [4, 3, 2, 1, 0, -1, -2, -3];
const placeLabel = p => (p >= 0 ? num(10 ** p) : num(10 ** p));
function shiftTable(a, v, cols) {
  const line = (x, cls) => { const [w, f = ''] = x.toFixed(3).split('.'), dec = f.replace(/0+$/, ''); return `<tr>${cols.map(p => { const ch = p >= 0 ? w[w.length - 1 - p] : dec[-p - 1]; return `<td class="${cls} ${p === 0 ? 'pt' : ''}">${ch ?? ''}</td>`; }).join('')}</tr>`; };
  return `<table class="shift"><tr>${cols.map(q => `<th class="${q === 0 ? 'pt' : ''}">${placeLabel(q)}</th>`).join('')}</tr>${line(a, 'a')}${v === undefined ? '' : line(v, 'c')}</table>`;
}
/* the same number as coins worth 100, 10, 1, 0.1 … */
const coins = (v, cls) => { const [w, f = ''] = String(v).split('.'); let i = 0; return `<div class="coins">${[...w].map((d, j) => [+d, 10 ** (w.length - 1 - j)]).concat([...f].map((d, j) => [+d, 10 ** -(j + 1)])).map(([d, p]) => range(d).map(() => `<span class="an f-${cls}" style="--i:${i++ * 2}">${num(p)}</span>`).join('')).join('')}</div>`; };
const PLACE = {
  id: 'place-value', name: T('Place value'), sym: '×10', group: KINDS, intro: T('The same digit is worth more or less depending on where it sits.'),
  tabs: [
    {
      id: 'digits', name: T('What each digit is worth'), controls: PK.map((k, i) => ctl(k, PLACES[i][0], 0, 9)), init: { p3: 0, p2: 0, p1: 2, p0: 3, d1: 0, d2: 0 }, sizes: [T('Tens and ones'), T('To thousands'), T('With decimals')],
      easy: { p1: 9, p0: 9 }, medium: { p3: 9, p2: 9, p1: 9, p0: 9 }, hard: Object.fromEntries(PK.map(k => [k, 9])), only: { easy: { p1: PLACES[2][0], p0: PLACES[3][0] }, medium: { p3: PLACES[0][0], p2: PLACES[1][0], p1: PLACES[2][0], p0: PLACES[3][0] } },
      norm: (s, k, old, lv) => { if (lv === 'easy') s.p3 = s.p2 = 0; if (lv !== 'hard') s.d1 = s.d2 = 0; },
      view: s => {
        const v = placeVal(s), on = PK.map((k, i) => [s[k], PLACES[i][1], i]).filter(x => x[0]), dec = s.d1 * 10 + s.d2, whole = Math.floor(v), used = usedPlaces(s);
        const spoken = words(whole) + (dec ? ' ' + T('point') + ' ' + (s.d2 ? [s.d1, s.d2] : [s.d1]).map(x => words(x)).join(' ') : '');
        return {
          eq: `${C(num(v))} <span class="word">${spoken}</span>`, say: spoken + '.',
          steps: [T`Expanded form: ${on.map(([d, p]) => num(d * p)).join(' + ') || 0} = ${C(num(v))}`, T`As digit × place: ${on.map(([d, p]) => `${d} × ${num(p)}`).join(' + ') || 0}`, ...(used.some(i => i < 4 && !s[PK[i]]) ? [T('A 0 holds a place open so the other digits stay where they belong.')] : [])],
          ways: ways(
            way('counters', () => placeTable(s) + cap(T('Each place is worth 10 times the place on its right.'))),
            !dec && whole < 1000 && way('blocks', () => blocks(hto(whole), 'c', { u: whole < 100 ? 11 : 7 }) + cap(T('A big square is 100, a long block is 10, and a small block is 1.'))),
            way('abacus', () => abacus(used.map(i => ({ name: PLACES[i][0], beads: fill(s[PK[i]], 'c') })), dec ? used.indexOf(3) : -1) + cap(T('One rod for each place. The beads show the digit.'))),
            on.length > 0 && way('cards', () => sum(on.map(([d, p, i], j) => `<span class="an nc p${i}" style="--i:${j * 5}">${num(d * p)}</span>`).join(plus)) + cap(T`Pull the number apart, one card for each digit. Push the cards together and you get ${C(num(v))}.`)))
        };
      },
      ok: (s, lv) => (lv === 'easy' ? s.p1 > 0 && s.p0 > 0 : lv === 'medium' ? s.p3 + s.p2 > 0 && s.p1 > 0 : s.p2 > 0 && s.d1 + s.d2 > 0),
      ask: s => {
        const used = usedPlaces(s), i = pick(used.filter(j => s[PK[j]])), d = s[PK[i]];
        const show = used.map(j => (j === 4 ? '.' : '') + (j === i ? `<u>${s[PK[j]]}</u>` : s[PK[j]]) + (j === 0 ? ',' : '')).join('');
        return { q: T`What is the underlined digit worth in ${show}?`, a: r6(d * PLACES[i][1]), w: shuffle(PLACES.slice(0, used.includes(4) ? 6 : 4).map(p => r6(d * p[1]))), hint: placeTable(s, false) };
      },
      rules: [rule(T('Value of a digit'), T('digit × place = value'), T('3 in the hundreds place = 3 × 100 = 300')), rule(T('Moving one place'), T('left = 10 times bigger &nbsp; right = 10 times smaller'))]
    },
    {
      id: 'shift', name: T('× and ÷ by 10, 100, 1,000'), controls: [ctl('a', T('Number'), 0.1, 99.9, 0.1, 'a'), choice('k', T('Do this'), [[1, '× 10'], [2, '× 100'], [3, `× ${num(1000)}`], [-1, '÷ 10'], [-2, '÷ 100']], 'b')], init: { a: 3, k: 1 },
      easy: { a: [1, 9, 1], k: [1, 2] }, medium: { a: [1, 99, 1], k: [1, 2, 3, -1] }, hard: {  },
      view: ({ a, k }) => {
        const v = r6(a * 10 ** k), t = num(10 ** Math.abs(k)), op = k > 0 ? '×' : '÷', n = Math.abs(k), up = k > 0;
        const places = x => { const [w, f = ''] = String(x).split('.'); return [w.length - 1, -f.length]; }, [ta, ba] = places(a), [tv, bv] = places(v);
        const cols = SHIFT.filter(q => q <= Math.max(ta, tv, narrow ? 0 : 3) && q >= Math.min(ba, bv, -1));
        return {
          eq: eq(num(a), op, t, num(v)), say: up ? T`${num(a)} times ${t} is ${num(v)}. The digits slide ${plural(n, 'place')} left.` : T`${num(a)} divided by ${t} is ${num(v)}. The digits slide ${plural(n, 'place')} right.`,
          steps: [T`${t} has ${plural(n, 'zero')}, so slide ${plural(n, 'place')}.`, up ? T('Multiplying makes the number bigger: slide left.') : T('Dividing makes the number smaller: slide right.'), T('Fill empty places up to the point with zeros.'), T`Answer: ${C(num(v))}`],
          ways: ways(
            way('table', () => shiftTable(a, v, cols) + cap(up ? T`The thick line is the decimal point. It stays still. Every digit slides ${plural(n, 'place')} to the left.` : T`The thick line is the decimal point. It stays still. Every digit slides ${plural(n, 'place')} to the right.`)),
            way('counters', () => row(A(num(a)), coins(a, 'a')) + row(C(num(v)), coins(v, 'c')) + cap(up ? T`The number of counters stays the same. Each one is now worth ${t} times more.` : T`The number of counters stays the same. Each one is now worth ${t} times less.`)))
        };
      },
      ok: s => String(s.a).replace('.', '').replace(/0/g, '').length > 0,
      ask: ({ a, k }) => { const v = r6(a * 10 ** k); return { q: askOp(num(a), k > 0 ? '×' : '÷', num(10 ** Math.abs(k))), a: v, w: [r6(v * 10), r6(v / 10), r6(v * 100), r6(a * 10 ** -k)], hint: shiftTable(a, undefined, SHIFT.filter(q => q < (narrow ? 4 : 5) && q > (narrow ? -3 : -4))) }; },
      rules: [rule(T('Times 10, 100, 1,000'), T('slide the digits left, one place for each zero'), '4.7 × 100 = 470'), rule(T('Divide by 10, 100, 1,000'), T('slide the digits right, one place for each zero'), '4.7 ÷ 10 = 0.47')]
    },
    {
      id: 'rounding', name: T('Rounding'), controls: [ctl('a', T('Number'), 0, 1000, 1, 'a'), choice('k', T('Round to the nearest'), [[10, '10'], [100, '100']], 'b')], init: { a: 7, k: 10 }, easy: { a: 99, k: [10] }, medium: { a: 499 }, only: { easy: { a: T('Number') } },
      norm: (s, k, old, lv) => { if (lv === 'easy') s.k = 10; },
      view: ({ a, k }) => {
        const lo = Math.floor(a / k) * k, hi = lo + k, v = Math.floor(a / k + 0.5) * k, d = Math.floor(a / (k / 10)) % 10, exact = a % k === 0;
        return {
          eq: `${A(num(a))} ${exact ? '=' : '≈'} ${C(num(v))}`, say: T`${num(a)} rounded to the nearest ${k} is ${num(v)}.`,
          steps: [k === 10 ? T`Look at the ones digit. It is <b>${d}</b>.` : T`Look at the tens digit. It is <b>${d}</b>.`, d >= 5 ? T('5 or more: round up.') : T('4 or less: round down.'), T`Answer: ${C(num(v))}`],
          ways: ways(
            way('line', () => numberLine(lo, hi, exact ? [] : [{ from: a, to: v, cls: 'b', label: v > a ? T('up') : T('down') }], v, { unit: k / 10, step: k / 10, points: exact ? [] : [{ v: a, cls: 'a', below: true }] }) + cap(exact ? T`${num(a)} is already a multiple of ${k}.` : T`${num(a)} is between ${num(lo)} and ${num(hi)}. Halfway is ${num(lo + k / 2)}. Halfway or more goes up.`)),
            way('hill', () => hill(a, lo, hi, v) + cap(exact ? T`${num(a)} is already a multiple of ${k}.` : T`The top of the hill is halfway. From there the ball rolls down to ${C(num(v))}. A number exactly at the top rolls up to the next one.`)))
        };
      },
      ok: s => s.a % s.k !== 0 && (s.k === 10 || s.a > 100),
      ask: ({ a, k }) => { const v = Math.floor(a / k + 0.5) * k, lo = Math.floor(a / k) * k; return { q: T`Round ${A(num(a))} to the nearest ${k}`, a: v, step: k, w: [v > a ? v - k : v + k, v + 2 * k], hint: numberLine(lo, lo + k, [], undefined, { unit: k / 10, step: k / 10, points: [{ v: a, cls: 'a', below: true }] }) }; },
      rules: [rule(T('Which way?'), T('next digit 0 to 4: round down &nbsp; 5 to 9: round up'), T('347 to the nearest 10 is 350')), rule(T('Works for decimals too'), T('look one digit past the place you want'), T('3.276 to 2 decimal places is 3.28'))]
    }]
};

/* ---------- negative numbers ---------- */
const INTEGERS = {
  id: 'integers', name: T('Negative numbers'), sym: '−3', group: KINDS, intro: T('Numbers below zero have a minus sign. Whole numbers, their negatives and zero are all called integers.'),
  tabs: [
    {
      id: 'zero', name: T('Above and below zero'), controls: [ctl('n', T('Number'), -10, 10, 1, 'a')], init: { n: -3 }, neg: true,
      view: ({ n }) => {
        const z = Math.abs(n), o = r6(-n), hop = (to, cls) => ({ from: 0, to, cls, label: z >= (narrow ? 6 : 4) ? plural(z, 'step') : num(z) });
        return {
          eq: n ? T`${A(num(n))} and ${B(num(o))} are opposites` : T`${A(0)} is its own opposite`,
          say: n > 0 ? T`${num(n)} is ${plural(z, 'step')} right of zero. Its opposite is ${num(o)}.` : n < 0 ? T`${num(n)} is ${plural(z, 'step')} left of zero. Its opposite is ${num(o)}.` : T('Zero is neither positive nor negative.'),
          steps: [T('Numbers right of zero are positive. Numbers left of zero are negative.'), n ? T`Flip the sign to get the opposite: ${A(num(n))} becomes ${B(num(o))}` : T('Zero has no sign to flip.'), T`The distance from zero is called the <b>absolute value</b>: |${A(num(n))}| = ${C(z)}`],
          ways: ways(
            way('line', () => numberLine(-10, 10, n ? [hop(n, 'a'), hop(o, 'b')] : [], undefined, { points: n ? [{ v: n, cls: 'a', below: true }, { v: o, cls: 'b', below: true }] : [{ v: 0, cls: 'a', below: true }] }) + cap(n ? T`Both numbers are ${plural(z, 'step')} from zero, on opposite sides.` : T('Zero sits in the middle. It is neither positive nor negative.'))),
            way('heat', () => thermometer(n, 'a') + cap(n > 0 ? T`${A(num(n) + '°C')} is ${plural(z, 'degree')} above freezing.` : n < 0 ? T`${A(num(n) + '°C')} is ${plural(z, 'degree')} below freezing.` : T('Water freezes at 0°C.'))),
            way('lift', () => lift(0, n) + cap(n > 0 ? T`Floor ${num(n)} is above the ground.` : n < 0 ? T`Floor ${num(n)} is below the ground.` : T('Floor 0 is the ground.'))))
        };
      },
      ok: s => s.n !== 0, tune: s => { if (Math.random() < 0.5) s.n = -Math.abs(s.n); },
      ask: ({ n }) => ({ ...(Math.random() < 0.5 ? { q: T`What is the opposite of ${A(num(n))}?`, a: r6(-n), w: [n, 0, r6(-n + 1)] } : { q: `|${A(num(n))}| = ${qm}`, a: Math.abs(n), w: [-Math.abs(n), 0, Math.abs(n) + 1] }), hint: numberLine(-10, 10, [{ from: 0, to: n, cls: 'a' }], undefined, { points: [{ v: n, cls: 'a', below: true }] }) }),
      rules: [rule(T('Integers'), '… −3, −2, −1, 0, 1, 2, 3 …', T('Whole numbers, their negatives, and zero')), rule(T('Opposites'), `−(−${F.a}) = ${F.a}`, '−(−4) = 4'), rule(T('Absolute value'), T`|${F.a}| = distance from 0`, T('|−4| = 4 and |4| = 4'))]
    },
    {
      id: 'compare', name: T('Which is bigger?'), controls: two(10, 1, undefined, undefined, -10), init: { a: 2, b: -3 }, neg: true,
      view: ({ a, b }) => {
        const k = compare(a, b), hi = a > b ? A(num(a)) : B(num(b)), lo = a > b ? B(num(b)) : A(num(a));
        return {
          eq: `${A(num(a))} ${k.sign} ${B(num(b))}`, say: k.say(num(a), num(b)),
          steps: [T('Find both numbers on the line.'), a === b ? T('They are in the same place, so they are equal.') : T`${hi} is further right than ${lo}, so ${hi} is bigger.`, ...(a < 0 && b < 0 && a !== b ? [T`Careful: both are negative, so the one closer to zero is bigger. ${hi}°C is warmer than ${lo}°C.`] : [])],
          ways: ways(
            way('line', () => numberLine(-10, 10, [], undefined, { points: [{ v: a, cls: 'a' }, { v: b, cls: 'b' }] }) + cap(T('Numbers get bigger as you move right, so the number further right is always the bigger one.'))),
            way('heat', () => `<div class="boards">${thermometer(a, 'a')}${thermometer(b, 'b')}</div>` + cap(a === b ? T('Both show the same temperature.') : T`${hi}°C is warmer, so it is the bigger number.`)))
        };
      },
      ok: s => s.a < 0 || s.b < 0,
      ask: ({ a, b }) => ({ q: askSign(num(a), num(b)), a: compare(a, b).opt, w: SIGNS, fixed: true, hint: numberLine(-10, 10, [], undefined, { points: [{ v: a, cls: 'a' }, { v: b, cls: 'b' }] }) }),
      rules: [rule(T('Around zero'), T('negative &lt; 0 &lt; positive'), '−8 &lt; 0 &lt; 2'), rule(T('Two negatives'), T('closer to zero is bigger'), '−3 &gt; −7'), rule(T('The signs'), T('&lt; smaller than &nbsp; &gt; bigger than'), T('The wide end always faces the bigger number'))]
    }]
};

/* ---------- decimals ---------- */
const spelled = n => { const w = Math.floor(n / 100), t = Math.floor(n / 10) % 10, h = n % 10; return andList([w && plural(w, 'whole'), t && plural(t, 'tenth'), h && plural(h, 'hundredth')].filter(Boolean)); };
const DECIMALS = {
  id: 'decimals', name: T('Decimals'), sym: '0.1', group: KINDS, intro: T('Decimals show parts of a whole using tenths, hundredths and thousandths.'),
  tabs: [
    {
      id: 'meaning', name: T('What is a decimal?'), controls: [ctl('x', T('Number'), 0, 2, 0.01, 'c')], init: { x: 0.3 }, easy: { x: [0, 1, 0.1] }, medium: { x: 1 }, sizes: [T('Tenths'), T('Hundredths'), T('More than 1')], tune: (s, lv) => { if (lv === 'hard' && s.x < 1) s.x = r6(s.x + 1); },
      view: ({ x }) => {
        const n = Math.round(x * 100), w = Math.floor(n / 100), t = Math.floor(n / 10) % 10, h = n % 10, tenths = h === 0, top = Math.max(1, Math.ceil(x)), it = spelled(n);
        return {
          eq: tenths && x < 1 ? `${C(num(x))} = ${C(frac(n / 10, 10))}` : `${C(num(x))} = ${C(frac(n, 100))}`, say: it ? T`${num(x)} is ${it}.` : T('Zero. Nothing is filled yet.'),
          steps: tenths
            ? [T('Cut 1 whole into 10 equal parts. Each part is 0.1, one tenth.'), it ? T`${C(num(x))} is ${it}.` : T('Nothing is filled yet.'), T`If one whole is 1 metre, this is ${plural(n, 'centimetre')}.`]
            : [T`Split it by place: ${num(x)} = ${w} + ${num(t / 10)} + ${num(h / 100)}`, T`Count every small square: ${plural(n, 'hundredth')}, so ${C(num(x))} = ${frac(n, 100)}`, T`If one whole is 1 metre, this is ${plural(n, 'centimetre')}.`],
          ways: ways(
            way('grid', () => hundredGrid(fill(n, 'c')) + cap(it ? T`A big square is 1 whole. A full column is 1 tenth. A small square is 1 hundredth. Here we have ${it}.` : T('A big square is 1 whole. A full column is 1 tenth. A small square is 1 hundredth.'))),
            way('line', () => numberLine(0, top, x ? [{ from: 0, to: x, cls: 'c', label: num(x) }] : [], x, { unit: 0.1, step: top > 1 ? 0.5 : 0.1 }) + cap(T('Between 0 and 1 there are 10 equal steps. Each step is 0.1.'))),
            way('jug', () => jug(n / 10, 10, [[5, '0.5'], [10, '1']]) + cap(T`One full jug is 1 litre. This is ${C(num(x))} {0:litre|litres}.`)),
            tenths && way('ruler', () => ruler([[x, 'c']], top) + cap(T`Each centimetre is cut into 10 small parts. The strip is ${C(num(x))} cm long.`)))
        };
      },
      ok: s => s.x > 0 && s.x !== 1 && s.x !== 2,
      ask: ({ x }, lv) => { const n = Math.round(x * 100), t = Math.floor(n / 10) % 10, h = n % 10; return { q: `${hundredGrid(fill(n, 'c'))}<p>${T('One big square is 1 whole. Which decimal is shown?')}</p>`, a: x, step: lv === 'easy' ? 0.1 : 0.01, w: lv === 'easy' ? [r6(x + 0.1), r6(x / 10), r6(x * 10)] : [r6(x * 10), r6(x / 10), r6(Math.floor(x) + h / 10 + t / 100)], hint: jug(n / 10, 10, [[5, '0.5'], [10, '1']]) }; },
      rules: [rule(T('Tenths'), `0.1 = ${frac(1, 10)}`, T('10 tenths make 1 whole')), rule(T('Hundredths'), `0.01 = ${frac(1, 100)}`, T('100 hundredths make 1 whole')), rule(T('Thousandths'), `0.001 = ${frac(1, 1000)}`, T('1,000 thousandths make 1 whole')), rule(T('Decimal to fraction'), T('digits after the point, over 10, 100 or 1,000'), `0.37 = ${frac(37, 100)}`)]
    },
    {
      id: 'compare', name: T('Which is bigger?'), controls: two(1, 0.01), init: { a: 0.3, b: 0.7 }, easy: { a: [0, 1, 0.1], b: [0, 1, 0.1] }, medium: { a: 1, b: 1 }, sizes: [T('Tenths'), T('Mixed'), T('Hundredths')],
      view: ({ a, b }) => {
        const k = compare(a, b), [p, q] = [a.toFixed(2), b.toFixed(2)], at = [0, 2, 3].find(i => p[i] !== q[i]), g = (v, label, cls) => `<figure>${hundredGrid(fill(v * 100, cls), true)}<figcaption>${label}</figcaption></figure>`, x = A(num(a)), y = B(num(b));
        return {
          eq: `${x} ${k.sign} ${y}`, say: k.say(num(a), num(b)),
          steps: [T`Give both the same number of digits: ${A(p)} and ${B(q)}`, T('Compare one place at a time from the left: ones, then tenths, then hundredths.'),
            at === undefined ? T('Every place matches, so they are equal.') : (at === 0 ? T`The ones are the first to differ: ${A(p[at])} and ${B(q[at])}.` : at === 2 ? T`The tenths are the first to differ: ${A(p[at])} and ${B(q[at])}.` : T`The hundredths are the first to differ: ${A(p[at])} and ${B(q[at])}.`) + ' ' + k.say(x, y)],
          ways: ways(
            way('grid', () => `<div class="boards">${g(a, x, 'a')}${g(b, y, 'b')}</div>` + cap(T('Look at how much is filled. A longer decimal is not always a bigger one.'))),
            way('line', () => numberLine(0, 1, [], undefined, { unit: 0.1, step: 0.1, points: [{ v: a, cls: 'a' }, { v: b, cls: 'b' }] }) + cap(T('The number further to the right is bigger.'))),
            a + b > 0 && way('bar', () => model([[[a, 'a', num(a)]], [[b, 'b', num(b)]]]) + cap(T('The longer bar is the bigger number.'))))
        };
      },
      ok: s => s.a > 0 && s.b > 0, tune: (s, lv) => { if (lv === 'medium' && Math.random() < 0.7) { const k = pick(['a', 'b']); s[k] = r6(Math.round(s[k] * 10) / 10); } },
      ask: ({ a, b }) => ({ q: askSign(num(a), num(b)), a: compare(a, b).opt, w: SIGNS, fixed: true, hint: `<div class="boards">${hundredGrid(fill(a * 100, 'a'), true)}${hundredGrid(fill(b * 100, 'b'), true)}</div>` }),
      rules: [rule(T('Fill with zeros first'), '0.5 = 0.50', T('0.50 &gt; 0.45, so 0.5 &gt; 0.45')), rule(T('Go from the left'), T('the first place that differs decides'), T('0.62 &gt; 0.59 because 6 tenths &gt; 5 tenths'))]
    },
    {
      id: 'zoom', name: T('Zoom in'), controls: [ctl('x', T('Number'), 0, 0.999, 0.001, 'c')], init: { x: 0.35 }, easy: { x: [0, 0.99, 0.01] }, medium: { x: 0.999 }, sizes: [T('2 places'), T('3 places'), T('Small digits')], tune: (s, lv) => { if (lv === 'hard') s.x = r6(rand(1, 99) / 1000); },
      view: ({ x }) => {
        const v = Math.round(x * 1000), [t, h, k] = [Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10];
        return {
          eq: k ? `${C(num(x))} = ${C(frac(v, 1000))}` : `${C(num(x))} = ${C(frac(v / 10, 100))}`, say: k ? T`${num(x)} is ${plural(t, 'tenth')}, ${plural(h, 'hundredth')} and ${plural(k, 'thousandth')}.` : T`${num(x)} is ${plural(t, 'tenth')} and ${plural(h, 'hundredth')}.`,
          steps: [T`The 1st digit after the point counts tenths. ${plural(t, 'tenth')} takes us to ${num(t / 10)}.`, T`The 2nd digit counts hundredths. ${plural(h, 'more hundredth')} takes us to ${num((t * 10 + h) / 100)}.`, ...(k ? [T`The 3rd digit counts thousandths. ${plural(k, 'more thousandth')} takes us to ${C(num(x))}.`] : [])],
          ways: ways(
            way('zoom', () => zoomLines(v) + cap(T('Each line takes one small piece of the line above and cuts it into 10 again. You could keep zooming in forever.'))),
            way('abacus', () => abacus([{ name: PLACES[3][0], beads: [] }, { name: PLACES[4][0], beads: fill(t, 'a') }, { name: PLACES[5][0], beads: fill(h, 'b') }, { name: T('Thousandths'), beads: fill(k, 'c') }], 0) + cap(T('The yellow dot is the decimal point. Each rod after it is worth 10 times less.'))))
        };
      },
      ok: s => s.x > 0.0009,
      ask: ({ x }) => { const v = Math.round(x * 1000), d = v % 10 ? 1000 : 100; return { q: T`Write ${frac(Math.round(x * d), d)} as a decimal`, a: x, step: 1 / d, w: [r6(x * 10), r6(x / 10), r6(x * 100)], hint: abacus([Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10].map((n, i) => ({ name: [PLACES[4][0], PLACES[5][0], T('Thousandths')][i], beads: fill(n, 'abc'[i]) }))) }; },
      rules: [rule(T('Places after the point'), T('tenths, hundredths, thousandths'), '0.354 = 0.3 + 0.05 + 0.004'), rule(T('Over 1,000'), T`${vf(F.a, num(1000))} has 3 digits after the point`, `${frac(354, 1000)} = 0.354`)]
    }]
};

/* ---------- fractions ---------- */
const partOfSet = (n, d, cls = 'c') => `<span class="things" style="--k:${d % 5 ? Math.min(6, d) : 5}">${range(d).map(i => oneThing(i < n ? cls : HEX.line, i)).join('')}</span>`;
const FRACTIONS = {
  id: 'fractions', name: T('Fractions'), sym: '½', group: KINDS, intro: T('A fraction is a number made of equal parts of a whole.'),
  tabs: [
    {
      id: 'meaning', name: T('What is a fraction?'), controls: [ctl('n', T('Top: parts we have'), 0, 24, 1, 'c'), ctl('d', T('Bottom: parts in a whole'), 1, 12)], init: { n: 1, d: 2 }, easy: { n: 6, d: [2, 6] }, medium: { n: 12, d: 8 }, sizes: [T('Less than 1'), T('More than 1'), T('Big numbers')], tune: (s, lv) => { if (lv === 'medium') s.n = rand(s.d + 1, Math.min(12, 2 * s.d)); },
      norm: (s, k, old, lv) => { s.n = Math.min(s.n, lv === 'easy' ? s.d : s.d * 4); },
      view: ({ n, d }) => ({
        eq: `${C(frac(n, d))}${n >= d && d > 1 ? ` = ${C(mixed(n, d))}` : ''}`, say: T`${frac(n, d)} means ${plural(n, 'part')}, when a whole is cut into ${plural(d, 'equal part')}.`,
        steps: [T('The <b>bottom</b> (denominator) says how many equal parts make one whole.'), T('The <b>top</b> (numerator) counts the parts we have.'), n < d ? T('The top is smaller than the bottom, so this is less than 1 whole.') : n === d ? T('The top equals the bottom, so this is exactly 1 whole.') : n % d ? T`The top is bigger, so this is more than 1 whole: ${n} ÷ ${d} = ${Math.floor(n / d)} remainder ${n % d}, or ${C(mixed(n, d))}` : T`The top is bigger, so this is more than 1 whole: ${n} ÷ ${d} = ${C(n / d)}`, T`As a decimal: ${n} ÷ ${d} ${eqv(n / d, 3)}`],
        ways: ways(
          way('pie', () => pies(n, d, 'c', n > d ? 124 : 170) + cap(T`Each circle is cut into ${plural(d, 'equal part')}. We have ${C(n)}.`)),
          way('bar', () => frBar(fill(n, 'c'), d) + cap(T`Each bar is one whole, cut into ${plural(d, 'equal part')}. We have ${C(n)}.`)),
          way('line', () => fracLine(Math.max(1, Math.ceil(n / d)), [{ n, d, cls: 'c' }]) + cap(T('A fraction is a number too, so it has its own place on the number line.'))),
          n <= d && d > 1 && way('things', () => partOfSet(n, d) + cap(T`${C(n)} out of ${d} {0:is|are} green. That is ${C(frac(n, d))} of them.`)),
          d > 1 && way('jug', () => jug(n, d) + cap(T`One full jug is 1 whole, marked in ${plural(d, 'equal part')}.`)))
      }),
      ok: (s, lv) => s.d > 1 && s.n > 0 && s.n < (lv === 'easy' ? s.d : 2 * s.d) && s.n !== s.d,
      ask: ({ n, d }) => ({ q: `${pies(n, d)}<p>${T('One circle is 1 whole. What fraction is filled?')}</p>`, a: frac(n, d), w: [frac(d, n), n < d ? frac(d - n, d) : frac(n + 1, d), frac(n, d + 1), frac(n + 1, d), frac(n, d + 2)], hint: frBar(fill(n, 'c'), d) }),
      rules: [rule(T('The parts'), vf(T('numerator'), T('denominator'))), rule(T('A fraction is a division'), `${vf(F.a, F.b)} = ${F.a} ÷ ${F.b}`, `${frac(3, 4)} = 3 ÷ 4 = 0.75`), rule(T('Mixed to improper'), `${F.a}${vf(F.b, F.c)} = ${vf(`${F.a} × ${F.c} + ${F.b}`, F.c)}`, `2${frac(1, 3)} = ${frac(7, 3)}`)]
    },
    {
      id: 'equal', name: T('Equal fractions'), controls: [ctl('n', T('Top'), 1, 8, 1, 'a'), ctl('d', T('Bottom'), 2, 8, 1, 'a'), ctl('k', T('Cut each part into'), 1, 6, 1, 'b')], init: { n: 1, d: 2, k: 2 }, easy: { n: 3, d: 4, k: 3 }, medium: { n: 6, d: 6, k: 4 }, norm: s => { s.n = Math.min(s.n, s.d); },
      view: ({ n, d, k }) => {
        const x = n * k, y = d * k, a = A(frac(n, d)), c = C(frac(x, y));
        return {
          eq: `${a} = ${c}`, say: T`${frac(n, d)} is the same amount as ${frac(x, y)}.`,
          steps: [T`Multiply the top and the bottom by the same number: ${n} × ${B(k)} = ${x} and ${d} × ${B(k)} = ${y}`, T`To simplify, go back: divide both by their highest common factor, ${gcd(x, y)}.`, T`Simplest form: ${C(frText(n, d))}`],
          ways: ways(
            way('bar', () => row(a, frBar(fill(n, 'a'), d)) + row(c, frBar(fill(x, 'c'), y)) + cap(T('The filled length is the same. There are more pieces, but each piece is smaller.'))),
            y <= 32 && way('pie', () => `<div class="boards"><figure>${pies(n, d, 'a', 150)}<figcaption>${a}</figcaption></figure><figure>${pies(x, y, 'c', 150)}<figcaption>${c}</figcaption></figure></div>` + cap(T('The same amount of the circle is filled.'))),
            way('line', () => fracLine(1, [{ n, d, cls: 'a', up: true }, { n: x, d: y, cls: 'c' }]) + cap(T('Both fractions sit at exactly the same place.'))))
        };
      },
      ok: s => s.k > 1 && s.n < s.d,
      ask: ({ n, d, k }) => ({ q: `${A(frac(n, d))} = ${vf(qm, d * k)}`, a: n * k, w: [n + k, n * k + 1, n + d * k - d], hint: frBar(fill(n, 'a'), d) + frBar([], d * k) }),
      rules: [rule(T('Make an equal fraction'), `${vf(F.a, F.b)} = ${vf(`${F.a} × ${F.c}`, `${F.b} × ${F.c}`)}`, `${frac(1, 2)} = ${frac(3, 6)}`), rule(T('Simplify'), `${vf(F.a, F.b)} = ${vf(`${F.a} ÷ ${T('HCF')}`, `${F.b} ÷ ${T('HCF')}`)}`, T`${frac(8, 12)} = ${frac(2, 3)} &nbsp; (HCF is 4)`)]
    },
    {
      id: 'compare', name: T('Which is bigger?'), controls: fracCtl(), init: { an: 1, ad: 2, bn: 1, bd: 3 }, norm: proper,
      view: s => {
        const x = s.an * s.bd, y = s.bn * s.ad, m = lcm(s.ad, s.bd), k = compare(x, y), a = A(frac(s.an, s.ad)), b = B(frac(s.bn, s.bd));
        return {
          eq: `${a} ${k.sign} ${b}`, say: k.say(frac(s.an, s.ad), frac(s.bn, s.bd)),
          steps: [s.an === s.bn && s.ad !== s.bd ? T('The tops match. Cutting into fewer parts makes each part bigger, so the smaller bottom wins.') : s.ad === s.bd ? T('The bottoms match, so the pieces are the same size. Just compare the tops.') : T`Give both the same bottom, ${m}: ${A(frac(s.an * m / s.ad, m))} and ${B(frac(s.bn * m / s.bd, m))}. Now just compare the tops.`, T`Shortcut, cross-multiply: ${s.an} × ${s.bd} = ${A(x)} and ${s.bn} × ${s.ad} = ${B(y)}`],
          ways: ways(
            way('bar', () => twoBars(s) + cap(T('Compare the filled lengths. The longer one is the bigger fraction.'))),
            way('pie', () => `<div class="boards"><figure>${pies(s.an, s.ad, 'a', 150)}<figcaption>${a}</figcaption></figure><figure>${pies(s.bn, s.bd, 'b', 150)}<figcaption>${b}</figcaption></figure></div>` + cap(T('Which circle has more filled?'))),
            way('line', () => fracLine(1, [{ n: s.an, d: s.ad, cls: 'a', up: true }, { n: s.bn, d: s.bd, cls: 'b' }]) + cap(T('The number further to the right is bigger.'))))
        };
      },
      ok: s => s.an < s.ad && s.bn < s.bd,
      ask: s => ({ q: askSign(frac(s.an, s.ad), frac(s.bn, s.bd)), a: compare(s.an * s.bd, s.bn * s.ad).opt, w: SIGNS, fixed: true, hint: twoBars(s) }),
      rules: [rule(T('Cross-multiply'), T`${vf(F.a, F.b)} &gt; ${vf(F.c, F.d)} when ${F.a} × ${F.d} &gt; ${F.b} × ${F.c}`, T`${frac(3, 4)} &gt; ${frac(2, 3)} because 9 &gt; 8`), rule(T('Same top'), T('the smaller bottom is the bigger fraction'), `${frac(1, 3)} &gt; ${frac(1, 5)}`)]
    }]
};

/* ---------- fraction, decimal, percent ---------- */
const CONVERT = {
  id: 'same-amount', name: T('Fraction, decimal, percent'), sym: '¼', group: KINDS, intro: T('Three ways to write exactly the same amount.'),
  tabs: [{
    id: 'convert', name: T('Convert'), controls: [ctl('p', T('Squares filled out of 100'), 0, 100, 1, 'c')], init: { p: 50 }, easy: { p: [0, 100, 10] }, medium: { p: [0, 100, 5] }, sizes: [T('In tens'), T('In fives'), T('Any number')],
    view: ({ p }) => ({
      eq: `${A(frText(p, 100))} = ${B(num(p / 100))} = ${C(p + '%')}`, say: T`${p} {0:square|squares} out of 100 is ${p} percent, or ${num(p / 100)}.`,
      steps: [T`Percent means “out of 100”: ${C(p + '%')} = ${frac(p, 100)}`, T`Simplify the fraction: ${A(frText(p, 100))}`, T`Divide by 100 for the decimal: ${p} ÷ 100 = ${B(num(p / 100))}`,
        `<table class="ref"><tr><th>${T('Fraction')}</th><th>${T('Decimal')}</th><th>${T('Percent')}</th></tr>${[[1, 2], [1, 4], [3, 4], [1, 5], [1, 10], [1, 3], [2, 3], [1, 8]].map(([n, d]) => `<tr><td>${frac(n, d)}</td><td>${d === 3 ? (n === 1 ? '0.333…' : '0.666…') : num(n / d)}</td><td>${d === 3 ? `${n === 1 ? 33 : 66}${frac(n, 3)}` : num(n / d * 100)}%</td></tr>`).join('')}</table>`],
      ways: ways(
        way('grid', () => hundredGrid(fill(p, 'c')) + cap(T`${C(p)} of the 100 squares are filled. That is ${C(p + '%')}.`)),
        way('bar', () => percentBar(p ? [{ p, cls: 'c', label: p + '%' }] : [], 1) + cap(T('The bar has percentages on top and decimals underneath.'))),
        way('pie', () => percentPie(p) + cap(T`A whole circle is 100%. This much is ${C(p + '%')}.`)),
        way('battery', () => battery(p) + cap(T`A full battery is 100%. This one is at ${C(p + '%')}.`)))
    }),
    ok: s => s.p > 0 && s.p < 100,
    ask: ({ p }) => {
      const t = rand(0, 2), hint = hundredGrid(fill(p, 'c'));
      if (t === 0) return { q: T`${C(p + '%')} as a decimal`, a: r6(p / 100), step: 0.01, w: [r6(p / 10), p, r6(p / 1000)], hint };
      if (t === 1) return { q: T`${B(num(p / 100))} as a percentage`, a: p + '%', w: [num(p / 10) + '%', num(p / 100) + '%', num(p * 10) + '%', (p + 1) + '%'], hint };
      return { q: T`${C(p + '%')} as a fraction`, a: frText(p, 100), w: [frText(p, 10), frText(100 - p, 100), ...fracWrong(p, 100)], hint };
    },
    rules: [rule(T('Fraction to decimal'), T('top ÷ bottom'), `${frac(3, 4)} = 3 ÷ 4 = 0.75`), rule(T('Decimal to percent'), '× 100%', '0.75 × 100% = 75%'), rule(T('Percent to decimal'), '÷ 100', '75% = 75 ÷ 100 = 0.75'), rule(T('Fraction to percent'), `${vf(F.a, F.b)} × 100%`, `${frac(3, 4)} × 100% = 75%`)]
  }]
};

/* ---------- factors and multiples ---------- */
const multiplesUpTo = (n, top) => range(Math.floor(top / n)).map(i => n * (i + 1));
const rects = (n, named = true) => `<div class="boards rects">${factors(n).filter(x => x * x <= n).map(x => {
  const w = n / x, s = fit(20, w);
  return `<figure>${svg(w * s + 2, x * s + 2, range(x).map(r => range(w).map(c => `<rect ${an(r + c)} x="${1 + c * s}" y="${1 + r * s}" width="${s}" height="${s}" fill="${HEX.c}" stroke="#fff"/>`).join('')).join(''), T`Rectangle ${x} by ${w}`)}${named ? `<figcaption>${A(x)} × ${B(w)}</figcaption>` : ''}</figure>`;
}).join('')}</div>`;
const factorTree = n => { const p = primeFactors(n)[0]; return p === n ? { t: n, cls: 'b' } : { t: n, cls: 'c', op: '×', kids: [{ t: p, cls: 'b' }, factorTree(n / p)] }; };
const tagList = (arr, hit = () => false, best) => `<div class="tags">${arr.map((x, i) => `<span class="an ${x === best ? 'best' : hit(x) ? 'hit' : ''}" style="--i:${i}">${num(x)}</span>`).join('')}</div>`;
const FACTORS = {
  id: 'factors', name: T('Factors and multiples'), sym: '2·3', group: KINDS, intro: T('Factors divide a number exactly. Multiples are its times table.'),
  tabs: [
    {
      id: 'factors', name: T('Factors and primes'), controls: [ctl('n', T('Number'), 1, 60, 1, 'c')], init: { n: 6 }, easy: { n: 12 }, medium: { n: 30 },
      view: ({ n }) => {
        const f = factors(n), pf = primeFactors(n);
        return {
          eq: n === 1 ? T`${C(n)} has one factor` : isPrime(n) ? T`${C(n)} is prime` : T`${C(n)} has ${f.length} factors`, say: T`The {0:only factor|factors} of ${n} {0:is|are} ${f.join(', ')}.`,
          steps: [T`Try 1, 2, 3… and keep the ones that divide ${n} exactly.`, T`Factors: ${f.map(x => C(x)).join(', ')}`, n === 1 ? T('1 has no prime factors.') : T`Prime factors: ${n} = ${pf.join(' × ')}`],
          ways: ways(
            way('area', () => rects(n) + cap(n === 1 ? T('1 is special. It is not prime, because a prime has exactly two factors.') : isPrime(n) ? T('Only one rectangle is possible, so this number is prime.') : T`Every rectangle you can build from ${n} {0:square|squares} shows a pair of factors.`)),
            n > 1 && way('rainbow', () => rainbow(f) + cap(T`Numbers joined by the same arc multiply to make ${C(n)}.` + (f.length % 2 ? ' ' + T`The middle one pairs with itself: ${f[(f.length - 1) / 2]} × ${f[(f.length - 1) / 2]} = ${n}.` : ''))),
            n > 1 && !isPrime(n) && way('tree', () => tree(factorTree(n)) + cap(T`Keep splitting until every end is prime (orange). Multiply the ends to get back to ${C(n)}: ${pf.join(' × ')} = ${n}.`)))
        };
      },
      ok: s => s.n > 3,
      ask: ({ n }) => {
        const f = factors(n), non = range(n + 3).map(i => i + 2).filter(x => n % x), yes = T('Yes, prime'), no = T('No, not prime'), hint = rects(n, false);
        if (Math.random() < 0.4) return { q: T`Is ${C(n)} a prime number?`, a: isPrime(n) ? yes : no, w: [yes, no], fixed: true, hint };
        return { q: T`Which of these is a factor of ${C(n)}?`, a: num(pick(f.length > 2 ? f.slice(1, -1) : f)), w: shuffle(non).map(num), hint };
      },
      rules: [rule(T('Factor'), T`${F.b} is a factor of ${F.a} when ${F.a} ÷ ${F.b} has no remainder`, T('3 is a factor of 12')), rule(T('Prime number'), T('exactly two factors: 1 and itself'), '2, 3, 5, 7, 11, 13, 17, 19, 23, 29…'), rule(T('Quick tests'), T('by 2: ends in 0, 2, 4, 6, 8 &nbsp; by 5: ends in 0 or 5 &nbsp; by 3: digits add to a multiple of 3'), T('51: 5 + 1 = 6, so 3 divides 51'))]
    },
    {
      id: 'multiples', name: T('Multiples'), controls: [ctl('n', T('Multiples of'), 1, 12, 1, 'c')], init: { n: 2 }, easy: { n: 5 }, medium: { n: 10 },
      view: ({ n }) => ({
        eq: T`Multiples of ${C(n)}`, say: T`The multiples of ${n} are ${multiplesUpTo(n, n * 6).join(', ')}, and so on.`,
        steps: [T`Keep adding ${n}, or multiply ${n} by 1, 2, 3…`, `${multiplesUpTo(n, n * 10).map(x => C(x)).join(', ')}…`],
        ways: ways(
          way('chart', () => chart(i => i % n === 0, true) + cap(T('Green squares are multiples. Look for the pattern they make. Ringed numbers are prime.'))),
          way('line', () => numberLine(0, n * (n > 4 ? 5 : 10), jumps(n > 4 ? 5 : 10, n), undefined, { unit: 1 }) + cap(T`Start at 0 and jump ${n} each time. Every landing place is a multiple of ${C(n)}.`)),
          way('groups', () => `<div class="boards">${range(4).map(i => `<figure>${dotArray(i + 1, n, { bare: 1 })}<figcaption>${i + 1} × ${n} = ${C(n * (i + 1))}</figcaption></figure>`).join('')}</div>` + cap(T`Add one more row of ${n} to get the next multiple.`)))
      }),
      ok: s => s.n > 1,
      ask: ({ n }) => { const m = n * rand(3, 12); return { q: T`Which of these is a multiple of ${C(n)}?`, a: num(m), w: shuffle(range(n * 11).map(i => n + 1 + i).filter(x => x % n)).map(num), hint: chips([...multiplesUpTo(n, n * 3), '…'], () => '') }; },
      rules: [rule(T('Multiple'), `${F.a} × 1, ${F.a} × 2, ${F.a} × 3, …`, '7, 14, 21, 28…')]
    },
    {
      id: 'hcf-lcm', name: T('HCF and LCM'), controls: [ctl('a', T('First number'), 2, 30, 1, 'a'), ctl('b', T('Second number'), 2, 30, 1, 'b')], init: { a: 4, b: 6 }, easy: { a: 10, b: 10 }, medium: { a: 20, b: 20 },
      view: ({ a, b }) => {
        const h = gcd(a, b), l = lcm(a, b), common = x => a % x === 0 && b % x === 0, without = (all, gone) => { const g = [...gone]; return all.filter(p => { const i = g.indexOf(p); if (i < 0) return true; g.splice(i, 1); return false; }); }, ph = primeFactors(h);
        const m = n => { const all = multiplesUpTo(n, l); return all.length > 14 ? tagList(all.slice(0, 11)) + '…' + tagList([l], undefined, l) : tagList(all, undefined, l); };
        return {
          eq: pair(T`HCF ${C(h)}`, T`LCM ${C(num(l))}`), say: T`The highest common factor of ${a} and ${b} is ${h}. The lowest common multiple is ${l}.`,
          steps: [T`Break into primes: ${A(a)} = ${primeFactors(a).join(' × ')} and ${B(b)} = ${primeFactors(b).join(' × ')}`, h > 1 ? T`HCF: multiply the primes they share. ${ph.join(' × ')} = ${C(h)}` : T('HCF: they share no primes, so it is 1.'), T`LCM: ${a} × ${b} ÷ ${h} = ${C(num(l))}`],
          ways: ways(
            way('list', () => row(T`Factors of ${A(a)}`, tagList(factors(a), common, h)) + row(T`Factors of ${B(b)}`, tagList(factors(b), common, h)) + row(T`Multiples of ${A(a)}`, m(a)) + row(T`Multiples of ${B(b)}`, m(b)) + cap(T('Outlined numbers are shared factors. Solid green marks the highest shared factor and the lowest shared multiple.'))),
            way('venn', () => venn(a, b, without(primeFactors(a), ph), ph, without(primeFactors(b), ph)) + cap(h > 1 ? T`Prime factors they share go in the middle. Multiply the middle for the HCF, ${C(h)}. Multiply everything you see for the LCM, ${C(num(l))}.` : T`The middle is empty, so the HCF is ${C(1)}. Multiply everything you see for the LCM, ${C(num(l))}.`)),
            l <= 60 && way('line', () => numberLine(0, niceTop(l), [...range(l / a).map(i => ({ from: i * a, to: (i + 1) * a, cls: 'a', i: i * 3 })), ...range(l / b).map(i => ({ from: i * b, to: (i + 1) * b, cls: 'b', lane: 1, i: i * 3 }))], l, { unit: l > 30 && narrow ? 5 : 1 }) + cap(T`Jump ${A(a)} at a time and ${B(b)} at a time. The first place both land together is the LCM, ${C(l)}.`)))
        };
      },
      ok: s => s.a !== s.b,
      ask: ({ a, b }) => { const h = gcd(a, b), l = lcm(a, b), H = Math.random() < 0.5; return { q: H ? T`Highest common factor of ${A(a)} and ${B(b)}` : T`Lowest common multiple of ${A(a)} and ${B(b)}`, a: H ? h : l, w: H ? [l, 1, 2, 3, h * 2] : [h, a * b, l * 2, a + b, l + a], hint: H ? row(A(a), tagList(factors(a))) + row(B(b), tagList(factors(b))) : row(A(a), tagList(multiplesUpTo(a, a * 5))) + row(B(b), tagList(multiplesUpTo(b, b * 5))) }; },
      rules: [rule(T('Highest common factor'), T('the biggest number that divides both')), rule(T('Lowest common multiple'), T('the smallest number in both times tables')), rule(T('They are linked'), `${T('HCF')} × ${T('LCM')} = ${F.a} × ${F.b}`, '2 × 12 = 4 × 6 = 24')]
    }]
};
