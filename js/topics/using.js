/* Using numbers: percentages, order of operations, ratio, powers, averages and shapes. */
'use strict';
const USING = T('Using numbers');

/* ---------- percentages ---------- */
const friendly = key => (s, lv) => {                                // percentages a child can do in their head
  if (lv === 'easy') { s.p = pick([10, 50, 50, 25]); s[key] = s.p === 25 ? 20 * rand(1, 5) : 10 * rand(1, 10); }
  if (lv === 'medium') s.p = 10 * rand(1, 9);
};
function changeTab(up) {
  const op = up ? '+' : '−';
  return {
    id: up ? 'increase' : 'decrease', name: up ? T('Increase') : T('Decrease'), controls: [ctl('a', T('Start amount'), 10, 500, 10, 'a'), ctl('p', up ? T('Increase %') : T('Decrease %'), 0, 100, 5, 'b')], init: { a: 10, p: 50 },
    easy: { a: [10, 100, 10], p: 100 }, medium: { a: [10, 200, 10], p: 100 }, tune: friendly('a'),
    view: ({ a, p }) => {
      const d = r6(a * p / 100), v = r6(up ? a + d : a - d), P = B(p + '%');
      return {
        eq: up ? T`${A(num(a))} up ${P} = ${C(num(v))}` : T`${A(num(a))} down ${P} = ${C(num(v))}`, say: up ? T`${p} percent of ${num(a)} is ${num(d)}. Add it on to get ${num(v)}.` : T`${p} percent of ${num(a)} is ${num(d)}. Take it off to get ${num(v)}.`,
        steps: [T`Find ${p}% of ${num(a)}: ${num(a)} × ${p} ÷ 100 = ${B(num(d))}`, up ? T`Add it to the start: ${A(num(a))} + ${B(num(d))} = ${C(num(v))}` : T`Take it from the start: ${A(num(a))} − ${B(num(d))} = ${C(num(v))}`, T`In one go: ${num(a)} × ${num((up ? 100 + p : 100 - p) / 100)} = ${C(num(v))}`],
        ways: ways(
          way('bar', () => percentBar(up ? [{ p: 100, cls: 'a', label: num(a) }, { p, cls: 'b', label: '+' + num(d) }] : [{ p: 100 - p, cls: 'c', label: num(v) }, { p, cls: 'b', label: '−' + num(d) }], a) + cap(up ? T`The whole bar is now ${100 + p}% of the start.` : T`What is left is ${100 - p}% of the start.`)),
          way('towers', () => columns(a, v, up) + cap(up ? T`The orange piece on top is the extra ${B(num(d))}.` : T`The dashed piece is the ${B(num(d))} that was taken off.`)))
      };
    },
    ok: s => s.p > 0 && s.p < 100,
    ask: ({ a, p }) => { const d = r6(a * p / 100), v = r6(up ? a + d : a - d); return { q: up ? T`${A(num(a))} goes up by ${B(p + '%')}. What is it now?` : T`${A(num(a))} goes down by ${B(p + '%')}. What is it now?`, a: v, step: a / 10, w: [r6(up ? a - d : a + d), d, up ? a + p : Math.abs(a - p)], hint: percentBar(up ? [{ p: 100, cls: 'a', label: num(a) }, { p, cls: 'b' }] : [{ p: 100 - p, cls: 'a' }, { p, cls: '#fbd9cb' }], a) }; },
    rules: up
      ? [rule(T('Increase'), T`new = start × ${vf(T('100 + percent'), 100)}`, T('80 up 25% = 80 × 1.25 = 100')), rule(T('Percent increase'), `${vf(T('new − old'), T('old'))} × 100%`, T`80 to 100: ${frac(20, 80)} × 100% = 25%`), rule(T('Profit'), T('profit = selling price − cost price')), rule(T('Profit percent'), `${vf(T('profit'), T('cost price'))} × 100%`), rule(T('Simple interest'), vf(T('principal × rate × time'), 100), T('1,000 at 5% a year for 2 years: 1,000 × 5 × 2 ÷ 100 = 100'))]
      : [rule(T('Decrease'), T`new = start × ${vf(T('100 − percent'), 100)}`, T('60 down 20% = 60 × 0.8 = 48')), rule(T('Percent decrease'), `${vf(T('old − new'), T('old'))} × 100%`, T`60 to 48: ${frac(12, 60)} × 100% = 20%`), rule(T('Discount'), T('sale price = price − discount')), rule(T('Loss percent'), `${vf(T('cost price − selling price'), T('cost price'))} × 100%`)]
  };
}
const PERCENT = {
  id: 'percent', name: T('Percentages'), sym: '%', group: USING, intro: T('Percent means “out of 100”. Picture every amount cut into 100 equal parts.'),
  tabs: [
    {
      id: 'of', name: T('Percent of a number'), controls: [ctl('p', T('Percent'), 0, 100, 5, 'a'), ctl('n', T('Of this amount'), 10, 500, 10, 'b')], init: { p: 50, n: 10 }, easy: { p: 100, n: [10, 100, 10] }, medium: { p: 100, n: [10, 200, 10] }, tune: friendly('n'),
      view: ({ p, n }) => {
        const v = r6(p * n / 100);
        return {
          eq: T`${A(p + '%')} of ${B(num(n))} = ${C(num(v))}`, say: T`${p} percent of ${num(n)} is ${num(v)}.`,
          steps: [...(p === 50 ? [T`50% is one half: ${num(n)} ÷ 2 = ${C(num(v))}`] : p === 25 ? [T`25% is one quarter: ${num(n)} ÷ 4 = ${C(num(v))}`] : p === 10 ? [T`10% is one tenth: ${num(n)} ÷ 10 = ${C(num(v))}`] : p === 5 ? [T`5% is half of 10%: ${num(n)} ÷ 10 ÷ 2 = ${C(num(v))}`] : p > 10 ? [T`Quick way: 10% is ${num(n / 10)} (just divide by 10), then build up to ${p}%.`] : []), T`Any percent, step 1. Find 1%: ${num(n)} ÷ 100 = ${num(n / 100)}`, T`Step 2. Multiply by ${p}: ${num(n / 100)} × ${p} = ${C(num(v))}`],
          ways: ways(
            way('bar', () => percentBar(p ? [{ p, cls: 'c', label: num(v) }] : [], n) + cap(T`The whole bar is 100%, which is ${B(num(n))}. The green part is ${A(p + '%')}, which is ${C(num(v))}.`)),
            way('grid', () => hundredGrid(fill(p, 'c')) + cap(T`${B(num(n))} shared over 100 squares puts ${num(n / 100)} in each. We want ${A(p)} {2:square|squares}: ${p} × ${num(n / 100)} = ${C(num(v))}.`)),
            way('pie', () => percentPie(p) + cap(T`The whole circle is ${B(num(n))}. The green part is ${A(p + '%')} of it: ${C(num(v))}.`)),
            way('battery', () => battery(p) + cap(T`If a full battery lasts ${B(num(n))} hours, ${A(p + '%')} lasts ${C(num(v))} {2:hour|hours}.`)))
        };
      },
      ok: s => s.p > 0 && s.p < 100,
      ask: ({ p, n }) => ({ q: T`${A(p + '%')} of ${B(num(n))} = ${qm}`, a: r6(p * n / 100), step: n / 10, w: [r6(p * n / 1000), r6(n - p * n / 100), p], hint: percentBar([{ p, cls: 'c' }], n) }),
      rules: [rule(T('Percent of a number'), T`${vf(T('percent'), 100)} × number`, T`30% of 200 = ${frac(30, 100)} × 200 = 60`), rule(T('Handy ones'), `50% = ${frac(1, 2)} &nbsp; 25% = ${frac(1, 4)} &nbsp; 10% = ${frac(1, 10)} &nbsp; 1% = ${frac(1, 100)}`, T('10% of 80 = 80 ÷ 10 = 8')), rule(T('It swaps!'), T`${F.a}% of ${F.b} = ${F.b}% of ${F.a}`, T('4% of 50 = 50% of 4 = 2'))]
    },
    {
      id: 'what', name: T('What percent is it?'), controls: [ctl('a', T('Part'), 0, 100, 1, 'a'), ctl('b', T('Whole'), 5, 100, 5, 'b')], init: { a: 5, b: 10 }, easy: { a: 20, b: [10, 20, 10] }, medium: { a: 50, b: [10, 50, 10] }, norm: s => { s.a = Math.min(s.a, s.b); },
      view: ({ a, b }) => {
        const p = a / b * 100, v = rounded(p, 1);
        return {
          eq: T`${A(a)} out of ${B(b)} ${v.sign} ${C(v.text + '%')}`, say: v.ends ? T`${a} out of ${b} is ${v.text} percent.` : T`${a} out of ${b} is about ${v.text} percent.`,
          steps: [T`Write it as a fraction: ${frac(a, b)}`, T`Divide: ${a} ÷ ${b} ${eqv(a / b, 4)}`, T`Multiply by 100%: ${C(v.text + '%')}`],
          ways: ways(
            way('bar', () => percentBar(a ? [{ p, cls: 'a', label: String(a) }] : [], b) + cap(T('Read the bottom scale for the part, then look straight up for the percentage.'))),
            isExact(p, 0) && way('grid', () => hundredGrid(fill(p, 'c')) + cap(T`If there were 100 instead of ${B(b)}, the part would be ${C(num(p))}. That is what percent means.`)),
            b <= 20 && way('things', () => partOfSet(a, b, 'a') + cap(T`${A(a)} out of ${B(b)} {0:is|are} blue.`)),
            way('pie', () => percentPie(p) + cap(T`The whole circle is ${B(b)}. The green part is ${A(a)}.`)))
        };
      },
      ok: s => s.a > 0 && s.a < s.b && isExact(s.a / s.b * 100, 0),
      ask: ({ a, b }) => { const p = Math.round(a / b * 100); return { q: T`What percentage is ${A(a)} out of ${B(b)}?`, a: p + '%', w: [100 - p, a, p + 10, p - 10, p + 5, p + 20].filter(x => x > 0).map(x => x + '%'), hint: percentBar([{ p, cls: 'a', label: String(a) }], b) }; },
      rules: [rule(T('What percent?'), `${vf(T('part'), T('whole||noun'))} × 100%`, `${frac(12, 40)} × 100% = 30%`), rule(T('Find the whole'), T('whole = part ÷ percent × 100'), T('12 is 30% of what? 12 ÷ 30 × 100 = 40'))]
    }, changeTab(true), changeTab(false)]
};

