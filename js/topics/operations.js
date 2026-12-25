/* The four operations: addition, subtraction, multiplication and division, each with whole numbers,
   negative numbers, decimals and fractions. */
'use strict';
const FOUR = T('The four operations');
const tenthsOnly = (s, lv) => { if (lv === 'easy') { s.a = r6(Math.round(s.a * 10) / 10); s.b = r6(Math.round(s.b * 10) / 10); } };
const noMore = T('To go below zero, open Negative numbers.');
const plus = '<b>+</b>';

/* ---------- addition ---------- */
const ADD = {
  id: 'add', name: T('Addition'), sym: '+', group: FOUR, intro: T('Addition puts amounts together. The answer is called the sum.'),
  tabs: [
    {
      id: 'whole', name: T('Whole numbers'), controls: two(299, 1), init: { a: 3, b: 4 }, sizes: DIGITS, easy: { a: 9, b: 9 }, medium: { a: [10, 99], b: [1, 99] }, hard: { a: [100, 299], b: [10, 299] },
      view: ({ a, b }) => {
        const x = hto(a), y = hto(b), t = a + b, o = x[2] + y[2], tn = x[1] + y[1] + (o > 9 ? 1 : 0), small = t <= 20 && b <= 10, u = t < 100 ? 11 : 7, p = Math.max(a, b), q = Math.min(a, b);
        const notes = [o > 9 && T`${o} ones make 1 ten and ${plural(o - 10, 'one')}`, tn > 9 && T`${tn} tens make 1 hundred and ${plural(tn - 10, 'ten')}`].filter(Boolean);
        const built = way('blocks', () => row(A(num(a)), blocks(x, 'a', { u })) + row(B(num(b)), blocks(y, 'b', { u, start: 8 })) + row(C(num(t)), blocks(hto(t), 'c', { u, start: 20 }), 'total') +
          cap(notes.length ? T`Trade: ${notes.join(', ')}.` : T('No trading needed. Just count each kind of block.')));
        return {
          eq: eq(num(a), '+', num(b), num(t)), say: T`${num(a)} and ${num(b)} together make ${num(t)}.`,
          steps: small
            ? [T`Start with the bigger number: ${p}.`, q ? T`Count on ${q} more: ${countTo(p, q)}.` : T('Adding 0 changes nothing.'), `${A(a)} + ${B(b)} = ${C(t)}`, ...(t > 10 && p < 10 ? [T`Or make 10 first: ${p} + ${10 - p} = 10, then 10 + ${t - 10} = ${C(t)}`] : [])]
            : [T('Line up the ones, tens and hundreds.'), T('Add each column, starting from the right.'), notes.length ? T('When a column reaches 10 or more, carry 1 to the next column on the left.') : T('No column reaches 10, so there is nothing to carry.'), colAdd(a, b)],
          ways: ways(
            t <= 20 && way('things', () => sum(things(a, 'a'), plus, things(b, 'b', { start: a })) + cap(T`Count them all together. There {0:is|are} ${C(t)}.`)),
            t <= 10 && way('hands', () => hands([...fill(a, 'a'), ...fill(b, 'b')]) + cap(T`${A(plural(a, 'finger'))} and ${B(b)} more. Count the fingers that are up: ${C(t)}.`)),
            t <= 20 && way('frame', () => tenFrames([...fill(a, 'a'), ...fill(b, 'b')]) + cap(t > 10 ? T`One frame is full. That is 10, and ${t - 10} more makes ${C(t)}.` : t === 10 ? T('The frame is full, so that is 10.') : T`A full frame is 10. We have ${C(t)}.`)),
            !small && built,
            way('line', () => wholeLine(a, b) + cap(small ? T`Start at ${A(a)} and hop ${B(plural(b, 'step'))} to the right. You land on ${C(t)}.` : T`Start at ${A(num(a))}. Take the big hops first, then the small ones. You land on ${C(num(t))}.`)),
            t > 0 && way('bar', () => model([[[a, 'a', num(a)], [b, 'b', num(b)]], [[t, 'c', num(t)]]], t <= 20) + cap(T('The two parts together are exactly as long as the answer.'))),
            small && t > 9 && built,
            t > 9 && way('abacus', () => abacus(rods(x, y)) + cap(notes.length ? T('When a rod has 10 beads or more, trade 10 of them for 1 bead on the next rod to the left.') : T('Each rod is a place. Count the beads on every rod.'))),
            way('bond', () => bond([num(t), 'c'], [num(a), 'a'], [num(b), 'b']) + cap(T`Two parts, ${A(num(a))} and ${B(num(b))}, make one whole: ${C(num(t))}.`)),
            t <= 20 && way('balance', () => balance({ n: t, cubes: [...fill(a, 'a'), ...fill(b, 'b')], text: [[a, 'a'], ['+', ''], [b, 'b']] }, { n: t, cubes: fill(t, 'c'), text: [[t, 'c']] }) + cap(T`Both sides weigh the same, so ${A(a)} + ${B(b)} = ${C(t)}.`)))
        };
      },
      ok: s => s.a > 0 && s.b > 0,
      ask: ({ a, b }) => ({ q: askOp(num(a), '+', num(b)), a: a + b, w: a + b <= 20 ? [a + b - 1, a + b + 1, a + b + 2] : [a + b - 10, a + b + 10, a + b + 1], hint: a + b <= 20 ? sum(things(a, 'a'), plus, things(b, 'b', { start: a })) : row(A(num(a)), blocks(hto(a), 'a')) + row(B(num(b)), blocks(hto(b), 'b')) }),
      rules: [rule(T('Swap the order'), `${F.a} + ${F.b} = ${F.b} + ${F.a}`, '3 + 5 = 5 + 3 = 8'), rule(T('Group any way'), `(${F.a} + ${F.b}) + ${F.c} = ${F.a} + (${F.b} + ${F.c})`, '(2 + 3) + 4 = 2 + (3 + 4) = 9'), rule(T('Adding zero'), `${F.a} + 0 = ${F.a}`, '7 + 0 = 7'), rule(T('Names of the parts'), T('addend + addend = sum'))]
    },
    {
      id: 'integers', name: T('Negative numbers'), controls: two(10, 1, undefined, undefined, -10), init: { a: -2, b: 5 }, neg: true,
      view: ({ a, b }) => {
        const p = Math.max(a, 0) + Math.max(b, 0), n = Math.max(-a, 0) + Math.max(-b, 0), z = Math.min(p, n), t = a + b, x = Math.abs(a), y = Math.abs(b);
        return {
          eq: eq(pn(a), '+', pn(b), num(t)), say: T`Start at zero. Go ${stepsRight(a)}, then ${stepsRight(b)}. You land on ${num(t)}.`,
          steps: a * b >= 0
            ? [T('The signs are the same (or one number is zero), so add the sizes.'), `${x} + ${y} = ${x + y}`, T`Keep the sign: ${C(num(t))}`]
            : [T('The signs are different, so subtract the smaller size from the bigger size.'), `${Math.max(x, y)} − ${Math.min(x, y)} = ${Math.abs(x - y)}`, t === 0 ? T`The sizes are equal, so the answer is ${C(0)}` : T`Take the sign of the bigger size: ${C(num(t))}`],
          ways: ways(
            way('line', () => intHops(a, b) + cap(T('Plus a positive number goes right. Plus a negative number goes left.'))),
            way('counters', () => zeroPairs(p, n) + cap(z ? T`Each + and − pair makes zero. ${plural(z, 'pair')} cancelled, leaving ${C(num(t))}.` : T('All the counters have the same sign, so nothing cancels.'))),
            Math.abs(b) <= 14 && way('lift', () => lift(a, b) + cap(T`The lift starts at floor ${A(num(a))}, moves ${B(num(b))}, and stops at floor ${C(num(t))}. Floors below the ground are negative.`)))
        };
      },
      ok: s => s.a && s.b && (s.a < 0 || s.b < 0),
      ask: ({ a, b }) => ({ q: askOp(pn(a), '+', pn(b)), a: a + b, w: [-(a + b), a - b, b - a], hint: numberLine(-10, 10, [{ from: 0, to: a, cls: 'a', label: num(a) }]) }),
      rules: [rule(T('Same signs'), T('Add the sizes, keep the sign'), '(−3) + (−5) = −8'), rule(T('Different signs'), T('Subtract the sizes, take the sign of the bigger size'), '(−9) + 4 = −5'), rule(T('Opposites make zero'), `${F.a} + (−${F.a}) = 0`, '6 + (−6) = 0')]
    },
    {
      id: 'decimals', name: T('Decimals'), controls: two(1.5, 0.01), init: { a: 0.2, b: 0.3 }, easy: { a: [0, 0.9, 0.1], b: [0, 0.9, 0.1] }, medium: { a: 0.99, b: 0.99 }, tune: tenthsOnly,
      view: ({ a, b }) => {
        const x = Math.round(a * 100), y = Math.round(b * 100), t = r6(a + b), tenths = x % 10 === 0 && y % 10 === 0, k = v => num(tenths ? v / 10 : v), top = Math.max(1, Math.ceil(t));
        return {
          eq: eq(num(a), '+', num(b), num(t)),
          say: tenths ? T`${k(x)} {0:tenth|tenths} and ${k(y)} {1:tenth|tenths} make ${k(x + y)} {2:tenth|tenths}, which is ${num(t)}.` : T`${x} {0:hundredth|hundredths} and ${y} {1:hundredth|hundredths} make ${x + y} {2:hundredth|hundredths}, which is ${num(t)}.`,
          steps: [...(tenths ? [T`Think in tenths: ${k(x)} + ${k(y)} = ${k(x + y)}, so the answer is ${C(num(t))}.`] : []), T('Write the numbers so the <b>decimal points line up</b>.'), ...(tenths ? [] : [T('Fill any gaps on the right with zeros.')]), T('Add from the right, just like whole numbers, and keep the point in line.'), tenths ? colAdd(x / 10, y / 10, 1) : colAdd(x, y, 2)],
          ways: ways(
            way('grid', () => hundredGrid([...fill(x, 'a'), ...fill(y, 'b')]) + cap(tenths ? T`One big square is 1 whole. Each column is 0.1. ${A(k(x))} + ${B(k(y))} = ${C(k(x + y))} {2:column|columns}, which is ${C(num(t))}.` : T`One big square is 1 whole. A column is 0.1 and a small square is 0.01. ${A(x)} + ${B(y)} = ${C(x + y)} small {2:square|squares}, which is ${C(num(t))}.`)),
            way('line', () => numberLine(0, top, [{ from: 0, to: a, cls: 'a', label: num(a) }, { from: a, to: t, cls: 'b', label: '+' + num(b) }].filter(h => h.from !== h.to), t, { unit: 0.1, step: top > 1 ? 0.5 : 0.1 }) + cap(T`From 0 to 1 there are 10 small steps of 0.1. You land on ${C(num(t))}.`)),
            t > 0 && way('bar', () => model([[[a, 'a', num(a)], [b, 'b', num(b)]], [[t, 'c', num(t)]]]) + cap(T('The two parts together are exactly as long as the answer.'))),
            tenths && t > 0 && way('ruler', () => ruler([[a, 'a'], [b, 'b']], top) + cap(T`On a ruler every centimetre is cut into 10. The two strips together reach ${C(num(t))}.`)))
        };
      },
      ok: s => s.a > 0.02 && s.b > 0.02,
      ask: ({ a, b }, lv) => { const t = r6(a + b), st = lv === 'easy' ? 0.1 : 0.01; return { q: askOp(num(a), '+', num(b)), a: t, step: st, w: lv === 'easy' ? [r6(t + 0.1), r6(t - 0.1), r6(t / 10)] : [r6(t + 0.1), r6(t - 0.1), r6(t * 10)], hint: hundredGrid([...fill(a * 100, 'a'), ...fill(b * 100, 'b')]) }; },
      rules: [rule(T('Line up the points'), T('ones under ones, tenths under tenths'), '2.5 + 0.75 = 2.50 + 0.75 = 3.25'), rule(T('Extra zeros change nothing'), '0.5 = 0.50 = 0.500')]
    },
    {
      id: 'fractions', name: T('Fractions'), controls: fracCtl(), only: sameBottom, init: { an: 1, ad: 4, bn: 2, bd: 4 }, norm: (s, k, old, lv) => { if (lv === 'easy') s.bd = s.ad; proper(s); },
      view: s => { const k = samePieces(s, '+'); return { eq: eq(frac(s.an, s.ad), '+', frac(s.bn, s.bd), mixed(k.t, k.m)), ways: k.ways, steps: k.steps, say: s.ad === s.bd ? T`The pieces are the same size. ${k.x} {0:piece|pieces} and ${k.y} {1:piece|pieces} make ${k.t} {2:piece|pieces}. One whole is ${k.m} pieces.` : T`Cut both into ${k.m} equal pieces. ${k.x} {1:piece|pieces} and ${k.y} {2:piece|pieces} make ${k.t} {3:piece|pieces}. One whole is ${k.m} pieces.` }; },
      ok: s => s.an < s.ad && s.bn < s.bd,
      ask: s => { const m = lcm(s.ad, s.bd), t = s.an * m / s.ad + s.bn * m / s.bd; return { q: askOp(frac(s.an, s.ad), '+', frac(s.bn, s.bd)), a: frText(t, m), w: [frText(s.an + s.bn, s.ad + s.bd), ...fracWrong(t, m)], hint: twoBars(s) }; },
      rules: [rule(T('Same bottoms'), `${vf(F.a, F.c)} + ${vf(F.b, F.c)} = ${vf(`${F.a} + ${F.b}`, F.c)}`, `${frac(1, 5)} + ${frac(2, 5)} = ${frac(3, 5)}`), rule(T('Different bottoms'), `${vf(F.a, F.b)} + ${vf(F.c, F.d)} = ${vf(`${F.a}${F.d} + ${F.b}${F.c}`, `${F.b}${F.d}`)}`, `${frac(1, 2)} + ${frac(1, 3)} = ${frac(3, 6)} + ${frac(2, 6)} = ${frac(5, 6)}`)]
    }]
};

