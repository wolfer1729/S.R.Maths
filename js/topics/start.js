/* Start here: counting, more or less, and making 10. */
'use strict';
const START = T('Start here');
const counted = (n, cls = 'c') => (n <= 20 ? things(n, cls) : tenFrames(fill(n, cls)));

const COUNT = {
  id: 'count', name: T('Counting'), sym: '123', group: START, intro: T('Touch each thing once and say a number. The last number you say is how many there are.'),
  tabs: [{
    id: 'count', name: T('How many?'), controls: [ctl('n', T('How many'), 0, 100, 1, 'c')], init: { n: 5 }, easy: { n: 10 }, medium: { n: 20 }, hard: { n: 100 }, sizes: [T('To 10'), T('To 20'), T('To 100')],
    tune: (s, lv) => { if (lv !== 'easy') s.n = lv === 'hard' ? rand(21, 100) : rand(11, 20); },
    view: ({ n }) => {
      const tens = Math.floor(n / 10), left = n % 10;
      return {
        eq: `${C(n)} <span class="word">${words(n)}</span>`,
        say: n ? T`${n}. Count them with me.` : T('Zero. There is nothing here.'),
        steps: !n ? [T('Zero means there is nothing to count.')] : [
          n <= 20 ? T`Point and count: ${countTo(0, n)}` : T`Count the full tens first: ${inSteps(10, tens)}`,
          ...(n > 20 && left ? [T`Then count on the ones: ${countTo(tens * 10, left)}`] : []),
          T`The last number is ${C(n)}, so there {1:is|are} ${C(n)}.`,
          ...(n > 10 ? [T`${C(n)} is ${plural(tens, 'ten')} and ${plural(left, 'one')}.`] : [])],
        ways: ways(
          n <= 20 && way('things', () => things(n, 'c') + cap(n > 5 ? T('Every full row has 5. That makes counting quicker.') : T('Touch each one as you count it.'))),
          n <= 10 && way('hands', () => hands(fill(n, 'c')) + cap(T('One finger for each thing.'))),
          way('frame', () => tenFrames(fill(n, 'c')) + cap(n >= 10 ? T`Each full frame is 10. Here {0:is|are} ${plural(tens, 'full frame')} and ${left} more.` : T`A full frame is 10, so ${plural(10 - n, 'place')} still empty.`)),
          n <= 50 && way('tally', () => tally(n, 'c') + cap(T('Draw one line for each thing. The 5th line goes across, so every bundle is 5.'))),
          way('line', () => numberLine(0, n <= 10 ? 10 : n <= 20 ? 20 : 100, n && n <= 20 ? oneByOne(0, n, 'c', n <= 10 ? 10 : 20) : [{ from: 0, to: n, cls: 'c' }], n, { unit: n > 20 && narrow ? 5 : 1 }) + cap(T`${C(n)} has its own place on the number line. Numbers get bigger to the right.`)),
          way('blocks', () => blocks(hto(n), 'c', { u: n < 100 ? 11 : 7 }) + cap(T('A long block is 10. A small block is 1.'))))
      };
    },
    ok: s => s.n > 0,
    ask: ({ n }) => ({ q: `${counted(n)}<p>${T('How many are there?')}</p>`, a: n, w: [n + 1, n - 1, n + 2, n + 10], hint: n <= 20 ? tenFrames(fill(n, 'c')) : blocks(hto(n), 'c') }),
    rules: [rule(T('How many?'), T('the last number you say'), T('1, 2, 3, 4, 5: there are 5')), rule(T('One more'), `${F.a} + 1`, T('The next number is always 1 more: after 5 comes 6')), rule(T('Tens and ones'), '10 + 4 = 14')]
  }]
};

const MORE = {
  id: 'more-less', name: T('More or less'), sym: '&lt; &gt;', group: START, intro: T('Match two groups one to one. The group with some left over has more.'),
  tabs: [{
    id: 'compare', name: T('Which is more?'), controls: two(99, 1), init: { a: 5, b: 3 }, easy: { a: 9, b: 9 }, medium: { a: 20, b: 20 }, tune: (s, lv) => { if (lv === 'hard') { s.a = rand(11, 99); s.b = rand(11, 99); } },
    view: ({ a, b }) => {
      const k = compare(a, b), d = Math.abs(a - b), [hi, lo] = a > b ? [A(a), B(b)] : [B(b), A(a)], big = Math.max(a, b);
      return {
        eq: `${A(a)} ${k.sign} ${B(b)}`, say: k.say(a, b),
        steps: a === b ? [T('Every one has a partner, so the two groups are equal.')] : [
          big <= 20 ? T('Give each one a partner from the other group.') : T('Look at the tens first. If they match, look at the ones.'),
          T`${hi} is ${C(d)} more than ${lo}.`, T('The sign opens its wide side to the bigger number.')],
        ways: ways(
          big <= 10 && way('things', () => match(a, b) + cap(d ? T`${C(d)} with no partner. That is how many more there are.` : T('Every one has a partner. They are equal.'))),
          big <= 20 && way('balance', () => balance({ n: a, cubes: fill(a, 'a'), text: [[a, 'a']] }, { n: b, cubes: fill(b, 'b'), text: [[b, 'b']] }) + cap(d ? T('The side with more goes down.') : T('The two sides are equal, so the scales stay level.'))),
          way('line', () => numberLine(0, big <= 10 ? 10 : big <= 20 ? 20 : 100, [], undefined, { unit: big > 20 && narrow ? 5 : 1, points: [{ v: a, cls: 'a' }, { v: b, cls: 'b' }] }) + cap(T('The number further to the right is bigger.'))),
          big > 0 && way('bar', () => model([[[a, 'a', a]], [[b, 'b', b]]], big <= 20) + cap(T('The longer bar is the bigger number.'))),
          big > 9 && way('blocks', () => row(A(a), blocks(hto(a), 'a', { u: 11 })) + row(B(b), blocks(hto(b), 'b', { u: 11 })) + cap(T('Compare the long blocks (tens) first, then the small ones.'))))
      };
    },
    ask: ({ a, b }) => ({ q: askSign(a, b), a: compare(a, b).opt, w: SIGNS, fixed: true, hint: Math.max(a, b) <= 10 ? match(a, b) : model([[[a, 'a', a]], [[b, 'b', b]]]) }),
    rules: [rule(T('Bigger than'), '7 &gt; 4', T('The wide side faces the bigger number')), rule(T('Smaller than'), '4 &lt; 7', T('The point faces the smaller number')), rule(T('Equal'), '5 = 5')]
  }]
};