/* ---------- order of operations ---------- */
const RUNGS = [[T('Brackets'), T('Then brackets')], [T('Orders (powers)'), T('Then orders (powers)')], [T('Divide or multiply'), T('Then divide or multiply')], [T('Add or subtract'), T('Then add or subtract')], [T('Answer'), T('Answer')]];
const ladder = lines => `<div class="ladder">${lines.map(([r, txt], i) => `<div class="rung an" style="--i:${i * 6}"><span>${RUNGS[r][i ? 1 : 0]}</span><b>${txt}</b></div>`).join('')}</div>`;
const mk = t => `<mark>${t}</mark>`;
const bodmas = [rule('BODMAS / PEMDAS', T('Brackets, Orders, Divide and Multiply, Add and Subtract')), rule(T('Equal partners'), T('÷ and × rank the same: go left to right &nbsp; + and − too'), '10 − 4 + 3 = 9 &nbsp; 12 ÷ 3 × 2 = 8')];
const leaf = (t, cls = 'a') => ({ t, cls }), join = (op, t, cls, ...kids) => ({ op, t, cls, kids });
const upTree = root => tree(root, { up: true }) + cap(T('Start at the top. Each circle is worked out from the ones above it.'));
const ORDER = {
  id: 'order', name: T('Order of operations'), sym: '( )', group: USING, intro: T('When a calculation has several operations, everyone does them in the same order.'),
  tabs: [
    {
      id: 'times-first', name: T('Times before plus'), controls: [ctl('a', T('First'), 0, 12, 1, 'a'), ctl('b', T('Second'), 1, 8, 1, 'b'), ctl('c', T('Third'), 1, 10, 1, 'b')], init: { a: 1, b: 2, c: 3 }, easy: { a: 5, b: 3, c: 5 },
      view: ({ a, b, c }) => {
        const v = a + b * c, wrong = (a + b) * c;
        return {
          eq: `${A(a)} + ${B(`${b} × ${c}`)} = ${C(v)}`, say: T`Do ${b} times ${c} first. That is ${b * c}. Then add ${a} to get ${v}.`,
          steps: [T`Multiply first: ${b} × ${c} = ${b * c}`, T`Then add: ${a} + ${b * c} = ${C(v)}`, wrong !== v ? T`Going straight left to right gives ${wrong}, which is wrong.` : T('Multiply first, even though the + comes first on the page.')],
          ways: ways(
            way('things', () => `<div class="plus">${dots(a, 'da')}<b>+</b>${dotArray(b, c, { bare: 1, color: () => HEX.b })}</div>` + cap(T`The ${B(`${b} × ${c}`)} is one block of ${b * c}. Only then do we join the ${A(a)}.`)),
            way('ladder', () => ladder([[2, `${a} + ${mk(`${b} × ${c}`)}`], [3, mk(`${a} + ${b * c}`)], [4, C(v)]]) + cap(T('Work out the yellow part, copy everything else down, and move to the next line.'))),
            way('tree', () => upTree(join('+', v, 'c', leaf(a), join('×', b * c, 'b', leaf(b), leaf(c))))))
        };
      },
      ok: s => s.a > 0 && s.b > 1 && s.c > 1,
      ask: ({ a, b, c }) => ({ q: `${a} + ${b} × ${c} = ${qm}`, a: a + b * c, w: [(a + b) * c, a * b + c, a + b + c], hint: `<div class="plus">${dots(a, 'da')}<b>+</b>${dotArray(b, c, { bare: 1, color: () => HEX.b })}</div>` }), rules: bodmas
    },
    {
      id: 'brackets', name: T('Brackets first'), controls: [ctl('a', T('First in bracket'), 1, 8, 1, 'a'), ctl('b', T('Second in bracket'), 1, 8, 1, 'b'), ctl('c', T('Times'), 1, 8)], init: { a: 1, b: 2, c: 3 }, easy: { a: 4, b: 4, c: 4 },
      view: ({ a, b, c }) => {
        const v = (a + b) * c, blocksOf = () => dotArray(c, a + b, { bare: 1, color: (r, k) => (k < a ? HEX.a : HEX.b) });
        return {
          eq: `(${A(a)} + ${B(b)}) × ${c} = ${C(v)}`, say: T`Do the bracket first. ${a} plus ${b} is ${a + b}. Then times ${c} is ${v}.`,
          steps: [T`Bracket first: ${a} + ${b} = ${a + b}`, T`Then multiply: ${a + b} × ${c} = ${C(v)}`, T`Same as multiplying each part: ${a} × ${c} + ${b} × ${c} = ${a * c} + ${b * c} = ${C(v)}`],
          ways: ways(
            way('rows', () => blocksOf() + cap(T`The bracket makes one row of ${a + b}. Then we take ${plural(c, 'row')}, so <b>both</b> colours are multiplied.`)),
            way('ladder', () => ladder([[0, `${mk(`(${a} + ${b})`)} × ${c}`], [2, mk(`${a + b} × ${c}`)], [4, C(v)]]) + cap(T('Work out the yellow part, copy everything else down, and move to the next line.'))),
            way('tree', () => upTree(join('×', v, 'c', join('+', a + b, 'a', leaf(a), leaf(b, 'b')), leaf(c, 'b')))))
        };
      },
      ok: s => s.c > 1,
      ask: ({ a, b, c }) => ({ q: `(${a} + ${b}) × ${c} = ${qm}`, a: (a + b) * c, w: [a + b * c, a * c + b, a + b + c], hint: dotArray(c, a + b, { bare: 1, color: (r, k) => (k < a ? HEX.a : HEX.b) }) }), rules: [rule(T('Brackets'), `(${F.a} + ${F.b}) × ${F.c} = ${F.a} × ${F.c} + ${F.b} × ${F.c}`, '(2 + 3) × 4 = 8 + 12 = 20'), ...bodmas]
    },
    {
      id: 'long', name: T('All together'), controls: [ctl('a', T('First number'), 1, 20), ctl('b', T('Second number'), 1, 9), ctl('c', T('Third number'), 2, 9), ctl('d', T('Fourth number'), 1, 8)], init: { a: 1, b: 2, c: 3, d: 1 }, easy: { a: 9, b: 3, c: 5, d: 4 },
      norm: (s, k) => { if (s.d >= s.c) { if (k === 'd') s.c = s.d + 1; else s.d = s.c - 1; } },
      view: ({ a, b, c, d }) => {
        const e = c - d, v = a + b * e * e;
        return {
          eq: `${a} + ${b} × (${c} − ${d})² = ${C(num(v))}`, say: T`Brackets, then powers, then times, then plus. The answer is ${num(v)}.`,
          steps: [T`<b>B</b>rackets: ${c} − ${d} = ${e}`, T`<b>O</b>rders: ${e}² = ${e * e}`, T`<b>M</b>ultiply: ${b} × ${e * e} = ${b * e * e}`, T`<b>A</b>dd: ${a} + ${b * e * e} = ${C(num(v))}`],
          ways: ways(
            way('ladder', () => ladder([[0, `${a} + ${b} × ${mk(`(${c} − ${d})`)}²`], [1, `${a} + ${b} × ${mk(`${e}²`)}`], [2, `${a} + ${mk(`${b} × ${e * e}`)}`], [3, mk(`${a} + ${b * e * e}`)], [4, C(num(v))]]) + cap(T('Work out the yellow part, copy everything else down, and move to the next line.'))),
            way('tree', () => upTree(join('+', v, 'c', leaf(a), join('×', b * e * e, 'b', leaf(b), join('²', e * e, 'a', join('−', e, 'b', leaf(c), leaf(d))))))))
        };
      },
      ok: s => s.b > 1 && s.c - s.d > 1,
      ask: ({ a, b, c, d }) => { const e = c - d; return { q: `${a} + ${b} × (${c} − ${d})² = ${qm}`, a: a + b * e * e, w: [(a + b) * e * e, a + (b * e) ** 2, a + b * e * 2], hint: ladder([[0, `${a} + ${b} × ${mk(`(${c} − ${d})`)}²`], [1, `${a} + ${b} × ${mk('?²')}`]]) }; }, rules: bodmas
    }]
};

