/* Slideshows for the four operations. Small numbers use things you can count. Bigger ones use blocks and columns. */
'use strict';

/* what to say for every column, from the right: [words, columns finished, trades shown] */
function columnSteps(x, y, p, minus) {
  const L = Math.max(String(minus ? x : x + y).length, p + 1), [X, Y] = [x, y].map(v => digitsOf(v, L, p)), out = [];
  let c = 0;
  range(L).map(k => L - 1 - k).forEach((i, k) => {
    const name = PLACES[3 + p - k][0], u = +X[i], v = +Y[i];
    if (!minus) {
      const s = u + v + c, only = X[i] === '' && Y[i] === '';
      out.push([(only ? T`${name}: just the 1 we carried.` : `${name}: ${u} + ${v}${c ? ' + 1' : ''} = ${s}.`) + (s > 9 && i ? ' ' + T`Write ${s % 10} and carry 1.` : ''), k + 1, k + 1]);
      c = s > 9 ? 1 : 0;
      return;
    }
    const now = u - c, short = now < v;
    if (short) out.push([now < 0 ? T`${name}: 0 was asked for 1, so it borrows from the left too. Now it is ${now + 10}.` : T`${name}: ${now} is less than ${v}. Borrow 1 from the left. Now it is ${now + 10}.`, k, k + 1]);
    const t = short ? now + 10 : now;
    out.push([`${name}: ${t} − ${v} = ${t - v}.`, k + 1, k + 1]);
    c = short ? 1 : 0;
  });
  return out;
}

/* ---------- adding with blocks: ten of one kind are traded for one of the next ---------- */
function addMat(a, b, { one = false, ten = false } = {}) {
  const [x, y] = [hto(a), hto(b)], m = mat(a + b > 99 ? 0 : 1), take = (k, at) => [...range(x[k]).map(i => ['a' + k + i, at(i, 0), 'a']), ...range(y[k]).map(i => ['b' + k + i, at(i, 1), 'b'])];
  const flats = take(0, m.flat), rods = take(1, m.rod), ones = take(2, m.one), [fx, fy] = m.flat(2, 0);
  const moved = one ? ones.splice(0, 10) : [], full = ten ? rods.splice(0, 10) : [], last = ten && full.length < 10;     // the carried ten can be the tenth ten
  return m.draw([
    ...flats.map(([id, p, c]) => [id, p, 10, 10, c]), ...rods.map(([id, p, c]) => [id, p, 1, 10, c]), ...ones.map(([id, p, c]) => [id, p, 1, 1, c]),
    ...full.map(([id, , c], j) => [id, [fx + j * m.u, fy], 1, 10, c, { i: j }]),
    ...moved.map(([id, , c], j) => [id, last ? [fx + 9 * m.u, fy + j * m.u] : m.carry(j), 1, 1, c, { i: j }])]);
}
function addBig(a, b) {
  const [x, y] = [hto(a), hto(b)], t = a + b, o = x[2] + y[2], co = o > 9, n = x[1] + y[1] + (co ? 1 : 0), cn = n > 9, ask = askOp(num(a), '+', num(b)), done = eq(num(a), '+', num(b), num(t));
  const s = (say, trades, columns, sum = ask) => [say, duo(addMat(a, b, trades), colAdd(a, b, 0, columns)), sum];
  return [
    s(T('Build both numbers. Ones go under ones, and tens go under tens.'), {}, 0),
    s(T`Add the ones: ${x[2]} + ${y[2]} = ${o}.`, {}, co ? 0 : 1),
    ...(co ? [s(T('10 ones make 1 ten. Move it to the tens. That is the small 1 on top.'), { one: true }, 1)] : []),
    s(T`Add the tens: ${x[1]} + ${y[1]}${co ? ' + 1' : ''} = ${n}.`, { one: co }, cn ? 1 : 2, t < 100 ? done : ask),
    ...(cn ? [s(T('10 tens make 1 hundred. Move it to the hundreds.'), { one: co, ten: true }, x[0] || y[0] ? 2 : 3, x[0] || y[0] ? ask : done)] : []),
    ...(x[0] || y[0] ? [s(T`Add the hundreds: ${x[0]} + ${y[0]}${cn ? ' + 1' : ''} = ${x[0] + y[0] + (cn ? 1 : 0)}.`, { one: co, ten: cn }, 3, done)] : [])];
}

