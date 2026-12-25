/* Slideshows for Kinds of numbers: place value, negative numbers, decimals, fractions, percent, factors. */
'use strict';

/* a number on a place table. Each digit is a piece, so it can slide to a new column. fills = places to fill with 0 */
function digitTable(digits, cols, fills = []) {
  const W = SW(), w = Math.min(84, (W - 8) / cols.length), left = (W - w * cols.length) / 2, X = p => left + (cols.indexOf(p) + 0.5) * w, point = cols.indexOf(0);
  return scene(150, cols.map(p => `<rect x="${r6(X(p) - w / 2)}" y="34" width="${r6(w)}" height="84" fill="#fff" stroke="${HEX.line}" stroke-width="2"/>${label(X(p), 24, placeLabel(p), { size: w > 60 ? 15 : 12, bold: 600 })}`),
    point < cols.length - 1 ? `<circle cx="${r6(X(0) + w / 2)}" cy="106" r="6" fill="${HEX.ink}"/>` : '',
    fills.map((p, i) => tag(X(p), 94, 0, 3 + i * 3, { size: 46, fill: '#8391ad' })), digits.map(([d, p], i) => tok('d' + i, [X(p), 94], label(0, 0, d, { size: 46, fill: HEX.a }))));
}
const digitsWithPlaces = v => { const [w, f = ''] = String(r6(v)).split('.'); return [...(w === '0' ? [] : [...w].map((d, i) => [+d, w.length - 1 - i])), ...[...f].map((d, i) => [+d, -(i + 1)])]; };

/* n little cubes: loose, or with every ten stacked into a long block */
function cubesToTens(n, packed) {
  const tens = Math.floor(n / 10), u = narrow ? 14 : 20, loose = scattered(n, TALL), wide = tens * u * 1.8, start = SW() / 2 - (wide + 5 * u) / 2, y0 = (TALL - 10 * u) / 2 + u / 2;
  return scene(TALL, range(n).map(i => { const t = Math.floor(i / 10), at = !packed ? loose[i] : t < tens ? [start + t * u * 1.8 + u / 2, y0 + (i % 10) * u] : [start + wide + u + (i % 10 % 3) * u * 1.6, y0 + Math.floor((i % 10) / 3) * u * 1.6]; return tok('c' + i, at, asTile('c', u), packed ? { i: t } : {}); }));
}
/* n squares set out in rows; the last row can be short */
const squaresIn = (n, r, c = Math.ceil(n / r)) => { const s = Math.min(38, (SW() - 12) / c, 190 / r); return scene(200, range(n).map(i => tok('q' + i, [SW() / 2 + (i % c - (c - 1) / 2) * s, 100 + (Math.floor(i / c) - (r - 1) / 2) * s], asTile('c', s)))); };
const roti = '#f0c987';
const onLine = (lo, hi, unit, a, o = {}) => numberLine(lo, hi, o.hops || [], o.at, { unit, step: unit, lanes: 1, points: a === undefined ? [] : [{ v: a, cls: 'a', below: true }] });