/* ---------- ratio ---------- */
const partBoxes = (n, text, cls, start = 0) => `<div class="parts">${range(n).map(i => `<span class="an f-${cls}" style="--i:${(start + i) * 2}">${text}</span>`).join('')}</div>`;
const RATIO = {
  id: 'ratio', name: T('Ratio'), sym: 'a:b', group: USING, intro: T('A ratio compares amounts: for every this many, there are that many.'),
  tabs: [
    {
      id: 'share', name: T('Share in a ratio'), controls: [ctl('a', T('Blue parts'), 1, 9, 1, 'a'), ctl('b', T('Orange parts'), 1, 9, 1, 'b'), ctl('u', T('In each part'), 1, 20)], init: { a: 1, b: 2, u: 2 }, easy: { a: 4, b: 4, u: 5 }, medium: { a: 6, b: 6, u: 10 },
      view: ({ a, b, u }) => {
        const all = (a + b) * u, s = simp(a, b), X = A(num(a * u)), Y = B(num(b * u));
        return {
          eq: `${A(a)} : ${B(b)} = ${X} : ${Y}`, say: T`Share ${num(all)} in the ratio ${a} to ${b}. One gets ${num(a * u)} and the other gets ${num(b * u)}.`,
          steps: [T`Add the parts: ${a} + ${b} = ${a + b}`, T`Find one part: ${num(all)} ÷ ${a + b} = ${u}`, T`Multiply: ${a} × ${u} = ${X} and ${b} × ${u} = ${Y}`, T`Simplest form of the ratio: ${s.n} : ${s.d}`],
          ways: ways(
            way('bar', () => row(T('Blue'), partBoxes(a, u, 'a')) + row(T('Orange'), partBoxes(b, u, 'b', a)) + cap(T`There are ${a + b} equal parts and each is worth ${u}, so ${num(all)} is shared into ${X} and ${Y}.`)),
            u <= 10 && all <= 60 && way('groups', () => `<div class="plates">${range(u).map(g => `<div class="plate"><span class="things" style="--k:${Math.min(5, a + b)}">${range(a).map(i => oneThing('a', g * 3 + i)).join('')}${range(b).map(i => oneThing('b', g * 3 + a + i)).join('')}</span></div>`).join('')}</div>` + cap(T`Every group has ${A(a)} blue and ${B(b)} orange. With ${plural(u, 'group')} that makes ${X} blue and ${Y} orange.`)),
            way('pie', () => cutPies([...fill(a, 'a'), ...fill(b, 'b')], a + b, 170) + cap(T`${A(a)} of the ${a + b} equal parts {0:is|are} blue: ${frac(a, a + b)} of the circle.`)))
        };
      },
      ok: s => s.a !== s.b,
      ask: ({ a, b, u }) => ({ q: T`Share ${num((a + b) * u)} in the ratio ${A(a)} : ${B(b)}. How much is the ${A(T('first'))} share?`, a: a * u, w: [b * u, u, a * u + u, (a + b) * u], hint: row(T('Blue'), partBoxes(a, '?', 'a')) + row(T('Orange'), partBoxes(b, '?', 'b', a)) }),
      rules: [rule(T('One part'), T('total ÷ (sum of the parts)'), T('25 in 2 : 3 → 25 ÷ 5 = 5')), rule(T('Each share'), T('number of parts × one part'), T('2 × 5 = 10 and 3 × 5 = 15')), rule(T('Equal ratios'), `${F.a} : ${F.b} = ${F.a}${F.c} : ${F.b}${F.c}`, '2 : 3 = 4 : 6')]
    },
    {
      id: 'unit', name: T('Find one first'), controls: [ctl('n', T('This many things'), 1, 10, 1, 'a'), ctl('u', T('Cost of each'), 1, 12), ctl('m', T('How many you want'), 1, 12, 1, 'b')], init: { n: 2, u: 2, m: 3 }, easy: { n: 5, u: 5, m: 5 },
      view: ({ n, u, m }) => ({
        eq: T`${A(n)} {0:costs|cost} ${n * u}, so ${B(m)} {2:costs|cost} ${C(m * u)}`, say: T`${n} {0:costs|cost} ${n * u}, so one costs ${u}, and ${m} {3:costs|cost} ${m * u}.`,
        steps: [T`Divide to find one: ${n * u} ÷ ${n} = ${u}`, T`Multiply for ${m}: ${u} × ${m} = ${C(m * u)}`],
        ways: ways(
          way('bar', () => row(T`${A(n)} {0:thing|things}`, partBoxes(n, u, 'a')) + row(T('1 thing'), partBoxes(1, u, 'c', n + 1)) + row(T`${B(m)} {0:thing|things}`, partBoxes(m, u, 'b', n + 3)) + cap(T`Each box is one thing and costs ${u}. Find one box, then count as many as you want.`)),
          way('table', () => {
            const list = range(Math.max(n, m)).map(i => i + 1), cell = (i, t, on) => `<td class="an ${i === m ? on : i === n ? 'ma' : ''}" style="--i:${i * 2}">${t}</td>`, things = i => cell(i, i, 'mb'), cost = i => cell(i, i * u, 'mc');
            return `<table class="ref">${narrow ? `<tr><th>${T('Things')}</th><th>${T('Cost')}</th></tr>${list.map(i => `<tr>${things(i)}${cost(i)}</tr>`).join('')}` : `<tr><th>${T('Things')}</th>${list.map(things).join('')}</tr><tr><th>${T('Cost')}</th>${list.map(cost).join('')}</tr>`}</table>` + cap(T`Each step along adds one more thing and ${u} more to pay.`);
          }))
      }),
      ok: s => s.n > 1 && s.m > 1 && s.n !== s.m && s.u > 1,
      ask: ({ n, u, m }) => ({ q: T`${A(n)} {0:pencil costs|pencils cost} ${n * u}. How much {2:does|do} ${B(m)} {2:pencil|pencils} cost?`, a: m * u, w: [n * u + m, n * u * m, m * u + u, n * u + (m - n)], hint: row(num(n * u), partBoxes(n, '?', 'a')) + row(qm, partBoxes(m, '?', 'b', n)) }),
      rules: [rule(T('Unitary method'), T`cost of many = ${vf(T('total cost'), T('how many'))} × how many you want`, T('3 cost 12, so 7 cost 12 ÷ 3 × 7 = 28')), rule(T('Proportion'), T`if ${vf(F.a, F.b)} = ${vf(F.c, F.d)} then ${F.a} × ${F.d} = ${F.b} × ${F.c}`), rule(T('Speed'), T('speed = distance ÷ time &nbsp; distance = speed × time'), T('120 km in 2 hours is 60 km per hour'))]
    }]
};