/* ---------- taking away with blocks: a ten is opened when there are not enough ones ---------- */
function subMat(a, b, { flat = false, rod = false, gone = [0, 0, 0] } = {}) {
  const x = hto(a), y = hto(b), needOne = x[2] < y[2], opensFlat = x[1] - (needOne ? 1 : 0) < y[1], m = mat(a > 99 ? 0 : 1), out = [];
  const flats = range(x[0]).map(i => ({ id: 'f' + i, at: m.flat(i) })), rods = range(x[1]).map(i => ({ id: 't' + i, at: m.rod(i) })), ones = range(x[2]).map(i => ({ id: 'o' + i, at: m.one(i) }));
  const openFlat = opensFlat ? flats.pop() : null, slot = m.flat(x[0] - 1);
  /* the hundred that will be opened is ten tens from the start, so they can move apart */
  const parts = openFlat ? range(10).map(j => ({ id: 'F' + j, at: flat ? m.rod(x[1] + j) : [slot[0] + j * m.u, slot[1]], i: j })) : [];
  const openRod = needOne ? (x[1] ? rods.pop() : parts.pop()) : null;
  const bits = openRod ? range(10).map(j => ({ id: 'T' + j, at: rod ? m.one(x[2] + j) : [openRod.at[0], openRod.at[1] + j * m.u], i: j })) : [];
  if (flat) rods.push(...parts);
  if (rod) ones.push(...bits);
  const put = (list, n, w, h) => list.forEach((p, i) => out.push([p.id, p.at, w, h, i >= list.length - n ? 'b' : 'a', { i: p.i, gone: i >= list.length - n }]));
  put(flats, gone[0], 10, 10); put(rods, gone[1], 1, 10); put(ones, gone[2], 1, 1);
  if (!flat) put(parts, 0, 1, 10);
  if (!rod) put(bits, 0, 1, 1);
  return m.draw(out);
}
function subBig(a, b) {
  const x = hto(a), y = hto(b), t = a - b, ask = askOp(num(a), '−', num(b)), done = eq(num(a), '−', num(b), num(t)), out = [], st = { flat: false, rod: false, gone: [0, 0, 0] };
  const s = (say, columns, trades, sum = ask) => out.push([say, duo(subMat(a, b, st), colSub(a, b, 0, columns, trades)), sum]);
  const last = a > 99 ? 0 : 1;
  s(T`Build ${num(a)}. We take away ${num(b)}, starting with the ones.`, 0, 0);
  let [h, n, o] = x;
  if (o < y[2]) {
    s(T`Ones: we have ${o} and need to take ${y[2]}. There are not enough.`, 0, 0);
    if (!n) { st.flat = true; h--; n = 10; s(T('There are no tens to open. So open 1 hundred first. It gives 10 tens.'), 0, 0); }
    st.rod = true; n--; o += 10;
    s(T`Open 1 ten. It gives 10 ones. Now there are ${o} ones.`, 0, 1);
  }
  st.gone = [0, 0, y[2]];
  s(T`Take ${plural(y[2], 'one')} away: ${o} − ${y[2]} = ${o - y[2]}.`, 1, 1);
  if (n < y[1]) {
    s(T`Tens: we have ${n} and need to take ${y[1]}. There are not enough.`, 1, 1);
    st.flat = true; h--; n += 10;
    s(T`Open 1 hundred. It gives 10 tens. Now there are ${n} tens.`, 1, 2);
  }
  st.gone = [0, y[1], y[2]];
  s(T`Take ${plural(y[1], 'ten')} away: ${n} − ${y[1]} = ${n - y[1]}.`, last ? 9 : 2, 2, last ? done : ask);
  if (!last) { st.gone = y; s(T`Take ${plural(y[0], 'hundred')} away: ${h} − ${y[0]} = ${h - y[0]}.`, 9, 3, done); }
  out.push([T`Check by adding: ${C(num(t))} + ${B(num(b))} = ${A(num(a))}`, duo('', colAdd(t, b)), `${C(num(t))} + ${B(num(b))} = ${A(num(a))}`]);
  return out;
}

/* ---------- negative numbers ---------- */
/* one line for the whole lesson, with room for two rows of hops */
const zeroLine = (ends, hops, at) => numberLine(Math.min(-10, ...ends), Math.max(10, ...ends), hops, at, { lanes: 2 });
/* + counters on top, − counters below, lined up in pairs; the pairs cancel */
function counterRows(p, n, gone) {
  const most = Math.max(p, n, 1), g = Math.min(44, (SW() - 16) / most), x = i => SW() / 2 + (i - (most - 1) / 2) * g, z = gone ? Math.min(p, n) : 0;
  return scene(150, range(z).map(i => `<rect x="${r6(x(i) - g * 0.47)}" y="${r6(75 - g * 1.05)}" width="${r6(g * 0.94)}" height="${r6(g * 2.1)}" rx="${r6(g * 0.45)}" fill="none" stroke="${HEX.line}" stroke-width="2.5" stroke-dasharray="6 4"/>`),
    group('p', range(p).map(i => [x(i), 75 - g * 0.52]), asSign(1, g), i => ({ gone: i < z })), group('n', range(n).map(i => [x(i), 75 + g * 0.52]), asSign(-1, g), i => ({ gone: i < z })));
}
const cancelWords = (p, n, t) => (Math.min(p, n) ? T`A + and a − together make zero. Cross out ${plural(Math.min(p, n), 'pair')}. What is left is ${C(num(t))}.` : T`All the counters have the same sign, so count them all: ${C(num(t))}.`);

/* ---------- decimals ---------- */
const stripWords = () => [T('This big square is 1 whole. It is cut into 10 strips. One strip is 0.1.'), hundredGrid(fill(10, 'c')), `${C('0.1')} = ${C(frac(1, 10))}`];
const smallWords = () => [T('The big square is 1 whole. A strip is 0.1. One small square is 0.01.'), hundredGrid(fill(1, 'c')), `${C('0.01')} = ${C(frac(1, 100))}`];