/* ---------- subtraction ---------- */
const SUB = {
  id: 'subtract', name: T('Subtraction'), sym: '−', group: FOUR, intro: T('Subtraction takes an amount away, or finds how far apart two numbers are. The answer is called the difference.'),
  tabs: [
    {
      id: 'whole', name: T('Whole numbers'), controls: two(399, 1, T('Start with'), T('Take away')), init: { a: 7, b: 3 }, sizes: DIGITS, easy: { a: 9, b: 9 }, medium: { a: [10, 99], b: [1, 99] }, hard: { a: [100, 399], b: [10, 399] }, note: noMore,
      norm: s => { s.b = Math.min(s.a, s.b); },
      view: ({ a, b }) => {
        const x = hto(a), y = hto(b), t = a - b, tr = borrow(x, y), traded = tr.some((v, i) => v !== x[i]), u = a < 100 ? 11 : 7, small = a <= 20 && b <= 10;
        return {
          eq: eq(num(a), '−', num(b), num(t)), say: T`Start with ${num(a)}, take away ${num(b)}, and ${num(t)} {2:is|are} left.`,
          steps: small
            ? [T`Start at ${a}.`, b ? T`Count back ${b}: ${countBack(a, b)}.` : T('Taking away 0 changes nothing.'), `${A(a)} − ${B(b)} = ${C(t)}`, T`Check by adding: ${C(t)} + ${B(b)} = ${A(a)}`]
            : [T('Line up the ones, tens and hundreds.'), T('Subtract each column, starting from the right.'), traded ? T('When the top digit is too small, borrow: take 1 from the column on the left and add 10 here.') : T('Every top digit is big enough, so there is no borrowing.'), colSub(a, b), T`Check by adding: ${C(num(t))} + ${B(num(b))} = ${A(num(a))}`],
          ways: ways(
            a <= 20 && way('things', () => things(a, 'a', { gone: b }) + cap(T`${B(b)} {0:is|are} crossed out. Count what is left: ${C(t)}.`)),
            a <= 10 && way('hands', () => hands([...fill(t, 'a'), ...fill(b, 'x')]) + cap(T`Put up ${A(plural(a, 'finger'))}, then fold down ${B(b)}. ${C(t)} still up.`)),
            a <= 20 && way('frame', () => tenFrames([...fill(t, 'a'), ...fill(b, 'x')]) + cap(T`Start with ${A(a)} {0:counter|counters} and take away ${B(b)}. ${C(t)} {2:is|are} left.`)),
            a > 9 && way('blocks', () => row(A(num(a)), blocks(x, 'a', { u })) + row(T`Take away ${B(num(b))}`, blocks(tr, 'a', { u, cross: y, start: 6 })) + row(C(num(t)), blocks(hto(t), 'c', { u, start: 26 }), 'total') +
              cap(traded ? T('Some blocks were traded: 1 ten became 10 ones, or 1 hundred became 10 tens. The amount is still the same.') : T('There are enough blocks of each kind, so no trading is needed.'))),
            way('line', () => wholeLine(a, -b) + cap(small ? T`Start at ${A(a)} and hop back ${B(plural(b, 'step'))}. You land on ${C(t)}.` : T`Start at ${A(num(a))}. Hop back the big hops first, then the small ones. You land on ${C(num(t))}.`)),
            a > 0 && way('bar', () => model([[[a, 'a', num(a)]], [[t, 'c', num(t)], [b, 'x', num(b)]]], a <= 20) + cap(T`The whole bar is ${A(num(a))}. Cut off ${B(num(b))} and ${C(num(t))} is left.`)),
            way('bond', () => bond([num(a), 'a'], [num(b), 'b'], [num(t), 'c']) + cap(T`${A(num(a))} is the whole. One part is ${B(num(b))}, so the other part is ${C(num(t))}.`)))
        };
      },
      ok: s => s.b > 0 && s.a > s.b,
      ask: ({ a, b }) => ({ q: askOp(num(a), '−', num(b)), a: a - b, w: a <= 20 ? [a - b + 1, a - b - 1, a - b + 2] : [a - b + 10, a - b - 10, a - b + 1], hint: a <= 20 ? things(a, 'a', { gone: b }) : row(A(num(a)), blocks(hto(a), 'a')) + row(T`Take away ${B(num(b))}`, blocks(hto(b), 'b')) }),
      rules: [rule(T('Names of the parts'), T('minuend − subtrahend = difference')), rule(T('Check with addition'), T`If ${F.a} − ${F.b} = ${F.c}, then ${F.c} + ${F.b} = ${F.a}`, T('9 − 4 = 5 because 5 + 4 = 9')), rule(T('Order matters'), T`${F.a} − ${F.b} is not the same as ${F.b} − ${F.a}`, T('7 − 2 = 5 but 2 − 7 = −5')), rule(T('Zero'), `${F.a} − 0 = ${F.a} &nbsp; ${F.a} − ${F.a} = 0`)]
    },
    {
      id: 'integers', name: T('Negative numbers'), controls: two(10, 1, undefined, undefined, -10), init: { a: 2, b: 5 }, neg: true,
      view: ({ a, b }) => {
        const p = Math.max(a, 0) + Math.max(-b, 0), n = Math.max(-a, 0) + Math.max(b, 0), t = a - b, o = r6(-b);
        return {
          eq: eq(pn(a), '−', pn(b), num(t)), say: T`Start at zero. Go ${stepsRight(a)}. Subtracting ${num(b)} means go ${stepsRight(o)}. You land on ${num(t)}.`,
          steps: [T('<b>Keep</b> the first number.'), T('<b>Change</b> the minus to a plus.'), T('<b>Flip</b> the sign of the second number.'), `${A(pn(a))} − ${B(pn(b))} = ${A(pn(a))} + ${B(pn(o))} = ${C(num(t))}`],
          ways: ways(
            way('line', () => intHops(a, o) + cap(T('Taking away a positive number goes left. Taking away a negative number goes right.'))),
            way('counters', () => zeroPairs(p, n) + cap(T`Taking away ${B(num(b))} is the same as adding its opposite, ${B(num(o))}. The counters show ${A(num(a))} joined with ${B(num(o))}.`)),
            Math.abs(b) <= 14 && way('lift', () => lift(a, o) + cap(b > 0 ? T`Taking away ${B(num(b))} sends the lift down. It stops at floor ${C(num(t))}.` : b < 0 ? T`Taking away ${B(num(b))} sends the lift up. It stops at floor ${C(num(t))}.` : T('Taking away 0 changes nothing.'))))
        };
      },
      ok: s => s.a && s.b && (s.a < 0 || s.b < 0 || s.b > s.a),
      ask: ({ a, b }) => ({ q: askOp(pn(a), '−', pn(b)), a: a - b, w: [a + b, b - a, -(a + b)], hint: numberLine(-10, 10, [{ from: 0, to: a, cls: 'a', label: num(a) }]) }),
      rules: [rule(T('Keep, change, flip'), `${F.a} − ${F.b} = ${F.a} + (−${F.b})`, '4 − 9 = 4 + (−9) = −5'), rule(T('Two minuses make a plus'), `${F.a} − (−${F.b}) = ${F.a} + ${F.b}`, '3 − (−5) = 3 + 5 = 8')]
    },
    {
      id: 'decimals', name: T('Decimals'), controls: two(2, 0.01, T('Start with'), T('Take away')), init: { a: 0.7, b: 0.3 }, easy: { a: [0, 0.9, 0.1], b: [0, 0.9, 0.1] }, medium: { a: 0.99, b: 0.99 }, tune: tenthsOnly, note: noMore,
      norm: s => { s.b = Math.min(s.a, s.b); },
      view: ({ a, b }) => {
        const x = Math.round(a * 100), y = Math.round(b * 100), t = r6(a - b), tenths = x % 10 === 0 && y % 10 === 0, k = v => num(tenths ? v / 10 : v), top = Math.max(1, Math.ceil(a));
        return {
          eq: eq(num(a), '−', num(b), num(t)),
          say: tenths ? T`${k(x)} {0:tenth|tenths} take away ${k(y)} {1:tenth|tenths} leaves ${k(x - y)} {2:tenth|tenths}, which is ${num(t)}.` : T`${x} {0:hundredth|hundredths} take away ${y} {1:hundredth|hundredths} leaves ${x - y} {2:hundredth|hundredths}, which is ${num(t)}.`,
          steps: [...(tenths ? [T`Think in tenths: ${k(x)} − ${k(y)} = ${k(x - y)}, so the answer is ${C(num(t))}.`] : []), T('Line up the decimal points.'), ...(tenths ? [] : [T('Fill any gaps on the right with zeros.')]), T('Subtract from the right, borrowing when you need to.'), tenths ? colSub(x / 10, y / 10, 1) : colSub(x, y, 2)],
          ways: ways(
            way('grid', () => hundredGrid([...fill(x - y, 'c'), ...fill(y, 'x')]) + cap(tenths ? T`Each column is 0.1. Start with ${A(k(x))} {0:column|columns}, cross out ${B(k(y))}, and ${C(k(x - y))} {2:is|are} left. That is ${C(num(t))}.` : T`Start with ${A(x)} small {0:square|squares}, cross out ${B(y)}, and ${C(x - y)} {2:is|are} left. That is ${C(num(t))}.`)),
            way('line', () => numberLine(0, top, b ? [{ from: a, to: t, cls: 'b', label: '−' + num(b) }] : [], t, { unit: 0.1, step: top > 1 ? 0.5 : 0.1, points: [{ v: a, cls: 'a', below: true }] }) + cap(T`Start at ${A(num(a))} and hop back ${B(num(b))}. You land on ${C(num(t))}.`)),
            a > 0 && way('bar', () => model([[[a, 'a', num(a)]], [[t, 'c', num(t)], [b, 'x', num(b)]]]) + cap(T`The whole bar is ${A(num(a))}. Cut off ${B(num(b))} and ${C(num(t))} is left.`)))
        };
      },
      ok: s => s.b > 0.02 && s.a - s.b > 0.02,
      ask: ({ a, b }, lv) => { const t = r6(a - b); return { q: askOp(num(a), '−', num(b)), a: t, step: lv === 'easy' ? 0.1 : 0.01, w: lv === 'easy' ? [r6(t + 0.1), r6(t - 0.1), r6(t / 10)] : [r6(t + 0.1), r6(t - 0.1), r6(a + b)], hint: hundredGrid([...fill((a - b) * 100, 'a'), ...fill(b * 100, 'x')]) }; },
      rules: [rule(T('Line up the points'), T('Write missing places as zeros first'), '1.2 − 0.45 = 1.20 − 0.45 = 0.75')]
    },
    {
      id: 'fractions', name: T('Fractions'), controls: fracCtl(), only: sameBottom, init: { an: 3, ad: 4, bn: 1, bd: 4 }, note: T('The second fraction stays smaller here.'),
      norm: (s, k, old, lv) => { if (lv === 'easy') s.bd = s.ad; proper(s); s.bn = Math.min(s.bn, Math.floor(s.an * s.bd / s.ad)); if (s.bn < 1) { s.bn = 1; s.bd = Math.max(s.bd, Math.min(8, s.ad)); if (s.an * s.bd < s.bn * s.ad) s.an = Math.ceil(s.ad / s.bd); } },
      view: s => { const k = samePieces(s, '−'); return { eq: eq(frac(s.an, s.ad), '−', frac(s.bn, s.bd), mixed(k.t, k.m)), ways: k.ways, steps: k.steps, say: s.ad === s.bd ? T`The pieces are the same size. ${k.x} {0:piece|pieces} take away ${k.y} {1:piece|pieces} leaves ${k.t} {2:piece|pieces} out of ${k.m}.` : T`Cut both into ${k.m} equal pieces. ${k.x} {1:piece|pieces} take away ${k.y} {2:piece|pieces} leaves ${k.t} {3:piece|pieces} out of ${k.m}.` }; },
      ok: s => s.an * s.bd > s.bn * s.ad,
      ask: s => { const m = lcm(s.ad, s.bd), t = s.an * m / s.ad - s.bn * m / s.bd; return { q: askOp(frac(s.an, s.ad), '−', frac(s.bn, s.bd)), a: frText(t, m), w: fracWrong(t, m), hint: twoBars(s) }; },
      rules: [rule(T('Same bottoms'), `${vf(F.a, F.c)} − ${vf(F.b, F.c)} = ${vf(`${F.a} − ${F.b}`, F.c)}`, `${frac(4, 5)} − ${frac(1, 5)} = ${frac(3, 5)}`), rule(T('Different bottoms'), `${vf(F.a, F.b)} − ${vf(F.c, F.d)} = ${vf(`${F.a}${F.d} − ${F.b}${F.c}`, `${F.b}${F.d}`)}`, `${frac(3, 4)} − ${frac(1, 3)} = ${frac(9, 12)} − ${frac(4, 12)} = ${frac(5, 12)}`)]
    }]
};