/* ---------- powers and roots ---------- */
const SUP = n => String(n).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const powerTree = (a, n) => { const grow = k => (k === n ? { cls: 'c' } : { cls: 'a', kids: range(a).map(() => grow(k + 1)) }); return grow(0); };
const POWERS = {
  id: 'powers', name: T('Powers and roots'), sym: 'x²', group: USING, intro: T('A power multiplies a number by itself. A root undoes it.'),
  tabs: [
    {
      id: 'squares', name: T('Squares and square roots'), controls: [ctl('n', T('Side'), 1, 15, 1, 'a')], init: { n: 3 }, easy: { n: 5 }, medium: { n: 10 },
      view: ({ n }) => ({
        eq: pair(`${A(n)}² = ${C(n * n)}`, `√${C(n * n)} = ${A(n)}`), say: T`${n} squared is ${n * n}. The square root of ${n * n} is ${n}.`,
        steps: [`${n}² = ${n} × ${n} = ${C(n * n)}`, T`The square root asks: which number times itself makes ${n * n}? It is ${A(n)}.`],
        ways: ways(
          way('area', () => areaModel(n, n, n, n).replace(/aria-label="[^"]*"/, () => `aria-label="${T`Square with side ${n}, ${n * n} small {1:square|squares}`}"`) + cap(T`A square with side ${A(n)} holds ${C(n * n)} small {1:square|squares}. That is why it is called “squared”.`)),
          way('odd', () => growing(n) + cap(n > 1 ? T`Each new layer adds the next odd number: ${range(n).map(i => 2 * i + 1).join(' + ')} = ${C(n * n)}` : T('The first square is just 1.'))),
          way('rows', () => dotArray(n, n) + cap(T`${plural(n, 'row')} of ${n} {0:makes|make} ${C(n * n)}.`)))
      }),
      ok: s => s.n > 1,
      ask: ({ n }) => ({ ...(Math.random() < 0.5 ? { q: `${A(n)}² = ${qm}`, a: n * n, w: [n * 2, n * n + n, (n - 1) ** 2] } : { q: `√${C(n * n)} = ${qm}`, a: n, w: [n + 1, n - 1, n * 2] }), hint: dotArray(n, n, { bare: 1 }) }),
      rules: [rule(T('Square||a number times itself'), `${F.a}² = ${F.a} × ${F.a}`, '5² = 25'), rule(T('Square root'), `√(${F.a}²) = ${F.a}`, T`√25 = 5 &nbsp; (${F.a} is not negative)`)]
    },
    {
      id: 'cubes', name: T('Cubes'), controls: [ctl('n', T('Side'), 1, 8, 1, 'a')], init: { n: 2 }, easy: { n: 3 }, medium: { n: 5 },
      view: ({ n }) => ({
        eq: `${A(n)}³ = ${C(n ** 3)}`, say: T`${n} cubed is ${n ** 3}.`, steps: [`${n}³ = ${n} × ${n} × ${n}`, `${n} × ${n} = ${n * n}`, `${n * n} × ${n} = ${C(n ** 3)}`, T`The cube root goes back: ∛${n ** 3} = ${A(n)}`],
        ways: ways(
          way('cubes', () => iso(n, n, n) + cap(n === 1 ? T('Just one little cube.') : T`There {0:is|are} ${n} {0:layer|layers}. Each layer has ${n} × ${n} = ${n * n} little {3:cube|cubes}, so there {6:is|are} ${n} × ${n * n} = ${C(n ** 3)} altogether.`)),
          way('layers', () => layers(n, n, n) + cap(T`Take the cube apart, one layer at a time. ${fill(n, n * n).join(' + ')} = ${C(n ** 3)}`)))
      }),
      ok: (s, lv) => s.n > (lv === 'easy' ? 0 : 1),
      ask: ({ n }) => ({ q: `${A(n)}³ = ${qm}`, a: n ** 3, w: [n * 3, n * n, n ** 3 + n], hint: layers(n, n, n).replace(/<figcaption>\d+<\/figcaption>/g, '') }),
      rules: [rule(T('Cube||a number times itself three times'), `${F.a}³ = ${F.a} × ${F.a} × ${F.a}`, '3³ = 27'), rule(T('Cube root'), `∛(${F.a}³) = ${F.a}`, '∛27 = 3')]
    },
    {
      id: 'any', name: T('Any power'), controls: [ctl('a', T('Base'), 1, 10, 1, 'a'), ctl('n', T('Power'), 0, 6, 1, 'b')], init: { a: 2, n: 3 }, easy: { a: 5, n: 3 }, medium: { a: 5, n: 5 },
      view: ({ a, n }) => ({
        eq: `${A(a)}<sup>${B(n)}</sup> = ${C(num(a ** n))}`, say: T`${a} to the power ${n} is ${num(a ** n)}.`,
        steps: [n ? T`Multiply ${plural(n, 'copy', 'copies')} of ${a}: ${fill(n, A(a)).join(' × ')} = ${C(num(a ** n))}` : T`Any number except 0, to the power 0, is ${C(1)}.`, T('The big number is the <b>base</b>. The small raised one is the <b>power</b> (or index).')],
        ways: ways(
          way('bar', () => `<div class="pow">${range(n + 1).map(i => `<div class="an" style="--i:${i * 4}"><span>${a}${SUP(i)}</span><i style="width:${a === 1 ? 2 : Math.max(1, 100 * a ** i / a ** Math.max(n, 1))}%"></i><b>${num(a ** i)}</b></div>`).join('')}</div>` + cap(a > 1 ? T`Every step multiplies by ${a} again. See how fast it grows.` : T('Multiplying by 1 changes nothing, however many times you do it.'))),
          n > 0 && a ** n <= 27 && way('tree', () => tree(powerTree(a, n)) + cap(a > 1 ? T`Every branch splits into ${a}, and that happens ${plural(n, 'time')}. Count the green ends: ${C(a ** n)}.` : T('With 1, the branch never splits.'))))
      }),
      ok: s => s.a > 1 && s.n > 1 && s.a ** s.n <= 10000,
      ask: ({ a, n }) => ({ q: `${A(a)}<sup>${B(n)}</sup> = ${qm}`, a: a ** n, w: [a * n, a ** (n - 1), a ** (n + 1), a ** n + a], hint: chips(fill(n, a).flatMap((x, i) => (i ? ['×', x] : [x])), () => '') }),
      rules: [rule(T('Multiply: add powers'), '<var>a</var><sup>m</sup> × <var>a</var><sup>n</sup> = <var>a</var><sup>m + n</sup>', '2³ × 2² = 2⁵ = 32'), rule(T('Divide: subtract powers'), '<var>a</var><sup>m</sup> ÷ <var>a</var><sup>n</sup> = <var>a</var><sup>m − n</sup>', '2⁵ ÷ 2² = 2³ = 8'), rule(T('Power of a power'), '(<var>a</var><sup>m</sup>)<sup>n</sup> = <var>a</var><sup>m × n</sup>', '(2²)³ = 2⁶ = 64'), rule(T('Zero and one'), `${F.a}⁰ = 1 &nbsp; ${F.a}¹ = ${F.a}`, T`(${F.a} is not 0)`)]
    }]
};

/* ---------- averages ---------- */
const AVERAGE = {
  id: 'average', name: T('Averages'), sym: 'x̄', group: USING, intro: T('An average is one number that stands for a whole group.'),
  tabs: [{
    id: 'average', name: T('Mean, median, mode, range'), controls: range(5).map(i => ctl('v' + i, T`Tower ${i + 1}`, 0, 10, 1, 'a')), init: { v0: 2, v1: 4, v2: 4, v3: 1, v4: 4 }, easy: Object.fromEntries(range(5).map(i => ['v' + i, 5])),
    view: s => {
      const v = range(5).map(i => s['v' + i]), all = v.reduce((x, y) => x + y, 0), m = all / 5, o = [...v].sort((x, y) => x - y), cnt = x => v.filter(y => y === x).length, top = Math.max(...v.map(cnt)), mode = top === 1 ? [] : [...new Set(o.filter(x => cnt(x) === top))];
      return {
        eq: T`Mean = ${C(num(m))}`, say: [T`The mean is ${num(m)}.`, T`The median is ${o[2]}.`, mode.length ? T`The mode is ${andList(mode)}.` : T('There is no mode.'), T`The range is ${o[4] - o[0]}.`].join(' '),
        steps: [T`<b>Mean</b>: add them and divide by how many. ${v.join(' + ')} = ${all}, and ${all} ÷ 5 = ${C(num(m))}`, T`<b>Median</b>: put them in order and take the middle. ${o.map((x, i) => (i === 2 ? C(x) : x)).join(', ')}`, mode.length ? T`<b>Mode</b>: the most common. ${andList(mode.map(x => C(x)))}` : T('<b>Mode</b>: the most common. Every number appears once, so there is no mode.'), T`<b>Range</b>: biggest take away smallest. ${o[4]} − ${o[0]} = ${C(o[4] - o[0])}`],
        ways: ways(
          way('towers', () => towers(v, m) + cap(T('The green line is the mean. Move the blocks above it into the gaps below, and every tower becomes the same height.'))),
          way('level', () => towers(v, m, m) + cap(T`After sharing the blocks out fairly, every tower is ${C(num(m))} tall. That is the mean.`)),
          way('seesaw', () => seesaw(v, m) + cap(T`Put one weight at each number. The see-saw balances exactly at the mean, ${C(num(m))}.`)))
      };
    },
    ok: s => new Set(range(5).map(i => s['v' + i])).size > 2,
    ask: s => {
      const v = range(5).map(i => s['v' + i]), all = v.reduce((x, y) => x + y, 0), o = [...v].sort((x, y) => x - y), k = pick(['mean', 'median', 'range']), is = { mean: all / 5, median: o[2], range: o[4] - o[0] };
      return { q: { mean: T`Find the <b>mean</b> of ${v.join(', ')}`, median: T`Find the <b>median</b> of ${v.join(', ')}`, range: T`Find the <b>range</b> of ${v.join(', ')}` }[k], a: r6(is[k]), w: [...Object.values(is), v[2], all], hint: towers(k === 'mean' ? v : o) };
    },
    rules: [rule(T('Mean'), vf(T('sum of all the values'), T('how many values')), '(2 + 4 + 4 + 1 + 4) ÷ 5 = 3'), rule(T('Median'), T('middle value when in order'), T('With an even count, take the mean of the middle two')), rule(T('Mode'), T('value that appears most often')), rule(T('Range'), T('biggest − smallest'))]
  }]
};

/* ---------- shapes ---------- */
const r1 = x => Math.round(x * 10) / 10;
function sectors(r) {                                               // circle slices laid side by side
  const N = 16, R = 90, h = R * Math.sin(Math.PI / N), cy = R * Math.cos(Math.PI / N), W = h * (N + 1);
  return svg(W + 50, R + 44, range(N).map(i => {
    const x = 34 + h * (i + 1);
    return i % 2 === 0 ? `<path ${an(i * 2)} d="M${x} ${R + 12}L${x - h} ${R + 12 - cy}A${R} ${R} 0 0 1 ${x + h} ${R + 12 - cy}Z" fill="${HEX.c}" stroke="#fff"/>` : `<path ${an(i * 2)} d="M${x} 12L${x - h} ${12 + cy}A${R} ${R} 0 0 0 ${x + h} ${12 + cy}Z" fill="#5cc79b" stroke="#fff"/>`;
  }).join('') + label(28, 62, 'r', { at: 'end', size: 16, fill: HEX.a }) + label(34 + W / 2, R + 36, T('about π × r'), { size: 16, fill: HEX.b }), T('Circle slices rearranged into a shape like a rectangle'));
}
const unitGrid = (w, h, s) => `<path d="${range(w + 1).map(i => `M${i * s} 0V${h * s}`).join('')}${range(h + 1).map(i => `M0 ${i * s}H${w * s}`).join('')}" stroke="${HEX.line}" fill="none"/>`;
function triangle(b, h, t, s = unitSize(Math.max(b, h), b)) {
  const W = r6(b * s), H = r6(h * s);
  return svg(W + 44, H + 42, `<g transform="translate(34 8)"><rect width="${W}" height="${H}" fill="#eef4fb"/>${unitGrid(b, h, s)}<path ${an(0)} d="M0 ${H}L${t * s} 0L${W} ${H}Z" fill="${HEX.c}" opacity=".85"/><path d="M0 ${H}H${W}" stroke="${HEX.a}" stroke-width="6"/><path d="M${t * s} 0V${H}" stroke="${HEX.b}" stroke-width="5" stroke-dasharray="8 5"/>${label(W / 2, H + 26, b, { fill: HEX.a })}${label(-10, H / 2 + 6, h, { fill: HEX.b, at: 'end' })}</g>`, T`Triangle with base ${b} and height ${h}`);
}
function circle(r) {
  const s = 100 / r;
  return `<svg viewBox="-4 -4 208 208" style="width:208px" role="img" aria-label="${T`Circle with radius ${r}`}">${unitGrid(2 * r, 2 * r, s)}<circle ${an(0)} cx="100" cy="100" r="100" fill="${HEX.c}" opacity=".8"/><circle cx="100" cy="100" r="100" fill="none" stroke="${HEX.b}" stroke-width="4"/><path d="M100 100H200" stroke="${HEX.a}" stroke-width="5"/><circle cx="100" cy="100" r="4" fill="${HEX.ink}"/>${label(150, 92, `r = ${r}`, { size: 16, fill: '#fff' })}</svg>`;
}
const SHAPES = {
  id: 'shapes', name: T('Shapes'), sym: '△', group: USING, intro: T('Perimeter is the distance around. Area is the space inside. Volume is the space a solid fills.'),
  tabs: [
    {
      id: 'rectangle', name: T('Rectangle'), controls: [ctl('l', T('Length'), 1, 12, 1, 'a'), ctl('w', T('Width'), 1, 8, 1, 'b')], init: { l: 3, w: 2 }, easy: { l: 5, w: 4 },
      view: ({ l, w }) => ({
        eq: pair(T`Area = ${C(l * w)}`, T`Perimeter = ${2 * (l + w)}`), say: T`The area is ${l * w} square {0:unit|units}. The perimeter is ${2 * (l + w)} units.`,
        steps: [T`Area = ${A(l)} × ${B(w)} = ${C(l * w)} square {2:unit|units}`, T`Perimeter = 2 × (${A(l)} + ${B(w)}) = 2 × ${l + w} = ${2 * (l + w)} units`, ...(l === w ? [T('All sides are equal, so this rectangle is a square.')] : [])],
        ways: ways(
          way('area', () => unitRect(l, w) + cap(T('Count the squares inside for the area. Walk along the coloured edges for the perimeter.'))),
          way('rope', () => model([[[l, 'a', l], [w, 'b', w], [l, 'a', l], [w, 'b', w]], [[2 * (l + w), 'c', 2 * (l + w)]]]) + cap(T`Unroll the four sides into one straight rope: ${A(l)} + ${B(w)} + ${A(l)} + ${B(w)} = ${C(2 * (l + w))}. That is the perimeter.`)))
      }),
      ok: s => s.l > 1 && s.w > 1,
      ask: ({ l, w }) => { const ar = Math.random() < 0.5; return { q: ar ? T`A rectangle is ${A(l)} long and ${B(w)} wide. What is its area?` : T`A rectangle is ${A(l)} long and ${B(w)} wide. What is its perimeter?`, a: ar ? l * w : 2 * (l + w), w: [l * w, 2 * (l + w), l + w, l * w + l], hint: unitRect(l, w) }; },
      rules: [rule(T('Rectangle area'), T('length × width')), rule(T('Rectangle perimeter'), T('2 × (length + width)')), rule(T('Square||the shape'), T('area = side² &nbsp; perimeter = 4 × side'))]
    },
    {
      id: 'triangle', name: T('Triangle'), controls: [ctl('b', T('Base||of a triangle'), 1, 12, 1, 'a'), ctl('h', T('Height'), 1, 8, 1, 'b'), ctl('t', T('Slide the top point'), 0, 12)], init: { b: 4, h: 2, t: 1 }, easy: { b: 6, h: 4, t: 6 }, norm: s => { s.t = Math.min(s.t, s.b); },
      view: ({ b, h, t }) => ({
        eq: T`Area = ${C(num(b * h / 2))}`, say: T`The triangle is half of a ${b} by ${h} rectangle, so its area is ${num(b * h / 2)} square {2:unit|units}.`,
        steps: [T`Area of the box: ${A(b)} × ${B(h)} = ${b * h}`, T`Take half: ${b * h} ÷ 2 = ${C(num(b * h / 2))} square {1:unit|units}`],
        ways: ways(
          way('area', () => triangle(b, h, t) + cap(T('The dashed line cuts the box in two. The triangle fills exactly half of each side, so it is always half of the box. Slide the top point and check.'))),
          way('two', () => twoTriangles(b, h, t) + cap(T`Two of the same triangle make a shape of ${A(b)} × ${B(h)} = ${b * h}. One triangle is half of that: ${C(num(b * h / 2))}.`)))
      }),
      ok: s => s.b > 1 && s.h > 1,
      ask: ({ b, h }) => ({ q: T`A triangle has base ${A(b)} and height ${B(h)}. What is its area?`, a: b * h / 2, w: [b * h, b + h, b * h / 2 + b, 2 * (b + h)], hint: triangle(b, h, Math.floor(b / 2)) }),
      rules: [rule(T('Triangle area'), T`${frac(1, 2)} × base × height`, `${frac(1, 2)} × 8 × 5 = 20`), rule(T('Triangle perimeter'), T('add all three sides')), rule(T('Angles in a triangle'), T('always add to 180°')), rule(T('Parallelogram area'), T('base × height')), rule(T('Trapezium area'), T`${frac(1, 2)} × (${F.a} + ${F.b}) × height`, T`${F.a} and ${F.b} are the parallel sides`)]
    },
    {
      id: 'circle', name: T('Circle'), controls: [ctl('r', T('Radius'), 1, 10, 1, 'a')], init: { r: 2 }, easy: { r: 5 },
      view: ({ r }) => {
        const S = num(r1(Math.PI * r * r)), L = num(r1(2 * Math.PI * r)), d = 2 * r;
        return {
          eq: pair(T`Area ≈ ${C(S)}`, T`Around ≈ ${B(L)}`), say: T`A circle with radius ${r} has an area of about ${S} square units. The distance around is about ${L} units.`,
          steps: [T`Diameter = 2 × ${r} = ${d}`, T`Circumference = 2 × π × ${r} ≈ ${B(L)}`, T`Area = π × ${r}² = π × ${r * r} ≈ ${C(S)}`, T('π (say “pie”) is about 3.14159. It never ends and never repeats.')],
          ways: ways(
            way('area', () => circle(r) + cap(T`The radius is ${A(r)}. About ${C(S)} little squares fit inside the circle.`)),
            way('slices', () => sectors(r) + cap(T('Cut the circle into thin slices and fit them together. They make almost a rectangle: π × r long and r tall. So the area is π × r × r.'))),
            way('rope', () => model([[[Math.PI * d, 'b', T('around')]], [...fill(3, [d, 'a', d]), [(Math.PI - 3) * d, 'c', '']]]) + cap(T`A rope around the circle is as long as 3 diameters and a little bit more. That number, 3 and a bit, is π.`)))
        };
      },
      ok: s => s.r > 1,
      ask: ({ r }) => { const ar = Math.random() < 0.5, x = r1(Math.PI * r * r), y = r1(2 * Math.PI * r); return { q: ar ? T`A circle has radius ${A(r)}. Roughly what is its area?` : T`A circle has radius ${A(r)}. Roughly what is its circumference?`, a: ar ? x : y, w: [x, y, r1(Math.PI * r), r1(4 * Math.PI * r * r), r * r], hint: circle(r) }; },
      rules: [rule(T('Diameter'), '<var>d</var> = 2 × <var>r</var>', T`${'<var>r</var>'} is the radius`), rule(T('Circumference'), '2 × π × <var>r</var> = π × <var>d</var>'), rule(T('Circle area'), 'π × <var>r</var>²', T`π ≈ 3.14 or ${frac(22, 7)}`)]
    },
    {
      id: 'box', name: T('Box||a solid shape'), controls: [ctl('l', T('Length'), 1, 8, 1, 'a'), ctl('w', T('Width'), 1, 8, 1, 'b'), ctl('h', T('Height'), 1, 8)], init: { l: 2, w: 2, h: 2 }, easy: { l: 4, w: 3, h: 3 },
      view: ({ l, w, h }) => {
        const V = l * w * h, S = 2 * (l * w + w * h + l * h);
        return {
          eq: T`Volume = ${C(V)}`, say: T`The volume is ${V} cubic {0:unit|units}.`, steps: [T`Volume = ${A(l)} × ${B(w)} × ${h} = ${C(V)} cubic {3:unit|units}`, T`Surface area = 2 × (${l * w} + ${w * h} + ${l * h}) = ${S} square units`],
          ways: ways(
            way('cubes', () => iso(l, w, h) + cap(T`One layer has ${l} × ${w} = ${l * w} {2:cube|cubes}, and there ${h === 1 ? T('is 1 layer') : T`are ${h} layers`}.`)),
            way('layers', () => layers(l, w, h) + cap(T`Take the box apart, one layer at a time. ${fill(h, l * w).join(' + ')} = ${C(V)}`)))
        };
      },
      ok: s => s.l > 1 && s.w > 1 && s.h > 1,
      ask: ({ l, w, h }) => ({ q: T`A box is ${A(l)} long, ${B(w)} wide and ${h} high. What is its volume?`, a: l * w * h, w: [l + w + h, l * w, l * w * h + l * w, 2 * (l * w + w * h + l * h)], hint: layers(l, w, h).replace(/<figcaption>\d+<\/figcaption>/g, '') }),
      rules: [rule(T('Box volume'), T('length × width × height')), rule(T('Box surface area'), '2 × (<var>l</var><var>w</var> + <var>w</var><var>h</var> + <var>l</var><var>h</var>)', T`${'<var>l</var>'} is the length, ${'<var>w</var>'} the width, ${'<var>h</var>'} the height`), rule(T('Cube||the shape'), T('volume = side³ &nbsp; surface area = 6 × side²'))]
    }]
};