/* ---------- fractions: bars whose pieces can slide ---------- */
/* rows: [{ wholes, cells: [[id, colour, gone]], cut }], cut = parts each whole is shown cut into. room = rows to leave space for */
function pieceBars(m, rows, wholes, room = rows.length) {
  const W = SW(), gap = 10, one = (W - 24 - (wholes - 1) * gap) / wholes, w = one / m, h = 46, step = 64, X = i => 12 + Math.floor(i / m) * (one + gap) + (i % m + 0.5) * w;
  return scene(room * step + 4, rows.map((r, k) => {
    const y = 6 + k * step;
    return [
      range(r.wholes || 1).map(j => `<rect x="${r6(12 + j * (one + gap))}" y="${y}" width="${r6(one)}" height="${h}" fill="#fff"/>`),
      (r.cells || []).map(([id, c, gone], i) => tok(id, [X(i), y + h / 2], `<rect x="${r6(-w / 2)}" y="${-h / 2}" width="${r6(w)}" height="${h}" fill="${HEX[c]}"${gone ? '' : ` stroke="${HEX[c]}"`}/>`, { gone, i })),
      range(r.wholes || 1).map(j => `<rect x="${r6(12 + j * (one + gap))}" y="${y}" width="${r6(one)}" height="${h}" fill="none" stroke="${HEX.ink}" stroke-width="2.5"/>` + (r.cut > 1 ? `<path d="${range(r.cut - 1).map(i => `M${r6(12 + j * (one + gap) + (i + 1) * one / r.cut)} ${y}v${h}`).join('')}" stroke="${HEX.ink}" stroke-width="1.6"/>` : ''))];
  }));
}
function fractionSlides(s, plus) {
  const k = samePieces(s, plus ? '+' : '−'), { m, x, y, t } = k, a = A(frac(s.an, s.ad)), b = B(frac(s.bn, s.bd)), same = s.ad === s.bd, op = plus ? '+' : '−', ask = `${a} ${op} ${b} = ${qm}`, simple = simplest(t, m), wholes = plus && t > m ? 2 : 1;
  const ca = range(x).map(i => ['a' + i, 'a']), cb = range(y).map(i => ['b' + i, 'b']), sizes = `${A(frac(x, m))} ${op} ${B(frac(y, m))}`;
  const pair = (cut1, cut2) => pieceBars(m, [{ cells: ca, cut: cut1 }, { cells: cb, cut: cut2 }], wholes, plus ? 3 : 2);
  const cut = same ? [] : [[T('The pieces are different sizes, so we cannot count them together yet.'), pair(s.ad, s.bd), ask], [T`Cut both bars into ${m} equal pieces. Now every piece is the same size.`, pair(m, m), `${sizes} = ${qm}`]];
  if (plus) return [
    [T`A chocolate bar is cut into ${plural(s.ad, 'equal piece')}. You have ${A(s.an)}.`, pieceBars(m, [{ cells: ca, cut: s.ad }], wholes, 3), a],
    [T`Another bar is cut into ${plural(s.bd, 'equal piece')}. You get ${B(s.bn)} from it.`, pair(s.ad, s.bd), ask],
    ...cut,
    [T('Slide them together into one bar.'), pieceBars(m, [{ cut: m }, { cut: m }, { wholes, cells: [...ca, ...cb], cut: m }], wholes), `${sizes} = ${qm}`],
    [T`Count the pieces: ${C(t)}. The pieces did not change size, so the bottom number stays ${m}.`, pieceBars(m, [{ wholes, cells: [...ca, ...cb], cut: m }], wholes), `${sizes} = ${C(frac(t, m))}`],
    ...(simple.includes(' = ') ? [[t === m ? T('That is 1 whole bar.') : t > m ? T('That is more than 1 whole bar.') : T('You can write the same amount with smaller numbers.'), pieceBars(m, [{ wholes, cells: [...ca, ...cb], cut: m }], wholes), simple]] : [])];
  return [
    [T`A chocolate bar is cut into ${plural(s.ad, 'equal piece')}. You have ${A(s.an)}.`, pieceBars(m, [{ cells: ca, cut: s.ad }], 1), a],
    [T`You eat this much: ${b} of a bar. How much is left?`, pair(s.ad, s.bd), ask],
    ...cut,
    [T`Take ${B(plural(y, 'piece'))} away from ${A(x)}.`, pieceBars(m, [{ cells: ca.map(([id, c], i) => [id, c, i >= t]), cut: m }, { cells: cb, cut: m }], 1), `${sizes} = ${qm}`],
    [T`Count what is left: ${C(t)}. The bottom number stays ${m}.`, pieceBars(m, [{ cells: ca.slice(0, t).map(([id]) => [id, 'c']), cut: m }], 1), `${sizes} = ${C(frac(t, m))}`],
    ...(simple.includes(' = ') ? [[T('You can write the same amount with smaller numbers.'), pieceBars(m, [{ cells: ca.slice(0, t).map(([id]) => [id, 'c']), cut: m }], 1), simple]] : [])];
}