Object.assign(SLIDES, {
  'place-value/digits': {
    key: T('Where a digit sits tells you what it is worth.'),
    show: s => {
      const v = placeVal(s), on = PK.map((k, i) => [s[k], PLACES[i][1], i]).filter(x => x[0]), parts = on.map(([d, p]) => num(d * p)).join(' + ') || '0', cards = sum(on.map(([d, p, i], j) => `<span class="an nc p${i}" style="--i:${j * 5}">${num(d * p)}</span>`).join(plus));
      if (v < 100 && Number.isInteger(v)) return [
        [T`Here are ${C(v)} small cubes. That is hard to see.`, cubesToTens(v, false), qm],
        [T('Stack every 10 cubes into one long block.'), cubesToTens(v, true), qm],
        [T`Now it is easy: ${plural(s.p1, 'ten')} and ${plural(s.p0, 'one')}.`, cubesToTens(v, true), parts],
        [T`Write ${s.p1} in the tens place and ${s.p0} in the ones place.`, placeTable(s), `${parts} = ${C(v)}`]];
      return [
        [T`This is ${C(num(v))}. Every digit has its own place.`, placeTable(s, false), C(num(v))],
        [T('Each place is worth 10 times the place on its right.'), placeTable(s), C(num(v))],
        [T('Pull the number apart, one card for each digit.'), cards, parts],
        [T('Push the cards together and you have the number again.'), placeTable(s), `${parts} = ${C(num(v))}`]];
    }
  },
  'place-value/shift': {
    key: T('× 10 slides every digit one place left. ÷ 10 slides them one place right.'),
    show: ({ a, k }) => {
      const v = r6(a * 10 ** k), n = Math.abs(k), t = num(10 ** n), op = k > 0 ? '×' : '÷', from = digitsWithPlaces(a), to = from.map(([d, p]) => [d, p + k]), used = to.map(x => x[1]), hi = Math.max(1, from[0][1], to[0][1]), lo = Math.min(0, from[from.length - 1][1], to[to.length - 1][1]), cols = range(hi - lo + 1).map(i => hi - i);
      const fills = range(Math.max(0, Math.max(...used)) - Math.min(0, Math.min(...used)) + 1).map(i => Math.max(0, Math.max(...used)) - i).filter(p => !used.includes(p) && (p >= 0 || p > Math.min(...used)) && (p === 0 || p < Math.max(0, Math.max(...used)))), ask = askOp(num(a), op, t), done = eq(num(a), op, t, num(v));
      return [
        [T`Put ${A(num(a))} on the place table.`, digitTable(from, cols), A(num(a))],
        [k > 0 ? T`× ${t} makes it ${t} times bigger. Slide every digit ${plural(n, 'place')} to the left.` : T`÷ ${t} makes it ${t} times smaller. Slide every digit ${plural(n, 'place')} to the right.`, digitTable(to, cols), ask],
        ...(fills.length ? [[T('Fill the empty places with 0, so every digit keeps its place.'), digitTable(to, cols, fills), done]] : []),
        [lo < 0 ? T`The answer is ${C(num(v))}. The point never moved. The digits did.` : T`The answer is ${C(num(v))}. Every digit moved ${plural(n, 'place')}.`, digitTable(to, cols, fills), done]];
    }
  },
  'place-value/rounding': {
    key: T('Halfway or more goes up. Less than halfway goes down.'),
    ok: s => s.a % s.k !== 0,
    show: ({ a, k }) => {
      const lo = Math.floor(a / k) * k, hi = lo + k, mid = lo + k / 2, v = Math.floor(a / k + 0.5) * k, u = k / 10, ask = `${A(num(a))} ≈ ${qm}`, done = `${A(num(a))} ≈ ${C(num(v))}`;
      return [
        [k === 10 ? T`Which ten is ${A(num(a))} closer to?` : T`Which hundred is ${A(num(a))} closer to?`, onLine(lo, hi, u, a, { at: a }), ask],
        [T`It is between ${num(lo)} and ${num(hi)}. Halfway is ${num(mid)}.`, numberLine(lo, hi, [], a, { unit: u, step: u, lanes: 1, points: [{ v: a, cls: 'a', below: true }, { v: mid, cls: 'ink' }] }), ask],
        [a === mid ? T`${A(num(a))} is exactly halfway. We always go up to ${C(num(v))}.` : a > mid ? T`${A(num(a))} is past halfway, so it goes up to ${C(num(v))}.` : T`${A(num(a))} is not halfway yet, so it goes down to ${C(num(v))}.`, onLine(lo, hi, u, a, { hops: [{ from: a, to: v, cls: 'b', label: v > a ? T('up') : T('down') }], at: v }), done],
        [T('Think of a hill. The ball rolls down the nearer side.'), hill(a, lo, hi, v), done]];
    }
  },

  'integers/zero': {
    key: T('Right of zero is plus. Left of zero is minus.'),
    ok: s => s.n !== 0,
    show: ({ n }) => {
      const z = Math.abs(n), o = r6(-n), h = (to, cls) => ({ from: 0, to, cls, label: z >= (narrow ? 6 : 4) ? plural(z, 'step') : num(z) }), line = (hops, at) => numberLine(-10, 10, hops, at, { lanes: 1 });
      return [
        [T('Zero sits in the middle. Stand there first.'), line([], 0), '0'],
        [n > 0 ? T`Walk ${plural(z, 'step')} to the right. You are at ${A(num(n))}, above zero.` : T`Walk ${plural(z, 'step')} to the left. You are at ${A(num(n))}, below zero.`, line([h(n, 'a')], n), A(num(n))],
        [T`Now walk the same number of steps the other way. You reach ${B(num(o))}.`, line([h(n, 'a'), h(o, 'b')], o), T`${A(num(n))} and ${B(num(o))} are opposites`],
        [T`Both are ${C(plural(z, 'step'))} from zero. That distance is the absolute value.`, line([h(n, 'a'), h(o, 'b')], 0), `|${A(num(n))}| = ${C(z)}`],
        [n < 0 ? T`A thermometer has them too. ${A(num(n) + '°C')} is below freezing.` : T`A thermometer has them too. ${A(num(n) + '°C')} is above freezing.`, thermometer(n, 'a'), A(num(n) + '°C')]];
    }
  },
  'integers/compare': {
    key: T('The number further to the right is always bigger.'),
    ok: s => s.a !== s.b,
    show: ({ a, b }) => {
      const k = compare(a, b), [hi, lo] = a > b ? [A(num(a)), B(num(b))] : [B(num(b)), A(num(a))], ask = `${A(num(a))} ${qm} ${B(num(b))}`, done = `${A(num(a))} ${k.sign} ${B(num(b))}`, line = at => numberLine(-10, 10, [], at, { points: [{ v: a, cls: 'a' }, { v: b, cls: 'b' }] });
      return [
        [T`Which is bigger, ${A(num(a))} or ${B(num(b))}?`, line(), ask],
        [T('Walk along the line to the right. The numbers get bigger all the way.'), numberLine(-10, 10, [{ from: -10, to: 10, cls: 'c' }], 10, { lanes: 1 }), ask],
        [T`${hi} is further right than ${lo}, so ${hi} is bigger.`, line(), done],
        [T`${hi}°C is warmer than ${lo}°C.`, `<div class="boards">${thermometer(a, 'a')}${thermometer(b, 'b')}</div>`, done]];
    }
  },

  'decimals/meaning': {
    key: T('The first digit after the point counts tenths. The next counts hundredths.'),
    ok: s => s.x > 0 && s.x !== 1 && s.x !== 2,
    show: ({ x }) => {
      const n = Math.round(x * 100), h = n % 10, it = spelled(n), top = Math.max(1, Math.ceil(x)), done = h || x > 1 ? `${C(num(x))} = ${C(frac(n, 100))}` : `${C(num(x))} = ${C(frac(n / 10, 10))}`;
      return [
        [T('This big square is 1 whole.'), hundredGrid(fill(100, 'c')), C(1)],
        [T('Cut it into 10 strips. One strip is one tenth. We write 0.1.'), hundredGrid(fill(10, 'c')), `${C('0.1')} = ${C(frac(1, 10))}`],
        ...(h ? [[T('Cut a strip into 10 small squares. One small square is one hundredth: 0.01.'), hundredGrid(fill(1, 'c')), `${C('0.01')} = ${C(frac(1, 100))}`]] : []),
        [T`Now colour ${it}. That is ${C(num(x))}.`, hundredGrid(fill(n, 'c')), done],
        [T`${C(num(x))} has its own place on the number line.`, numberLine(0, top, [{ from: 0, to: x, cls: 'c', label: num(x) }], x, { unit: 0.1, step: top > 1 ? 0.5 : 0.1 }), done]];
    }
  },
  'decimals/compare': {
    key: T('Compare from the left, one place at a time.'),
    ok: s => s.a > 0 && s.b > 0 && s.a !== s.b,
    show: ({ a, b }) => {
      const k = compare(a, b), [p, q] = [a.toFixed(2), b.toFixed(2)], at = [0, 2, 3].find(i => p[i] !== q[i]), x = A(num(a)), y = B(num(b)), g = (v, t, c) => `<figure>${hundredGrid(fill(v * 100, c), true)}<figcaption>${t}</figcaption></figure>`, pic = `<div class="boards">${g(a, x, 'a')}${g(b, y, 'b')}</div>`, ask = `${x} ${qm} ${y}`, done = `${x} ${k.sign} ${y}`;
      const pvRow = (s, c) => `<tr>${[0, 2, 3].map(i => `<td class="${c}${i === 0 ? ' pt' : ''}${i === at ? ' here' : ''}">${s[i]}</td>`).join('')}</tr>`;
      return [
        [T`Which is bigger, ${x} or ${y}?`, `<div class="boards">${g(0, x, 'a')}${g(0, y, 'b')}</div>`, ask],
        [T('Colour both. Which big square has more colour?'), pic, ask],
        [T('Now with digits. Give both the same number of digits, then go from the left.') + ' ' + (at === 0 ? T('The ones are different.') : at === 2 ? T('The tenths are different.') : T('The hundredths are different.')), `<table class="shift big"><tr>${[1, 0.1, 0.01].map((v, i) => `<th class="${i ? '' : 'pt'}">${num(v)}</th>`).join('')}</tr>${pvRow(p, 'a')}${pvRow(q, 'b')}</table>`, ask],
        [k.say(x, y), pic, done]];
    }
  },
  'decimals/zoom': {
    key: T('Each new digit cuts the last step into 10 smaller steps.'),
    ok: s => s.x > 0.0009,
    show: ({ x }) => {
      const v = Math.round(x * 1000), [t, h, k] = [Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10];
      return [
        [T('Here is the line from 0 to 1. Every step is one tenth: 0.1.'), zoomLines(v, 1), '0.1'],
        [T`The first digit after the point is ${t}, so go to ${num(t / 10)}. Zoom in: now every step is 0.01.`, zoomLines(v, 2), num(t / 10)],
        [T`The next digit is ${h}, so go to ${num((t * 10 + h) / 100)}. Zoom in again: every step is 0.001.`, zoomLines(v, 3), k ? num((t * 10 + h) / 100) : C(num(x))],
        [T`You found ${C(num(x))}. You could zoom in like this forever.`, zoomLines(v, 3), k ? `${C(num(x))} = ${C(frac(v, 1000))}` : `${C(num(x))} = ${C(frac(v / 10, 100))}`]];
    }
  },

  'fractions/meaning': {
    key: T('The bottom says how many equal parts. The top says how many you have.'),
    ok: s => s.d > 1 && s.n > 0,
    show: ({ n, d }) => {
      const k = Math.ceil(n / d), size = k > 1 ? 130 : 190, all = k * d, plain = cutPies(fill(all, roti), d, size), taken = cutPies([...fill(n, 'c'), ...fill(all - n, roti)], d, size), f = C(frac(n, d));
      return [
        [k > 1 ? T`Here are ${k} whole rotis.` : T('Here is one whole roti.'), cutPies(fill(k, roti), 1, size), C(k)],
        [k > 1 ? T`Cut each one into ${plural(d, 'equal part')}. Equal means all the same size.` : T`Cut it into ${plural(d, 'equal part')}. Equal means all the same size.`, plain, vf(qm, d)],
        [n > d ? T`Take ${C(plural(n, 'part'))}. That is more than one whole.` : T`Take ${C(plural(n, 'part'))}.`, taken, f],
        [T`The bottom number is ${d}: how many parts make one whole. The top number is ${C(n)}: how many you took.`, taken, f],
        [T('A chocolate bar works the same way.'), frBar(fill(n, 'c'), d), f],
        [T('It is a number too, so it has a place on the number line.'), fracLine(k, [{ n, d, cls: 'c' }]), n >= d ? `${f} = ${C(mixed(n, d))}` : f]];
    }
  },
  'fractions/equal': {
    key: T('Multiply the top and the bottom by the same number. The amount stays the same.'),
    ok: s => s.k > 1 && s.n < s.d,
    show: ({ n, d, k }) => {
      const x = n * k, y = d * k, a = A(frac(n, d)), c = C(frac(x, y)), cells = range(x).map(i => ['a' + i, 'a']), one = cut => pieceBars(y, [{ cells, cut }], 1), both = pieceBars(y, [{ cells, cut: d }, { cells: range(x).map(i => ['c' + i, 'c']), cut: y }], 1);
      return [
        [T`Cut a bar into ${plural(d, 'part')} and colour ${A(n)}.`, one(d), a],
        [T`Now cut every part into ${B(k)}.`, one(y), `${a} = ${qm}`],
        [T`${C(x)} out of ${y} small parts are coloured. The length did not change.`, both, `${a} = ${c}`],
        [T`The top and the bottom were both multiplied by ${B(k)}.`, both, `${vf(`${n} × ${B(k)}`, `${d} × ${B(k)}`)} = ${c}`],
        [T`To go back, divide both by ${B(k)}. That is called simplifying.`, both, `${vf(`${x} ÷ ${B(k)}`, `${y} ÷ ${B(k)}`)} = ${a}`]];
    }
  },
  'fractions/compare': {
    key: T('Make the pieces the same size, then compare.'),
    ok: s => s.an * s.bd !== s.bn * s.ad,
    show: s => {
      const x = s.an * s.bd, y = s.bn * s.ad, m = lcm(s.ad, s.bd), k = compare(x, y), a = A(frac(s.an, s.ad)), b = B(frac(s.bn, s.bd)), ask = `${a} ${qm} ${b}`, done = `${a} ${k.sign} ${b}`;
      const empty = row(a, frBar([], s.ad)) + row(b, frBar([], s.bd)), why = s.ad === s.bd ? T('The bottoms match, so the pieces are the same size. Just compare the tops.') : s.an === s.bn ? T('The tops match. Fewer cuts make bigger pieces, so the smaller bottom is bigger.') : T`Cut both into ${m} pieces: ${A(s.an * m / s.ad)} and ${B(s.bn * m / s.bd)}. Now just compare the tops.`;
      return [
        [T`Which is bigger, ${a} or ${b}? Start with two bars of the same length.`, empty, ask],
        [T`Colour ${A(s.an)} on top and ${B(s.bn)} below. The longer colour is bigger.`, twoBars(s), ask],
        [why, s.ad === s.bd || s.an === s.bn ? twoBars(s) : row(A(frac(s.an * m / s.ad, m)), frBar(fill(s.an * m / s.ad, 'a'), m)) + row(B(frac(s.bn * m / s.bd, m)), frBar(fill(s.bn * m / s.bd, 'b'), m)), ask],
        [k.say(a, b), fracLine(1, [{ n: s.an, d: s.ad, cls: 'a', up: true }, { n: s.bn, d: s.bd, cls: 'b' }]), done]];
    }
  },

  'same-amount/convert': {
    key: T('Fraction, decimal and percent are three names for one amount.'),
    ok: s => s.p > 0 && s.p < 100,
    show: ({ p }) => [
      [T`Here are 100 small squares. Colour ${C(p)}.`, hundredGrid(fill(p, 'c')), T`${C(p)} out of 100`],
      [T`Percent means “out of 100”. So this is ${C(p + '%')}.`, hundredGrid(fill(p, 'c')), C(p + '%')],
      [T('As a fraction, put it over 100 and make it simple.'), percentPie(p), `${frac(p, 100)}${gcd(p, 100) > 1 ? ` = ${A(frText(p, 100))}` : ''}`],
      [T('As a decimal, divide by 100.'), percentBar([{ p, cls: 'c', label: p + '%' }], 1), `${p} ÷ 100 = ${B(num(p / 100))}`],
      [T('Three names, one amount.'), battery(p), `${A(frText(p, 100))} = ${B(num(p / 100))} = ${C(p + '%')}`]]
  },

  'factors/factors': {
    key: T('A factor fits exactly, with nothing left over.'),
    ok: s => s.n > 3,
    show: ({ n }) => {
      const f = factors(n), low = f.filter(x => x > 1 && x * x <= n), miss = [5, 4, 3, 2].find(x => n % x && x < n), list = f.map(x => C(x)).join(', ');
      return [
        [T`Here are ${C(plural(n, 'square'))} in one row. So 1 and ${n} are factors.`, squaresIn(n, 1), `1 × ${n} = ${C(n)}`],
        ...low.slice(0, 3).map(x => [T`Try ${plural(x, 'row')}. It fits exactly, so ${A(x)} and ${B(n / x)} are factors.`, squaresIn(n, x), `${A(x)} × ${B(n / x)} = ${C(n)}`]),
        ...(miss ? [[T`Try rows of ${miss}. The last row is too short, so ${miss} is not a factor.`, squaresIn(n, Math.ceil(n / miss), miss), `${n} ÷ ${miss} = ${Math.floor(n / miss)} <span class="rem-t">${T`remainder ${n % miss}`}</span>`]] : []),
        isPrime(n) ? [T`Only one long row works. So ${C(n)} is a prime number.`, squaresIn(n, 1), list] : [T`These are all the factors of ${C(n)}. It has ${f.length}, so it is not prime.`, rainbow(f), list]];
    }
  },
  'factors/multiples': {
    key: T('Multiples are what you say when you count in steps.'),
    ok: s => s.n > 1,
    show: ({ n }) => {
      const rows = k => { const r = rowRoom(4, n, 200); return scene(200, range(k).map(i => range(n).map(j => tok(`m${i}-${j}`, r.at(i, j), asDot('c', r.s), { i: j })))); };
      return [
        [T`Start with one row of ${n}.`, rows(1), `1 × ${n} = ${C(n)}`],
        [T`Add another row of ${n}. Now there are ${C(2 * n)}.`, rows(2), `2 × ${n} = ${C(2 * n)}`],
        [T`And another. Now there are ${C(3 * n)}.`, rows(3), `3 × ${n} = ${C(3 * n)}`],
        [T('Each jump lands on a multiple.'), numberLine(0, n * 5, jumps(5, n), n * 5, { unit: 1 }), `${inSteps(n, 5)} …`],
        [T('On the number chart they make a pattern. They never end.'), chart(i => i % n === 0), `${inSteps(n, 6)} …`]];
    }
  },
  'factors/hcf-lcm': {
    key: T('HCF: the biggest number in both factor lists. LCM: the first number in both times tables.'),
    ok: s => s.a !== s.b,
    show: ({ a, b }) => {
      const h = gcd(a, b), l = lcm(a, b), common = x => a % x === 0 && b % x === 0, one = (v, arr, hit, best) => row(v, tagList(arr, hit, best)), lists = (...rows) => `<div class="lists">${rows.join('')}</div>`, m = v => { const all = multiplesUpTo(v, l); return all.length > 10 ? [...all.slice(0, 8), l] : all; };
      return [
        [T`Find every number that divides ${A(a)} exactly.`, lists(one(A(a), factors(a))), T`Factors of ${A(a)}`],
        [T`Do the same for ${B(b)}.`, lists(one(A(a), factors(a)), one(B(b), factors(b))), T`Factors of ${B(b)}`],
        [T`Some numbers are in both lists. The biggest one is ${C(h)}.`, lists(one(A(a), factors(a), common, h), one(B(b), factors(b), common, h)), T`HCF ${C(h)}`],
        [T('Now count up in each number.'), lists(one(A(a), m(a)), one(B(b), m(b))), T('Multiples')],
        [T`The first number in both lists is ${C(num(l))}.`, lists(one(A(a), m(a), undefined, l), one(B(b), m(b), undefined, l)), T`LCM ${C(num(l))}`]];
    }
  }
});