/* ---------- multiplication ---------- */
/* split into tens and ones; seen = how many boxes are filled in */
function boxMethod(a, b, seen = 4) {
  const cut = v => [Math.floor(v / 10) * 10, v % 10].filter(Boolean), xs = cut(a), ys = cut(b), parts = xs.flatMap(x => ys.map(y => [x, y, x * y]));
  const size = v => Math.max(v, 30);                                // small parts stay wide enough to read
  const html = `<div class="box" style="grid-template-columns:auto ${ys.map(y => size(y) + 'fr').join(' ')}"><span></span>${ys.map(y => `<b class="b">${y}</b>`).join('')}
    ${xs.map((x, i) => `<b class="a">${x}</b>${ys.map((y, j) => { const k = i * ys.length + j; return `<div class="cell k${i}${j} an" style="--i:${k * 5};min-height:${44 + size(x) * 0.9}px"><small>${x} × ${y}</small>${k < seen ? num(x * y) : '?'}</div>`; }).join('')}`).join('')}</div>`;
  return { html, parts };
}
const MUL = {
  id: 'multiply', name: T('Multiplication'), sym: '×', group: FOUR, intro: T('Multiplication is adding equal groups. The answer is called the product.'),
  tabs: [
    {
      id: 'whole', name: T('Whole numbers'), controls: [ctl('a', T('How many groups'), 1, 99, 1, 'a'), ctl('b', T('How many in each group'), 1, 99, 1, 'b')], init: { a: 2, b: 3 }, sizes: [T('1 digit'), T('Up to 12'), T('2 digits')],
      easy: { a: 9, b: 9 }, medium: { a: 12, b: 12 }, hard: { a: [10, 99], b: [2, 99] }, tune: (s, lv) => { if (lv === 'easy') { s.a = rand(2, 5); s.b = rand(2, 6); } if (lv === 'hard') s.b = rand(2, 20); },
      view: ({ a, b }) => {
        const small = a <= 12 && b <= 12, bx = boxMethod(a, b), t = a * b, big = !small && way('box', () => bx.html + cap(T('Big numbers are easier in parts. Split each number into tens and ones, multiply every pair, then add the boxes.')));
        return {
          eq: eq(num(a), '×', num(b), num(t)), say: T`${plural(a, 'group')} of ${num(b)} {0:makes|make} ${num(t)}.`,
          steps: small
            ? [T`As repeated addition: ${fill(a, B(b)).join(' + ')} = ${C(t)}`, T`Count up in ${b}s: ${range(a).map(i => (i === a - 1 ? C((i + 1) * b) : (i + 1) * b)).join(', ')}`]
            : [T('Split into tens and ones.'), ...bx.parts.map(([x, y, p]) => `${x} × ${y} = ${num(p)}`), bx.parts.length > 1 ? T`Add the parts: ${bx.parts.map(p => num(p[2])).join(' + ')} = ${C(num(t))}` : T`So the product is ${C(num(t))}`, b > 10 && b % 10 ? T`The same thing in columns: ${a} × ${b % 10}, then ${a} × ${b - b % 10}, then add.` + colMul(a, b) : T('The same thing in columns:') + colMul(a, b)],
          ways: ways(
            big,
            small && t <= 72 && way('groups', () => plates(fill(a, b)) + cap(T`${plural(a, 'plate')} with ${b} on each {0:makes|make} ${C(t)}.`)),
            small && way('rows', () => dotArray(a, b) + cap(T`${plural(a, 'row')} of ${b}. Turn it on its side and it is ${plural(b, 'row')} of ${a}: the same ${C(num(t))} {4:dot|dots}.`)),
            small && way('line', () => numberLine(0, niceTop(t), jumps(a, b), t, { unit: t > 50 && narrow ? 5 : 1 }) + cap(T`${plural(a, 'jump')} of ${b} {0:lands|land} on ${C(t)}.`)),
            small && way('bar', () => model([fill(a, [b, 'b', b]), [[t, 'c', num(t)]]], t <= 24) + cap(T`${plural(a, 'bar')} of ${b}, end to end, {0:is|are} as long as ${C(num(t))}.`)),
            small && way('area', () => unitRect(b, a, { top: 'b', side: 'a' }) + cap(T`A rectangle ${a} {0:square|squares} tall and ${b} {1:square|squares} wide holds ${C(num(t))} {2:square|squares}.`)),
            small && t <= 100 && way('chart', () => chart(i => i % b === 0 && i <= t) + cap(T`Count in ${b}s and colour each number you say. After ${a} {1:count|counts} you reach ${C(t)}.`)),
            way('sticks', () => sticks(a, b) + cap(a < 10 && b < 10 ? T`${A(a)} blue {0:line crosses|lines cross} ${B(b)} orange {1:line|lines}. Count the dots where they cross: ${C(t)}.` : T('One line for each ten and each one. Green dots are ones, black dots are tens, purple dots are hundreds. Count each colour, then add.'))))
        };
      },
      ok: s => s.a > 1 && s.b > 1,
      ask: ({ a, b }) => ({ q: askOp(num(a), '×', num(b)), a: a * b, w: [a * b + a, a * b - b, a * (b + 1) + 1, a * b + 10], hint: a <= 12 && b <= 12 ? dotArray(a, b) : boxMethod(a, b, 0).html }),
      rules: [rule(T('Swap the order'), `${F.a} × ${F.b} = ${F.b} × ${F.a}`, '3 × 5 = 5 × 3 = 15'), rule(T('Group any way'), `(${F.a} × ${F.b}) × ${F.c} = ${F.a} × (${F.b} × ${F.c})`, '(2 × 3) × 4 = 2 × (3 × 4) = 24'), rule(T('Split it up'), `${F.a} × (${F.b} + ${F.c}) = ${F.a} × ${F.b} + ${F.a} × ${F.c}`, '6 × 14 = 6 × 10 + 6 × 4 = 84'), rule(T('One and zero'), `${F.a} × 1 = ${F.a} &nbsp; ${F.a} × 0 = 0`), rule(T('Names of the parts'), T('factor × factor = product'))]
    },
    {
      id: 'integers', name: T('Negative numbers'), controls: [ctl('a', T('How many jumps'), -5, 5, 1, 'a'), ctl('b', T('Size of each jump'), -6, 6, 1, 'b')], init: { a: 2, b: -3 }, neg: true, easy: { a: [-3, 3], b: [-4, 4] },
      view: ({ a, b }) => {
        const t = r6(a * b), hi = Math.max(2, a), lo = Math.min(-2, a);
        return {
          eq: eq(pn(a), '×', pn(b), num(t)),
          say: !a || !b ? T('Anything times zero is zero.') : a > 0 ? T`Make ${plural(a, 'jump')} of ${num(b)}. You land on ${num(t)}.` : T`The first number is negative, so turn around: make ${plural(-a, 'jump')} of ${num(-b)}. You land on ${num(t)}.`,
          steps: [T`Multiply the sizes: ${Math.abs(a)} × ${Math.abs(b)} = ${Math.abs(t)}`, !a || !b ? T('Zero has no sign.') : t > 0 ? T('The signs are the same, so the answer is positive.') : T('The signs are different, so the answer is negative.'), `${A(pn(a))} × ${B(pn(b))} = ${C(num(t))}`],
          ways: ways(
            way('line', () => lineFor(t, a && b ? range(Math.abs(a)).map(i => { const d = a < 0 ? -b : b; return { from: d * i, to: d * (i + 1), cls: 'b', label: num(d), i: i * 4 }; }) : []) + cap(a < 0 ? T('A negative number of jumps means turn around and jump the other way.') : T`Start at zero and jump ${B(num(b))} each time.`)),
            way('signs', () => `<div class="side">${signTable(a, b)}<p>${T('Find the sign of the first number on the left and the second number on top. Where they meet is the sign of the answer.')}</p></div>`),
            way('pattern', () => pattern(range(hi - lo + 1).map(i => `${A(num(hi - i))} × ${B(pn(b))} = ${C(num((hi - i) * b))}`), hi - a) + cap(b < 0 ? T`Each line down, the answer goes up by ${-b}. Follow the pattern past zero.` : b > 0 ? T`Each line down, the answer goes down by ${b}. Follow the pattern past zero.` : T('Anything times zero is zero.'))))
        };
      },
      ok: s => s.a && s.b && (s.a < 0 || s.b < 0),
      ask: ({ a, b }) => ({ q: askOp(pn(a), '×', pn(b)), a: a * b, w: [-a * b, a + b, a * b + b], hint: signTable(a, b) }), rules: signRules('×')
    },
    {
      id: 'decimals', name: T('Decimals'), controls: [ctl('a', T('Across'), 0.1, 2, 0.1, 'a'), ctl('b', T('Down'), 0.1, 2, 0.1, 'b')], init: { a: 0.3, b: 0.2 }, easy: { a: 0.9, b: 0.9 }, medium: { a: 1.5, b: 0.9 },
      view: ({ a, b }) => {
        const x = Math.round(a * 10), y = Math.round(b * 10), t = r6(a * b);
        return {
          eq: eq(num(a), '×', num(b), num(t)), say: T`${num(a)} across and ${num(b)} down covers ${x * y} {2:hundredth|hundredths}, which is ${num(t)}.`,
          steps: [T`Forget the points for a moment: ${x} × ${y} = ${num(x * y)}`, T('Count the digits after both points: 1 + 1 = 2.'), T`Put 2 digits after the point in the answer: ${C((x * y / 100).toFixed(2))}${x * y % 10 ? '' : ` = ${C(num(t))}`}`],
          ways: ways(
            way('area', () => areaModel(x, 10, y, 10) + cap(T`The thick square is 1 whole, cut into 100 small squares. The green part has ${A(x)} × ${B(y)} = ${C(x * y)} small {2:square|squares}, so it is ${C(num(t))}.`)),
            way('pattern', () => pattern([`${A(x)} × ${B(y)} = ${C(num(x * y))}`, `${A(num(a))} × ${B(y)} = ${C(num(a * y))}`, `${A(num(a))} × ${B(num(b))} = ${C(num(t))}`], 2) + cap(T('Each time one number gets 10 times smaller, the answer gets 10 times smaller too.'))))
        };
      },
      ok: s => s.a !== 1 && s.b !== 1 && !(s.a === 2 && s.b === 2),
      ask: ({ a, b }) => ({ q: askOp(num(a), '×', num(b)), a: r6(a * b), step: 0.01, w: [r6(a * b * 10), r6(a * b / 10), r6(a + b)], hint: areaModel(Math.round(a * 10), 10, Math.round(b * 10), 10) }),
      rules: [rule(T('Count the decimal places'), T('places in the answer = places in both numbers added'), T('0.3 × 0.25 = 0.075 &nbsp; (1 + 2 = 3 places)')), rule(T('Smaller than 1 shrinks'), T('Multiplying by a number between 0 and 1 makes a positive number smaller'), '8 × 0.5 = 4')]
    },
    {
      id: 'fractions', name: T('Fractions'), controls: fracCtl(), init: { an: 1, ad: 2, bn: 1, bd: 3 }, norm: proper, easy: { an: 3, ad: 4, bn: 3, bd: 4 },
      view: s => {
        const n = s.an * s.bn, d = s.ad * s.bd, a = A(frac(s.an, s.ad)), b = B(frac(s.bn, s.bd));
        return {
          eq: eq(frac(s.an, s.ad), '×', frac(s.bn, s.bd), frText(n, d)), say: T`Take ${frac(s.an, s.ad)} of ${frac(s.bn, s.bd)}. That is ${n} {2:piece|pieces} out of ${d}.`,
          steps: [T`Multiply the tops: ${s.an} × ${s.bn} = ${n}`, T`Multiply the bottoms: ${s.ad} × ${s.bd} = ${d}`, simplify(n, d)],
          ways: ways(
            way('area', () => areaModel(s.an, s.ad, s.bn, s.bd) + cap(T`Shade ${a} across and ${b} down. They overlap on ${C(n)} {2:piece|pieces} out of ${d}.`)),
            way('bar', () => row(b, frBar(fill(s.bn, 'b'), s.bd)) + row(C(frac(n, d)), frBar(range(d).map(i => (i >= s.bn * s.ad ? '' : i % s.ad < s.an ? 'c' : 'b')), d)) + cap(T`Start with ${b} of a bar. Cut every piece into ${s.ad} and keep ${s.an} of each. That leaves ${C(n)} small {3:piece|pieces} out of ${d}.`)))
        };
      },
      ok: s => s.an < s.ad && s.bn < s.bd,
      ask: s => { const n = s.an * s.bn, d = s.ad * s.bd; return { q: askOp(frac(s.an, s.ad), '×', frac(s.bn, s.bd)), a: frText(n, d), w: [frText(n, s.ad + s.bd), frText(s.an * s.bd, s.ad * s.bn), ...fracWrong(n, d)], hint: areaModel(s.an, s.ad, s.bn, s.bd) }; },
      rules: [rule(T('Top × top, bottom × bottom'), `${vf(F.a, F.b)} × ${vf(F.c, F.d)} = ${vf(`${F.a} × ${F.c}`, `${F.b} × ${F.d}`)}`, `${frac(2, 3)} × ${frac(3, 4)} = ${frac(6, 12)} = ${frac(1, 2)}`), rule(T('“Of” means times'), T`${vf(F.a, F.b)} of ${F.c} = ${F.c} ÷ ${F.b} × ${F.a}`, T`${frac(3, 4)} of 20 = 20 ÷ 4 × 3 = 15`)]
    }]
};