const MAKE = {
  id: 'make-ten', name: T('Making 10'), sym: '10', group: START, intro: T('Pairs that make 10 are the most useful facts in maths. Learn these and adding gets easy.'),
  tabs: [{
    id: 'make', name: T('Find the partner'), controls: [ctl('w', T('Make this number'), 2, 100, 1, 'c'), ctl('a', T('We have'), 0, 100, 1, 'a')], init: { w: 10, a: 3 },
    easy: { w: [2, 10], a: 10 }, medium: { w: [10, 20], a: 20 }, hard: { w: [20, 100, 10], a: 100 },
    norm: s => { s.a = Math.min(s.a, s.w); }, tune: (s, lv) => { if (lv === 'easy' && Math.random() < 0.6) s.w = 10; },
    view: ({ w, a }) => {
      const b = w - a;
      return {
        eq: eq(a, '+', b, w), say: T`${a} needs ${b} more to make ${w}.`,
        steps: [w <= 20 || b <= 10 ? T`Start at ${A(a)} and count up to ${C(w)}.` : a % 10 ? T`Go up to the next ten first: ${10 - a % 10} more makes ${a - a % 10 + 10}. Then ${b - 10 + a % 10} more makes ${C(w)}.` : T`Count in tens from ${A(a)} to ${C(w)}.`,
          T`That is ${B(b)} more, so ${A(a)} + ${B(b)} = ${C(w)}`, T`The other way round: ${C(w)} − ${A(a)} = ${B(b)}`],
        ways: ways(
          w <= 20 && way('frame', () => tenFrames([...fill(a, 'a'), ...fill(b, 'b')]) + cap(w === 10 ? T`Blue is what we have. Orange fills the empty places: ${B(b)}.` : T`Blue is what we have. Orange is what we still need: ${B(b)}.`)),
          w <= 10 && way('hands', () => hands([...fill(a, 'a'), ...fill(b, 'b')]) + cap(w === 10 ? T`Ten fingers. Put up ${A(a)} and ${B(b)} {1:is|are} left.` : T`${A(a)} blue {0:finger|fingers} and ${B(b)} orange {1:finger|fingers} make ${C(w)}.`)),
          w <= 20 && way('things', () => sum(things(a, 'a'), '<b>+</b>', things(b, 'b', { start: a })) + cap(T`Together they make ${C(w)}.`)),
          way('bar', () => model([[[w, 'c', w]], [[a, 'a', a], [b, 'b', b]]], w <= 20) + cap(T('The two parts are exactly as long as the whole.'))),
          way('bond', () => bond([w, 'c'], [a, 'a'], [b, 'b']) + cap(T`${C(w)} is the whole. ${A(a)} and ${B(b)} are its two parts.`)),
          w <= 10 && way('pattern', () => pattern(range(w + 1).map(i => `${A(i)} + ${B(w - i)} = ${C(w)}`), a) + cap(T('One number goes up by 1 and the other goes down by 1. The total stays the same.'))))
      };
    },
    ok: s => s.a > 0 && s.a < s.w,
    ask: ({ w, a }) => ({ q: `${A(a)} + ${qm} = ${C(w)}`, a: w - a, w: [w - a + 1, w - a - 1, w - a + 2, w], hint: w <= 20 ? tenFrames(fill(a, 'a'), Math.ceil(w / 10)) : model([[[w, 'c', w]], [[a, 'a', a]]]) }),
    rules: [rule(T('Pairs that make 10'), '1 + 9 &nbsp; 2 + 8 &nbsp; 3 + 7 &nbsp; 4 + 6 &nbsp; 5 + 5'), rule(T('Find the partner'), T`${F.b} = whole − ${F.a}`, '10 − 3 = 7')]
  }]
};