Object.assign(SLIDES, {
  'add/whole': {
    key: T('Adding means putting together. Start at the bigger number and count on.'),
    show: ({ a, b }) => {
      const t = a + b, p = Math.max(a, b), q = Math.min(a, b), first = a >= b ? 'a' : 'b', other = a >= b ? 'b' : 'a', ask = askOp(a, '+', b), done = eq(a, '+', b, t);
      if (t > 20 || q > 10) return addBig(a, b);
      const W = SW(), [pa, pb] = sides(a, b), room = tenRoom(t > 10 ? 2 : 1), full = 10 - p, top = t <= 10 ? 10 : 20;
      const together = [room.box, group(first, range(p).map(room.at), asDot(first, room.s)), group(other, range(q).map(i => room.at(p + i)), asDot(other, room.s))], write = (from, to, i0 = 0) => range(to - from).map(i => { const [x, y] = room.at(from + i); return tag(x, y + 6, from + i + 1, i0 + i * 5, { size: 17, fill: '#fff' }); });
      return [
        [T`You have ${A(theThings(a))}.`, scene(TALL, group('a', spots(a, [0, 0, W, TALL], { most: pa.gap }), asThing('a', pa.gap))), A(a)],
        [T`You get ${B(b)} more. How many now?`, scene(TALL, group('a', pa, asThing('a', pa.gap)), label(W / 2, TALL / 2 + 12, '+', { size: 36 }), group('b', pb, asThing('b', pb.gap))), ask],
        ...(t > 10
          ? [[T`Fill one ten frame first: ${p} and ${full} make 10.`, scene(TALL, together), `${p} + ${full} = 10`], [T`10 and ${t - 10} more make ${C(t)}.`, scene(TALL, together, write(10, t)), `10 + ${t - 10} = ${C(t)}`]]
          : [[T('Put them all together in one ten frame.'), scene(TALL, together), ask], [T`Start at the bigger number, ${p}. Count on: ${countTo(p, q)}.`, scene(TALL, together, write(p - 1, t)), done]]),
        [T`On a number line, start at ${p} and hop ${plural(q, 'step')}.`, numberLine(0, top, [{ from: 0, to: p, cls: first, label: num(p) }, ...oneByOne(p, q, other, top)], t, { lanes: 2 }), done],
        [T('Both sides weigh the same. That is what = means.'), balance({ n: t, cubes: [...fill(a, 'a'), ...fill(b, 'b')], text: [[a, 'a'], ['+', ''], [b, 'b']] }, { n: t, cubes: fill(t, 'c'), text: [[t, 'c']] }), done]];
    }
  },
  'add/integers': {
    key: T('Plus a positive goes right. Plus a negative goes left.'),
    ok: s => s.a && s.b,
    show: ({ a, b }) => {
      const t = a + b, p = Math.max(a, 0) + Math.max(b, 0), n = Math.max(-a, 0) + Math.max(-b, 0), ask = askOp(pn(a), '+', pn(b)), done = eq(pn(a), '+', pn(b), num(t)), ends = [a, t], h1 = { from: 0, to: a, cls: 'a', label: num(a) }, h2 = { from: a, to: t, cls: 'b', label: (b > 0 ? '+' : '') + num(b), lane: 1 };
      return [
        [T('Stand at zero. Right is plus and left is minus.'), zeroLine(ends, [], 0), ask],
        [T`The first number is ${A(num(a))}. Go ${stepsRight(a)}.`, zeroLine(ends, [h1], a), ask],
        [T`Now add ${B(num(b))}. Go ${stepsRight(b)}. You land on ${C(num(t))}.`, zeroLine(ends, [h1, h2], t), done],
        [T('Try it with counters. Blue is +1 and orange is −1.'), counterRows(p, n), ask],
        [cancelWords(p, n, t), counterRows(p, n, true), done]];
    }
  },
  'add/decimals': {
    key: T('Keep the points in line, then add like whole numbers.'),
    show: ({ a, b }) => {
      const x = Math.round(a * 100), y = Math.round(b * 100), t = r6(a + b), ask = askOp(num(a), '+', num(b)), done = eq(num(a), '+', num(b), num(t)), tenths = x % 10 === 0 && y % 10 === 0, both = hundredGrid([...fill(x, 'a'), ...fill(y, 'b')]);
      if (tenths) return [
        stripWords(),
        [T`Colour ${A(plural(x / 10, 'strip'))}. That is ${A(num(a))}.`, hundredGrid(fill(x, 'a')), A(num(a))],
        [T`Colour ${B(y / 10)} more. That is ${B(num(b))}.`, both, ask],
        [T`Count all the strips: ${C((x + y) / 10)}. That is ${C(num(t))}.`, both, done],
        [T('In numbers: keep the points in line, then add.'), colAdd(x / 10, y / 10, 1), done]];
      const cols = columnSteps(x, y, 2);
      return [
        smallWords(),
        [T`Colour ${A(x)} small {0:square|squares}, and then ${B(y)} more.`, both, ask],
        [T('Now with numbers. Write them with the points in line.'), duo(both, colAdd(x, y, 2, 0)), ask],
        ...cols.map(([say, k], i) => [say, duo(both, colAdd(x, y, 2, k)), i === cols.length - 1 ? done : ask])];
    }
  },
  'add/fractions': { key: T('When the pieces are the same size, just count them.'), show: s => fractionSlides(s, true) },

  'subtract/whole': {
    key: T('Taking away means some go. Count what is left.'),
    show: ({ a, b }) => {
      const t = a - b, ask = askOp(num(a), '−', num(b)), done = eq(num(a), '−', num(b), num(t));
      if (a > 20 || b > 10) return subBig(a, b);
      const W = SW(), right = narrow ? 84 : 150, look = asThing, all = spots(a, [0, 0, W - right, TALL], { across: 5, tall: 1.05 }), size = all.gap * 0.74, off = spots(b, [W - right, 0, right, TALL], { across: b > 6 ? 3 : 2, most: 38 }), top = a <= 10 ? 10 : 20;
      const stay = group('a', all.slice(0, t), look('a', size)), names = range(b).map(i => 'a' + (t + i)), back = names.map((id, i) => tok(id, all[t + i], look('a', size), { i: i * 2 })), went = names.map((id, i) => tok(id, off[i], look('b', off.gap), { i: i * 2, gone: true }));
      return [
        [T`You have ${A(theThings(a))}.`, scene(TALL, stay, back), A(a)],
        [T`You give ${B(b)} away. How many are left?`, scene(TALL, stay, went), ask],
        [T`Count what is left: ${countTo(0, t)}.`, scene(TALL, stay, went, all.slice(0, t).map(([x, y], i) => tag(x, y + size * 0.5 + 13, i + 1, i * 4, { size: 17, fill: HEX.c }))), done],
        [T`On a number line, start at ${A(a)} and hop back ${B(plural(b, 'step'))}.`, numberLine(0, top, oneByOne(a, -b, 'b', top), t, { lanes: 2, points: [{ v: a, cls: 'a', below: true }] }), done],
        [T`Check: put the ${B(b)} back and you have ${A(a)} again.`, scene(TALL, stay, back), `${C(t)} + ${B(b)} = ${A(a)}`]];
    }
  },
  'subtract/integers': {
    key: T('Keep the first number, change − to +, and flip the second number.'),
    ok: s => s.a && s.b,
    show: ({ a, b }) => {
      const o = r6(-b), t = a - b, p = Math.max(a, 0) + Math.max(o, 0), n = Math.max(-a, 0) + Math.max(-o, 0), ask = askOp(pn(a), '−', pn(b)), done = eq(pn(a), '−', pn(b), num(t)), ends = [a, t], h1 = { from: 0, to: a, cls: 'a', label: num(a) }, h2 = { from: a, to: t, cls: 'b', label: (o > 0 ? '+' : '') + num(o), lane: 1 }, flipped = `${A(pn(a))} + ${B(pn(o))}`;
      return [
        [T('Stand at zero. Right is plus and left is minus.'), zeroLine(ends, [], 0), ask],
        [T`The first number is ${A(num(a))}. Go ${stepsRight(a)}.`, zeroLine(ends, [h1], a), ask],
        [b > 0 ? T`Taking away ${B(num(b))} means going ${stepsRight(o)}. You land on ${C(num(t))}.` : T`Taking away ${B(num(b))} is the opposite of adding it. So go ${stepsRight(o)}. You land on ${C(num(t))}.`, zeroLine(ends, [h1, h2], t), done],
        [T('Quick way: keep, change, flip.'), pattern([`${A(pn(a))} − ${B(pn(b))}`, flipped, `= ${C(num(t))}`], 1), `${flipped} = ${C(num(t))}`],
        [cancelWords(p, n, t), counterRows(p, n, true), done]];
    }
  },
  'subtract/decimals': {
    key: T('Keep the points in line, then take away like whole numbers.'),
    show: ({ a, b }) => {
      const x = Math.round(a * 100), y = Math.round(b * 100), t = r6(a - b), ask = askOp(num(a), '−', num(b)), done = eq(num(a), '−', num(b), num(t)), tenths = x % 10 === 0 && y % 10 === 0, start = hundredGrid(fill(x, 'a')), cut = hundredGrid([...fill(x - y, 'a'), ...fill(y, 'x')]), left = hundredGrid([...fill(x - y, 'c'), ...fill(y, 'x')]);
      if (tenths) return [
        stripWords(),
        [T`Colour ${A(plural(x / 10, 'strip'))}. That is ${A(num(a))}.`, start, A(num(a))],
        [T`Cross out ${B(y / 10)}. That is ${B(num(b))}.`, cut, ask],
        [T`Count what is left: ${C((x - y) / 10)}. That is ${C(num(t))}.`, left, done],
        [T('In numbers: keep the points in line, then take away.'), colSub(x / 10, y / 10, 1), done]];
      const cols = columnSteps(x, y, 2, true);
      return [
        smallWords(),
        [T`Colour ${A(x)} small {0:square|squares}, then cross out ${B(y)}.`, cut, ask],
        [T('Now with numbers. Write them with the points in line.'), duo(left, colSub(x, y, 2, 0, 0)), ask],
        ...cols.map(([say, k, tr], i) => [say, duo(left, colSub(x, y, 2, k, tr)), i === cols.length - 1 ? done : ask])];
    }
  },
  'subtract/fractions': { key: T('When the pieces are the same size, just take some away.'), show: s => fractionSlides(s, false) },

  'multiply/whole': {
    key: T('× means groups of. Every group has the same number.'),
    ok: s => s.a > 1 && s.b > 1,
    show: ({ a, b }) => {
      const t = a * b, ask = askOp(num(a), '×', num(b)), done = eq(num(a), '×', num(b), num(t));
      if (a > 12 || b > 12) {
        const bx = boxMethod(a, b), split = [a, b].filter(v => v > 10 && v % 10).map(v => `${v} = ${v - v % 10} + ${v % 10}`);
        return [
          [split.length ? T`${A(a)} × ${B(b)} is too big for one go. Split it: ${andList(split)}.` : T`Both numbers are easy ones, so one box is enough.`, boxMethod(a, b, 0).html, ask],
          ...bx.parts.map(([x, y, p], i) => [T`Fill box ${i + 1}: ${x} × ${y} = ${num(p)}.`, boxMethod(a, b, i + 1).html, ask]),
          [bx.parts.length > 1 ? T`Add the boxes: ${bx.parts.map(p => num(p[2])).join(' + ')} = ${C(num(t))}.` : T`So the product is ${C(num(t))}`, bx.html, done],
          [T('The same thing in columns:'), colMul(a, b), done]];
      }
      const look = cubesOr(t), d = dishes(a, b), r = rowRoom(a, b, TALL, 60), turned = rowRoom(b, a), id = (i, j) => `g${i}-${j}`, each = f => range(a).map(i => range(b).map(j => f(i, j))), rows = each((i, j) => tok(id(i, j), r.at(i, j), look('c', r.s))), top = niceTop(t);
      return [
        [T`One plate has ${B(theThings(b))}.`, scene(TALL, dishes(1, b).plates, range(b).map(j => tok(id(0, j), dishes(1, b).at(0, j), look('c', dishes(1, b).s)))), B(b)],
        [T`Here {0:is|are} ${A(plural(a, 'plate'))}. Every plate has the same.`, scene(TALL, d.plates, each((i, j) => tok(id(i, j), d.at(i, j), look('c', d.s)))), a <= 6 ? `${fill(a, B(b)).join(' + ')} = ${qm}` : ask],
        [T`Make each plate into a row. ${A(plural(a, 'row'))} of ${B(b)} is written ${A(a)} × ${B(b)}.`, scene(TALL, rows), ask],
        [T`Count in ${b}s, one row at a time: ${inSteps(b, a)}.`, scene(TALL, rows, range(a).map(i => { const [x, y] = r.at(i, b - 1); return tag(x + r.s / 2 + 24, y + 6, b * (i + 1), i * 5, { size: Math.min(19, r.s * 0.85), fill: i === a - 1 ? HEX.c : HEX.ink }); })), done],
        ...(a === b ? [] : [[T`Turn it on its side: ${B(plural(b, 'row'))} of ${A(a)}. It is still ${C(t)}.`, scene(TALL, each((i, j) => tok(id(i, j), turned.at(j, i), look('c', turned.s)))), `${B(b)} × ${A(a)} = ${C(num(t))}`]]),
        [T`On a number line: ${A(plural(a, 'jump'))} of ${B(b)}.`, numberLine(0, top, jumps(a, b), t, { unit: t > 50 && narrow ? 5 : 1, lanes: 2 }), done]];
    }
  },
  'multiply/integers': {
    key: T('Same signs give a positive answer. Different signs give a negative answer.'),
    ok: s => s.a && s.b && (s.a < 0 || s.b < 0),
    show: ({ a, b }) => {
      const t = r6(a * b), z = Math.abs(a), y = Math.abs(b), ask = askOp(pn(a), '×', pn(b)), done = eq(pn(a), '×', pn(b), num(t)), step = a < 0 ? r6(-b) : b, hops = range(z).map(i => ({ from: step * i, to: step * (i + 1), cls: 'b', label: num(step), i: i * 5 }));
      const line = (list, at) => { const k = Math.max(5, Math.ceil(Math.abs(t) / 5)); return numberLine(Math.min(t, -k), Math.max(t, k), list, at, { lanes: 2 }); }, rowOf = i => `${A(num(i))} × ${B(pn(b))} = ${C(num(i * b))}`, down = to => range(3 - to).map(i => rowOf(2 - i));
      const signs = [t > 0 ? T('The signs are the same, so the answer is positive.') : T('The signs are different, so the answer is negative.'), signTable(a, b), done];
      return a > 0 ? [
        [T`${A(a)} × ${B(pn(b))} means ${plural(a, 'jump')} of ${B(num(b))}. Start at zero.`, line([], 0), ask],
        [T`The first jump goes ${stepsRight(b)}.`, line(hops.slice(0, 1), b), ask],
        ...(a > 1 ? [[T`After ${plural(a, 'jump')} you land on ${C(num(t))}.`, line(hops, t), done]] : []),
        signs
      ] : [
        [T`What can ${A(num(a))} jumps mean? Start with jumps we know.`, pattern(down(0), -1), ask],
        [b > 0 ? T`Each line down, the answer goes down by ${y}. Keep going past zero.` : T`Each line down, the answer goes up by ${y}. Keep going past zero.`, pattern(down(a), 2 - a), done],
        [T('So a minus on the number of jumps means: turn round and jump the other way.'), line(hops, t), done],
        signs];
    }
  },
  'multiply/decimals': {
    key: T('Multiply without the points. Then count the digits after both points.'),
    show: ({ a, b }) => {
      const x = Math.round(a * 10), y = Math.round(b * 10), t = r6(a * b), ask = askOp(num(a), '×', num(b)), done = eq(num(a), '×', num(b), num(t)), pic = o => areaModel(x, 10, y, 10, o);
      return [
        [T('The thick square is 1 whole. It has 100 small squares, so each one is 0.01.'), pic({ across: 0, down: 0 }), ask],
        [T`Go ${A(num(a))} across. That is ${A(plural(x, 'column'))}.`, pic({ down: 0 }), ask],
        [T`Go ${B(num(b))} down. That is ${B(plural(y, 'row'))}.`, pic(), ask],
        [T`They cross on ${C(x * y)} small {0:square|squares}. That is ${C(num(t))}.`, pic(), done],
        [T`Quick way: ${x} × ${y} = ${num(x * y)}. Then put 2 digits after the point.`, pattern([`${A(x)} × ${B(y)} = ${C(num(x * y))}`, `${A(num(a))} × ${B(num(b))} = ${C((x * y / 100).toFixed(2))}`], 1), done]];
    }
  },
  'multiply/fractions': {
    key: T('Top × top, bottom × bottom.'),
    show: s => {
      const n = s.an * s.bn, d = s.ad * s.bd, a = A(frac(s.an, s.ad)), b = B(frac(s.bn, s.bd)), ask = `${a} × ${b} = ${qm}`, pic = o => areaModel(s.an, s.ad, s.bn, s.bd, o);
      return [
        [T`${a} × ${b} means ${a} of ${b}. Start with one whole square.`, pic({ cols: 1, rows: 1, across: 0, down: 0 }), ask],
        [T`Cut it into ${plural(s.ad, 'column')} and colour ${A(s.an)}.`, pic({ rows: 1, down: 0 }), ask],
        [T`Cut it into ${plural(s.bd, 'row')} too, and colour ${B(s.bn)}.`, pic(), ask],
        [T`The green part has both colours. It is ${C(n)} out of ${plural(d, 'piece')}.`, pic(), `${a} × ${b} = ${C(frac(n, d))}`],
        [T('Quick way: multiply the tops, then multiply the bottoms.'), pic(), `${vf(`${s.an} × ${s.bn}`, `${s.ad} × ${s.bd}`)} = ${simplest(n, d)}`]];
    }
  },

  'divide/whole': {
    key: T('Dividing means sharing so that everyone gets the same.'),
    show: ({ a, b }) => {
      const q = Math.floor(a / b), r = a % b, ask = askOp(num(a), '÷', num(b)), done = eq(num(a), '÷', num(b), num(q)) + (r ? ` <span class="rem-t">${T`remainder ${r}`}</span>` : ''), check = r ? `${C(q)} × ${B(b)} + ${r} = ${A(num(a))}` : `${C(q)} × ${B(b)} = ${A(num(a))}`;
      if (q > 9) {
        const T1 = Math.floor(a / 10), k1 = Math.floor(T1 / b), left = T1 - k1 * b, o = a % 10, now = left * 10 + o, k2 = Math.floor(now / b), pic = (n, k) => duo(`<div class="plates">${range(b).map(() => `<div class="plate">${n ? blocks(hto(n), 'c', { u: 5 }) : ''}</div>`).join('')}</div>`, longDivision(a, b, 0, k));
        return [
          [T`Share ${A(num(a))} between ${B(b)}. Share the big pieces first: the tens.`, pic(0, 0), ask],
          [T`${T1} {0:ten|tens} shared by ${b} gives ${k1} each.` + ' ' + (left ? T`${left} left over.` : T('Nothing is left over.')), pic(k1 * 10, 1), ask],
          [left ? T`Swap the ${plural(left, 'ten')} for ${left * 10} ones. Bring down the ${o}. That makes ${now}.` : T`Bring down the ones: ${o}.`, pic(k1 * 10, 1), ask],
          [T`${now} {0:one|ones} shared by ${b} gives ${k2} each.` + ' ' + (r ? T`${r} left over.` : T('Nothing is left over.')), pic(q, 2), done],
          [T('Check: multiply back.'), pic(q, 2), check]];
      }
      const look = cubesOr(a), H = 252, across = a > 60 ? 20 : narrow || a <= 10 ? 10 : 15, pile = spots(a, [0, 0, SW(), 92], { across, most: 50 }), d = dishes(b, q + (r ? 1 : 0), 100, H - 100);
      const put = n => range(a).map(i => { const on = i < n; return tok('s' + i, on ? d.at(i % b, Math.floor(i / b)) : pile[i], look(i >= q * b ? 'b' : on ? 'c' : 'a', on ? Math.min(d.s, 40) : pile.gap), on ? { i: n === b ? i : i - b } : {}); });
      return [
        [T`Here {0:is|are} ${A(theThings(a))}.`, scene(H, put(0)), A(num(a))],
        [T`Share them between ${B(plural(b, 'plate'))}. Every plate must get the same.`, scene(H, d.plates, put(0)), ask],
        [T('Give one to each plate.'), scene(H, d.plates, put(b)), ask],
        ...(q > 1 ? [[r ? T('Keep going until there are not enough for another round.') : T('Keep going until they are all gone.'), scene(H, d.plates, put(q * b)), ask]] : []),
        [r ? T`Every plate has ${C(q)}. ${B(r)} left over. We call that the remainder.` : T`Every plate has ${C(q)}.`, scene(H, d.plates, put(q * b), range(b).map(g => { const [x, y] = d.mid(g); return d.t < 90 ? badge(Math.min(SW() - 13, x + d.w * 0.4), y - d.t * 0.12, q, g * 2, 'c', 0.62) : badge(x, Math.min(H - 17, y + d.t * 0.46), q, g * 2, 'c'); })), done],
        [T('Check: multiply back.'), scene(H, d.plates, put(q * b)), check]];
    }
  },
  'divide/integers': {
    key: T('Divide the sizes. Same signs give plus, different signs give minus.'),
    ok: s => s.a && (s.a < 0 || s.b < 0) && Math.abs(s.b) > 1,
    show: ({ a, b }) => {
      const q = r6(a / b), m = Math.abs(b), k = Math.abs(q), d = a < 0 ? -m : m, ask = askOp(pn(a), '÷', pn(b)), done = eq(pn(a), '÷', pn(b), num(q));
      return [
        [T`This asks: which number times ${B(num(b))} makes ${A(num(a))}?`, bond([num(a), 'a'], ['?', 'c'], [num(b), 'b'], '×'), ask],
        [T`Forget the signs first: ${Math.abs(a)} ÷ ${m} = ${k}.`, lineFor(a, range(k).map(i => ({ from: d * i, to: d * (i + 1), cls: 'b', label: k <= 7 ? num(d) : '', i: i * 4 }))), ask],
        [q > 0 ? T('The signs are the same, so the answer is positive.') : T('The signs are different, so the answer is negative.'), signTable(a, b), done],
        [T('Check: multiply back.'), bond([num(a), 'a'], [num(q), 'c'], [num(b), 'b'], '×'), `${C(pn(q))} × ${B(pn(b))} = ${A(num(a))}`]];
    }
  },
  'divide/decimals': {
    key: T('Make the second number whole first: multiply both by 10.'),
    ok: s => s.b !== 1 && s.a > s.b && isExact(s.a / s.b) && s.a / s.b < 13,
    show: ({ a, b }) => {
      const x = Math.round(a * 10), y = Math.round(b * 10), full = Math.floor(x / y), left = x % y, v = rounded(x / y), places = [0, 1, 2].find(k => (x * 10 ** k) % y === 0) ?? 2, top = Math.max(1, Math.ceil(a)), ask = askOp(num(a), '÷', num(b)), done = eq(num(a), '÷', num(b), v.text, v.sign), cut = n => ruler(range(n).map(i => [b, i % 2 ? 'c' : 'b']), top);
      return [
        [T`Here is a ribbon ${A(num(a))} long.`, ruler([[a, 'a']], top), A(num(a))],
        [T`Cut it into pieces ${B(num(b))} long. This is the first piece.`, cut(1), ask],
        [left ? T`${C(plural(full, 'whole piece'))} {0:fits|fit}, and a bit is left over.` : T`${C(plural(full, 'piece'))} {0:fits|fit} exactly.`, cut(full), left ? ask : done],
        [T('Easier: multiply both numbers by 10. The answer does not change.'), pattern([`${A(num(a))} ÷ ${B(num(b))}`, `${A(x)} ÷ ${B(y)}`], 1), `${A(x)} ÷ ${B(y)} ${left ? `= ${qm}` : `= ${C(full)}`}`],
        ...(left ? [[T('Now divide as usual.'), longDivision(x, y, places), done]] : [])];
    }
  },
  'divide/fractions': {
    key: T('Keep the first, change ÷ to ×, flip the second.'),
    show: s => {
      const m = lcm(s.ad, s.bd), x = s.an * m / s.ad, y = s.bn * m / s.bd, full = Math.floor(x / y), left = x % y, a = A(frac(s.an, s.ad)), b = B(frac(s.bn, s.bd)), n = s.an * s.bd, d = s.ad * s.bn, ask = `${a} ÷ ${b} = ${qm}`, done = eq(frac(s.an, s.ad), '÷', frac(s.bn, s.bd), mixed(n, d));
      const ca = range(x).map(i => ['a' + i, 'a']), cb = range(y).map(i => ['b' + i, 'b']), W = SW(), per = narrow ? 2 : 4, groups = Math.ceil(x / y), rows = Math.ceil(groups / per), w = Math.min(56, (W - 20 - (per - 1) * 16) / per / y), h = 52, gx = g => (W - (Math.min(per, groups) * y * w + (Math.min(per, groups) - 1) * 16)) / 2 + (g % per) * (y * w + 16), gy = g => 6 + Math.floor(g / per) * 66;
      const sets = scene(rows * 66 + 6, range(groups).map(g => `<rect x="${r6(gx(g))}" y="${gy(g)}" width="${r6(y * w)}" height="${h}" fill="#fff" stroke="${HEX.ink}" stroke-width="2.5"/>`), range(x).map(i => { const g = Math.floor(i / y); return tok('a' + i, [gx(g) + (i % y + 0.5) * w, gy(g) + h / 2], asTile(g < full ? 'c' : 'b', w, h), { i }); }));
      return [
        [T`${a} ÷ ${b} asks: how many times does ${b} fit into ${a}?`, pieceBars(m, [{ cells: ca, cut: s.ad }, { cells: cb, cut: s.bd }], 1), ask],
        ...(s.ad === m && s.bd === m ? [] : [[T`Cut both into ${m} equal pieces, so they match.`, pieceBars(m, [{ cells: ca, cut: m }, { cells: cb, cut: m }], 1), ask]]),
        [T`We have ${A(plural(x, 'piece'))}. One group needs ${B(y)}.`, pieceBars(m, [{ cells: ca, cut: m }, { cells: cb, cut: m }], 1), ask],
        [left ? full ? T`Make groups of ${B(y)}. We get ${C(plural(full, 'full group'))} and ${frac(left, y)} of a group.` : T`There is only enough for ${C(frac(left, y))} of a group.` : T`Make groups of ${B(y)}. We get ${C(plural(full, 'group'))}.`, sets, done],
        [T('Quick way: keep, change, flip.'), sets, `${a} × ${B(frac(s.bd, s.bn))} = ${simplest(n, d)}`]];
    }
  }
});