/* ---------- division ---------- */
const leftOver = r => (r ? row(T('Left over'), things(r, 'b')) : '');
const withRest = (q, r) => num(q) + (r ? ' ' + T`remainder ${r}` : '');
const DIV = {
  id: 'divide', name: T('Division'), sym: '÷', group: FOUR, intro: T('Division shares an amount equally, or counts how many groups fit. The answer is called the quotient.'),
  tabs: [
    {
      id: 'whole', name: T('Whole numbers'), controls: [ctl('a', T('Things to share'), 1, 144, 1, 'a'), ctl('b', T('Number of groups'), 1, 12, 1, 'b')], init: { a: 6, b: 2 }, easy: { a: 20, b: 5 }, medium: { a: 81, b: 9 },
      tune: (s, lv) => { if (lv === 'easy') { s.b = rand(2, 5); s.a = s.b * rand(2, Math.floor(20 / s.b)); } if (lv === 'medium' && Math.random() < 0.6) s.a = s.b * rand(2, 9); },
      view: ({ a, b }) => {
        const q = Math.floor(a / b), r = a % b, long = q > 9, shared = way('share', () => plates(fill(b, q), { order: (g, i) => i * b + g }) + leftOver(r) + cap(r ? T`Everyone gets ${C(q)}. There {1:is|are} ${B(r)} left, which is not enough for another round.` : T('Everything is shared fairly, with nothing left over.')));
        return {
          eq: eq(num(a), '÷', num(b), num(q)) + (r ? ` <span class="rem-t">${T`remainder ${r}`}</span>` : ''),
          say: r ? T`Share ${num(a)} between ${plural(b, 'group')}. Each group gets ${num(q)}, with ${r} left over.` : T`Share ${num(a)} between ${plural(b, 'group')}. Each group gets ${num(q)}.`,
          steps: long
            ? [T('Go one digit at a time from the left: <b>divide, multiply, subtract, bring down</b>.'), longDivision(a, b), r ? T`Check: ${C(q)} × ${B(b)} + ${r} = ${A(num(a))}` : T`Check: ${C(q)} × ${B(b)} = ${A(num(a))}`, ...(r ? [T`As a decimal: ${a} ÷ ${b} ${eqv(a / b)}`] : [])]
            : [T`Give one to each of the ${plural(b, 'group')}, again and again, until they run out.`, q ? T`Or count up in ${b}s: ${inSteps(b, q)}. That is ${C(plural(q, 'count'))}.` : T`${a} is less than ${b}, so nobody gets a whole one.`, r ? T`Check: ${C(q)} × ${B(b)} + ${r} = ${A(num(a))}` : T`Check: ${C(q)} × ${B(b)} = ${A(num(a))}`],
          ways: ways(
            shared,
            q > 0 && q <= 12 && a <= 72 && way('groups', () => plates(fill(q, b)) + leftOver(r) + cap(r ? T`Put ${B(b)} in each group. You can fill ${C(plural(q, 'group'))}, with ${r} left over.` : T`Put ${B(b)} in each group. You can fill ${C(plural(q, 'group'))}.`)),
            q > 0 && q <= 20 && way('line', () => numberLine(0, niceTop(a), jumps(q, b, true, a), r, { unit: a > 50 && narrow ? 5 : 1 }) + cap(r ? T`Start at ${A(a)} and jump back ${B(b)} at a time. You can make ${C(plural(q, 'jump'))} before you are stuck at ${r}.` : T`Start at ${A(a)} and jump back ${B(b)} at a time. It takes ${C(plural(q, 'jump'))} to reach zero.`)),
            way('bar', () => model([[[a, 'a', num(a)]], [...fill(b, [q, 'c', q]), [r, 'b', r]]], a <= 24) + cap(r ? T`Cut the bar into ${plural(b, 'equal part')}. Each part is ${C(q)}, with ${B(r)} left over.` : T`Cut the bar into ${plural(b, 'equal part')}. Each part is ${C(q)}.`)),
            q > 0 && way('rows', () => dotArray(b, q) + leftOver(r) + cap(r ? T`${A(a)} dots make ${plural(b, 'row')} of ${C(q)}, with ${B(r)} left over.` : T`${A(a)} {0:dot makes|dots make} ${plural(b, 'row')} of ${C(q)}.`)))
        };
      },
      ok: s => s.b > 1 && s.a > s.b,
      ask: ({ a, b }) => {
        const q = Math.floor(a / b), r = a % b;
        return { q: askOp(num(a), '÷', num(b)), a: withRest(q, r), w: [[q + 1, r], [q - 1, r], [q, (r + 1) % b], [q + 2, r], [q + 1, (r + 1) % b]].filter(x => x[0] >= 0).map(x => withRest(...x)), hint: a <= 30 ? things(a, 'a') + `<div class="plates">${range(b).map(() => '<div class="plate"></div>').join('')}</div>` : chips(range(12).map(i => (i + 1) * b), () => '') };
      },
      rules: [rule(T('Names of the parts'), T('dividend ÷ divisor = quotient')), rule(T('Check your answer'), T('dividend = divisor × quotient + remainder'), '7 = 2 × 3 + 1'), rule(T('One and itself'), `${F.a} ÷ 1 = ${F.a} &nbsp; ${F.a} ÷ ${F.a} = 1`, T`(${F.a} is not 0)`), rule(T('Zero'), `0 ÷ ${F.a} = 0`, T('You can never divide <b>by</b> 0. No answer would work.'))]
    },
    {
      id: 'integers', name: T('Negative numbers'), controls: [ctl('a', T('Number to divide'), -30, 30, 1, 'a'), ctl('b', T('Divide by'), -6, 6, 1, 'b')], init: { a: -6, b: 2 }, neg: true, easy: { a: [-9, 9], b: [-3, 3] }, medium: { a: [-20, 20], b: [-5, 5] }, norm: snapMultiple,
      view: ({ a, b }) => {
        const q = r6(a / b), d = a < 0 ? -Math.abs(b) : Math.abs(b), k = Math.abs(q), m = Math.abs(b), sign = a === 0 ? T('Zero has no sign.') : q > 0 ? T('The signs are the same, so the answer is positive.') : T('The signs are different, so the answer is negative.');
        return {
          eq: eq(pn(a), '÷', pn(b), num(q)), say: a === 0 ? T`Zero divided by ${num(b)} is zero.` : T`${plural(k, 'jump')} of size ${m} {0:reaches|reach} ${num(a)}.` + ' ' + sign,
          steps: [T`Divide the sizes: ${Math.abs(a)} ÷ ${m} = ${k}`, sign, T`Check: ${C(pn(q))} × ${B(pn(b))} = ${A(num(a))}`],
          ways: ways(
            way('line', () => lineFor(a, range(k).map(i => ({ from: d * i, to: d * (i + 1), cls: 'b', label: k <= 7 ? num(d) : '', i: i * 3 }))) + cap(a ? T`It takes ${plural(k, 'jump')} of size ${m} to reach ${A(num(a))}.` : T('We are already at zero, so no jumps are needed.'))),
            way('signs', () => `<div class="side">${signTable(a, b)}<p>${T('Find the sign of the first number on the left and the second number on top. Where they meet is the sign of the answer.')}</p></div>`),
            way('bond', () => bond([num(a), 'a'], [num(b), 'b'], [num(q), 'c'], '×') + cap(T`Which number times ${B(num(b))} makes ${A(num(a))}? It is ${C(num(q))}.`)))
        };
      },
      ok: s => s.a && (s.a < 0 || s.b < 0) && Math.abs(s.b) > 1,
      ask: ({ a, b }) => ({ q: askOp(pn(a), '÷', pn(b)), a: r6(a / b), w: [r6(-a / b), a - b, r6(a / b) + 1], hint: signTable(a, b) }), rules: signRules('÷')
    },
    {
      id: 'decimals', name: T('Decimals'), controls: [ctl('a', T('Length to cut'), 0.1, 6, 0.1, 'a'), ctl('b', T('Size of each piece'), 0.1, 2, 0.1, 'b')], init: { a: 0.6, b: 0.2 }, easy: { a: 2, b: 0.5 }, medium: { a: 4, b: 1.2 },
      tune: (s, lv) => { if (lv === 'easy') { s.b = pick([0.1, 0.2, 0.3, 0.4, 0.5]); s.a = r6(s.b * rand(2, Math.min(6, Math.floor(2 / s.b + 1e-9)))); } },
      view: ({ a, b }) => {
        const x = Math.round(a * 10), y = Math.round(b * 10), full = Math.floor(x / y), left = x % y, v = rounded(x / y), places = [0, 1, 2, 3, 4].find(k => (x * 10 ** k) % y === 0) ?? 3;
        const fits = left ? T`${C(full)} whole {0:piece fits|pieces fit}. The striped bit is ${frac(left, y)} of another piece, so the answer is ${C(mixed(x, y))}.` : T`Exactly ${C(plural(full, 'piece'))} {0:fits|fit}.`;
        return {
          eq: eq(num(a), '÷', num(b), v.text, v.sign), say: v.ends ? T`How many pieces of ${num(b)} fit into ${num(a)}? The answer is ${v.text}.` : T`How many pieces of ${num(b)} fit into ${num(a)}? The answer is about ${v.text}.`,
          steps: [T('Make the second number whole: multiply <b>both</b> numbers by 10.'), `${A(num(a))} ÷ ${B(num(b))} = ${A(x)} ÷ ${B(y)}`,
            ...(!left && full < 10 ? [`${A(x)} ÷ ${B(y)} = ${C(full)}`] : [(places ? T('Now divide as usual, adding zeros after the point to carry on:') : T('Now divide as usual:')) + longDivision(x, y, places), `${x} ÷ ${y} ${v.sign} ${C(v.text)}`, ...(v.ends ? [] : [T('The decimal never ends, so we round it to 2 places.')])])],
          ways: ways(
            way('bar', () => row(A(num(a)), '<div class="strip"><span class="f-a" style="flex:1"></span></div>') + row(T`Pieces of ${B(num(b))}`, `<div class="strip cut${full > 9 ? ' tight' : ''}">${range(full).map(i => `<span class="an f-b" style="flex:${y};--i:${i * 3}">${full <= 12 ? i + 1 : ''}</span>`).join('')}${left ? `<span class="an f-part" style="flex:${left};--i:${full * 3}"></span>` : ''}</div>`) + cap(fits)),
            full > 0 && way('line', () => numberLine(0, Math.max(1, Math.ceil(a)), jumps(full, b), r6(full * b), { unit: 0.1, step: a > 1 ? 0.5 : 0.1, points: left ? [{ v: a, cls: 'a', below: true }] : [] }) + cap(left ? T`${C(plural(full, 'jump'))} of ${B(num(b))} {0:fits|fit} before ${A(num(a))}, with a bit left over.` : T`${C(plural(full, 'jump'))} of ${B(num(b))} {0:reaches|reach} ${A(num(a))} exactly.`)),
            full > 0 && way('ruler', () => ruler(range(full).map(i => [b, i % 2 ? 'c' : 'b']), Math.max(1, Math.ceil(a))) + cap(T`Lay pieces of ${num(b)} cm along the ruler. ${C(plural(full, 'whole piece'))} {1:fits|fit} into ${A(num(a))} cm.`)))
        };
      },
      ok: s => s.b !== 1 && s.a > s.b && isExact(s.a / s.b),
      ask: ({ a, b }) => ({ q: askOp(num(a), '÷', num(b)), a: r6(a / b), step: isExact(a / b, 0) ? 1 : 0.1, w: [r6(a / b * 10), r6(a / b / 10)], hint: numberLine(0, Math.max(1, Math.ceil(a)), jumps(1, b), undefined, { unit: 0.1, step: a > 1 ? 0.5 : 0.1, points: [{ v: a, cls: 'a', below: true }] }) }),
      rules: [rule(T('Shift both points'), `${F.a} ÷ ${F.b} = (${F.a} × 10) ÷ (${F.b} × 10)`, '2.4 ÷ 0.6 = 24 ÷ 6 = 4'), rule(T('Smaller than 1 grows'), T('Dividing by a number between 0 and 1 makes a positive number bigger'), '4 ÷ 0.5 = 8')]
    },
    {
      id: 'fractions', name: T('Fractions'), controls: fracCtl(), init: { an: 1, ad: 2, bn: 1, bd: 4 }, norm: proper, easy: { an: 3, ad: 4, bn: 3, bd: 4 },
      view: s => {
        const m = lcm(s.ad, s.bd), x = s.an * m / s.ad, y = s.bn * m / s.bd, n = s.an * s.bd, d = s.ad * s.bn, full = Math.floor(x / y), left = x % y, a = A(frac(s.an, s.ad)), b = B(frac(s.bn, s.bd));
        const group = (k, len) => `<div class="grp">${range(len).map(i => `<span class="an ${i < k ? 'f-c' : ''}" style="--i:${i}"></span>`).join('')}</div>`;
        return {
          eq: eq(frac(s.an, s.ad), '÷', frac(s.bn, s.bd), mixed(n, d)), say: T`How many groups of ${frac(s.bn, s.bd)} fit into ${frac(s.an, s.ad)}? ${x} {2:piece|pieces} in groups of ${y}.`,
          steps: [T`<b>Keep</b> the first fraction: ${a}`, T('<b>Change</b> ÷ to ×'), T`<b>Flip</b> the second fraction: ${b} becomes ${B(frac(s.bd, s.bn))}`, `${a} × ${B(frac(s.bd, s.bn))} = ${simplest(n, d)}`],
          ways: ways(
            way('bar', () => row(a, frBar(fill(x, 'a'), m)) + row(b, frBar(fill(y, 'b'), m)) + row(T('Groups'), `<div class="grps">${range(full).map(() => group(y, y)).join('')}${left ? group(left, y) : ''}</div>`) +
              cap(left ? T`Cut into pieces of ${frac(1, m)}: we have ${A(x)}, and each group needs ${B(y)}. That makes ${C(mixed(x, y))} groups.` : T`Cut into pieces of ${frac(1, m)}: we have ${A(x)}, and each group needs ${B(y)}. That makes ${C(plural(full, 'group'))}.`)),
            way('line', () => fracLine(1, [{ n: s.an, d: s.ad, cls: 'a' }], range(full).map(i => ({ from: i * y / m, to: (i + 1) * y / m, d: s.bd, cls: 'b' }))) + cap(left ? T`${C(plural(full, 'whole jump'))} of ${b} {0:fits|fit} before ${a}, and then ${frac(left, y)} of a jump.` : T`${C(plural(full, 'jump'))} of ${b} {0:reaches|reach} ${a} exactly.`)))
        };
      },
      ok: s => s.an < s.ad && s.bn < s.bd,
      ask: s => { const n = s.an * s.bd, d = s.ad * s.bn; return { q: askOp(frac(s.an, s.ad), '÷', frac(s.bn, s.bd)), a: frText(n, d), w: [frText(d, n), frText(s.an * s.bn, s.ad * s.bd), ...fracWrong(n, d)], hint: twoBars(s) }; },
      rules: [rule(T('Keep, change, flip'), `${vf(F.a, F.b)} ÷ ${vf(F.c, F.d)} = ${vf(F.a, F.b)} × ${vf(F.d, F.c)}`, `${frac(1, 2)} ÷ ${frac(1, 4)} = ${frac(1, 2)} × ${frac(4, 1)} = 2`)]
    }]
};
