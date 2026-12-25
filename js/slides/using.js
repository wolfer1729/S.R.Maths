/* Slideshows for Using numbers: percentages, order of operations, ratio, powers, averages, shapes. */
'use strict';

/* ---------- averages: five towers of blocks that can move ---------- */
/* stacks[k] = the names of the blocks in tower k, bottom first; mark = tower to point at */
function blockTowers(stacks, { tint = () => 'a', mark, line, top = 9 } = {}) {
  const u = Math.min(38, 192 / top), base = 222, gap = Math.min(96, (SW() - 20) / 5), X = k => SW() / 2 + (k - 2) * gap;
  return scene(256, `<path d="M8 ${base}H${SW() - 8}" stroke="${HEX.ink}" stroke-width="3"/>`,
    stacks.map((s, k) => [s.map((id, j) => tok(id, [X(k), base - (j + 0.5) * u], asTile(tint(id, k), gap * 0.68, u), { i: j })), label(X(k), base + 24, s.length, { size: 19, fill: k === mark ? HEX.c : HEX.ink }), k === mark ? ring(X(k), base + 12 - s.length * u / 2, gap * 0.9, s.length * u + 42) : '']),
    line === undefined ? '' : `<path ${an(8)} d="M8 ${r6(base - line * u)}H${SW() - 8}" stroke="${HEX.c}" stroke-width="4" stroke-dasharray="9 6"/>`);
}

/* ---------- a floor of tiles, and a walk around its edge ---------- */
function floor(l, w, rows, edge) {
  const s = Math.min(44, (SW() - 90) / l, 184 / w), x = SW() / 2 - l * s / 2, y = 120 - w * s / 2, [X, Y] = [x + l * s, y + w * s].map(r6);
  const corners = [[x, y], [X, y], [X, Y], [x, Y], [x, y]].map(p => p.map(r6).join(','));
  return scene(240, range(rows).map(j => range(l).map(i => tok(`f${j}-${i}`, [x + (i + 0.5) * s, y + (j + 0.5) * s], `<rect x="${r6(-s / 2)}" y="${r6(-s / 2)}" width="${r6(s)}" height="${r6(s)}" fill="#bfe8d6" stroke="#fff" stroke-width="1.5"/>`, { i }))),
    `<path d="M${r6(x)} ${r6(y)}H${X}M${r6(x)} ${Y}H${X}" stroke="${HEX.a}" stroke-width="6"/><path d="M${r6(x)} ${r6(y)}V${Y}M${X} ${r6(y)}V${Y}" stroke="${HEX.b}" stroke-width="6"/>`,
    label(SW() / 2, y - 12, l, { fill: HEX.a }), label(x - 16, 126, w, { fill: HEX.b }), ...(edge ? [label(SW() / 2, Y + 24, l, { fill: HEX.a }), label(X + 16, 126, w, { fill: HEX.b }), `<g class="me walk" data-walk="${corners.join(' ')}" transform="translate(${r6(x)} ${r6(y)})"><circle r="10" fill="${HEX.c}" stroke="#fff" stroke-width="3"/></g>`] : []));
}

/* ---------- groups of blue and orange ---------- */
function mixedGroups(a, b, u, sorted) {
  const n = a + b, look = n * u <= 40 ? asThing : asDot;
  if (sorted) { const s = Math.min(40, (SW() - 20) / (Math.max(a, b) * u)), at = (k, i, m) => [SW() / 2 + (i - (m - 1) / 2) * s, k ? 160 : 76]; return scene(TALL, range(u).map(g => [range(a).map(i => tok(`a${g}-${i}`, at(0, g * a + i, a * u), look('a', s))), range(b).map(i => tok(`b${g}-${i}`, at(1, g * b + i, b * u), look('b', s)))])); }
  const d = dishes(u, n);
  return scene(TALL, d.plates, range(u).map(g => [range(a).map(i => tok(`a${g}-${i}`, d.at(g, i), look('a', d.s))), range(b).map(i => tok(`b${g}-${i}`, d.at(g, a + i), look('b', d.s)))]));
}
/* percent bar already cut into tens */
const tenths = (p, n) => percentBar(range(10).map(i => ({ p: 10, cls: i * 10 < p ? 'c' : '#eef4fb' })), n);

function changeSlides(up, { a, p }) {
  const d = r6(a * p / 100), v = r6(up ? a + d : a - d), ask = up ? T`${A(num(a))} up ${B(p + '%')} = ${qm}` : T`${A(num(a))} down ${B(p + '%')} = ${qm}`, done = up ? T`${A(num(a))} up ${B(p + '%')} = ${C(num(v))}` : T`${A(num(a))} down ${B(p + '%')} = ${C(num(v))}`, whole = percentBar([{ p: 100, cls: 'a', label: num(a) }], a);
  return [
    [T`A toy costs ${A(num(a))} rupees. That is 100%.`, whole, T`${'100%'} of ${A(num(a))} = ${A(num(a))}`],
    [up ? T`The price goes up by ${B(p + '%')}. First find ${p}% of ${num(a)}.` : T`The price goes down by ${B(p + '%')}. First find ${p}% of ${num(a)}.`, percentBar([{ p, cls: 'b', label: num(d) }], a), `${num(a)} × ${p} ÷ 100 = ${B(num(d))}`],
    [up ? T('It goes up, so add it on.') : T('It goes down, so take it off.'), percentBar(up ? [{ p: 100, cls: 'a', label: num(a) }, { p, cls: 'b', label: '+' + num(d) }] : [{ p: 100 - p, cls: 'c', label: num(v) }, { p, cls: 'b', label: '−' + num(d) }], a), `${A(num(a))} ${up ? '+' : '−'} ${B(num(d))} = ${C(num(v))}`],
    [up ? T`Now it costs ${C(num(v))} {0:rupee|rupees}. That is ${100 + p}% of the start.` : T`Now it costs ${C(num(v))} {0:rupee|rupees}. That is ${100 - p}% of the start.`, columns(a, v, up), done]];
}

Object.assign(SLIDES, {
  'percent/of': {
    key: T('Percent means out of 100. To find 10%, divide by 10.'),
    ok: s => s.p > 0 && s.p < 100,
    show: ({ p, n }) => {
      const v = r6(p * n / 100), ask = T`${A(p + '%')} of ${B(num(n))} = ${qm}`, done = T`${A(p + '%')} of ${B(num(n))} = ${C(num(v))}`;
      return [
        [T`Percent means “out of 100”. Here ${A(p)} of the 100 squares are coloured.`, hundredGrid(fill(p, 'a')), A(p + '%')],
        [T`Now let the whole bar be ${B(num(n))}. That is 100%.`, percentBar([], n), ask],
        [T`Cut it into 10 parts. Each part is 10%. ${num(n)} ÷ 10 = ${num(n / 10)}.`, tenths(0, n), T`${'10%'} of ${B(num(n))} = ${num(n / 10)}`],
        [p % 10 ? T`Go along to ${A(p + '%')}. Look straight down: ${C(num(v))}.` : T`${A(p + '%')} is ${plural(p / 10, 'part')}. ${p / 10} × ${num(n / 10)} = ${C(num(v))}.`, p % 10 ? percentBar([{ p, cls: 'c', label: num(v) }], n) : tenths(p, n), done],
        [T`It works for any percent: find 1%, then multiply by ${p}.`, percentPie(p), `${num(n)} ÷ 100 × ${p} = ${C(num(v))}`]];
    }
  },
  'percent/what': {
    key: T('Write it as a fraction, then multiply by 100.'),
    ok: s => s.a > 0 && s.a < s.b && isExact(s.a / s.b * 100, 0),
    show: ({ a, b }) => {
      const p = Math.round(a / b * 100), bar = percentBar([{ p, cls: 'a', label: String(a) }], b), done = T`${A(a)} out of ${B(b)} = ${C(p + '%')}`;
      return [
        [T`${A(a)} out of ${B(b)} {0:is|are} blue. What percent is that?`, b <= 20 ? partOfSet(a, b, 'a') : bar, T`${A(a)} out of ${B(b)} = ${qm}`],
        [T`Write it as a fraction: part on top, whole at the bottom.`, bar, frac(a, b)],
        [T`Percent means out of 100. So let ${B(b)} be 100%.`, bar, `${frac(a, b)} × 100% = ${qm}`],
        [T`The blue part reaches ${C(p + '%')}. That is ${C(p)} out of 100.`, hundredGrid(fill(p, 'c')), done]];
    }
  },
  'percent/increase': { key: T('Find the percent first, then add it on.'), ok: s => s.p > 0 && s.p < 100, show: s => changeSlides(true, s) },
  'percent/decrease': { key: T('Find the percent first, then take it off.'), ok: s => s.p > 0 && s.p < 100, show: s => changeSlides(false, s) },

  'order/times-first': {
    key: T('Times comes before plus.'),
    ok: s => s.a > 0 && s.b > 1 && s.c > 1,
    show: ({ a, b, c }) => {
      const v = a + b * c, wrong = (a + b) * c, ask = `${A(a)} + ${B(`${b} × ${c}`)} = ${qm}`, many = v > 40, look = many ? asDot : asThing, W = SW(), side = narrow ? 80 : 130, d = dishes(b, c), k = (W - side) / W, pa = spots(a, [0, 0, side, TALL], { across: narrow ? 2 : 3, most: 40 }), one = Math.min(d.s * k, pa.gap), most = Math.min(rowRoom(b, c).s, (W - side - 20) / c), all = Math.min(most, pa.gap), rs = Math.min(most, all * 1.25);   // blue and orange are always the same size
      const plates = `<g transform="translate(${side} ${r6(TALL * (1 - k) / 2)}) scale(${r6(k)})">${d.plates}</g>`, bag = (i, j) => { const [x, y] = d.at(i, j); return [side + x * k, TALL * (1 - k) / 2 + y * k]; }, blue = s => group('a', pa, look('a', s));
      const inRows = range(b).map(i => range(c).map(j => tok(`b${i}-${j}`, [side + (W - side) / 2 + (j - (c - 1) / 2) * rs, TALL / 2 + (i - (b - 1) / 2) * rs], look('b', all))));
      return [
        [T`You have ${A(theThings(a))}, and ${B(plural(b, 'plate'))} with ${B(c)} on each.`, scene(TALL, blue(one), plates, range(b).map(i => range(c).map(j => tok(`b${i}-${j}`, bag(i, j), look('b', one))))), ask],
        [T`Do the plates first: ${b} × ${c} = ${B(b * c)}.`, scene(TALL, blue(all), inRows), `${A(a)} + ${mk(`${b} × ${c}`)} = ${qm}`],
        [T`Then add the ${A(a)}: ${a} + ${b * c} = ${C(v)}.`, scene(TALL, blue(all), inRows), `${A(a)} + ${B(`${b} × ${c}`)} = ${C(v)}`],
        [T`If you add first you get ${wrong}. That is a different picture, so it is a different sum.`, dotArray(Math.min(a + b, c), Math.max(a + b, c), { bare: 1, color: () => '#8391ad' }), `(${a} + ${b}) × ${c} = ${wrong}`]];
    }
  },
  'order/brackets': {
    key: T('Brackets say: do me first.'),
    ok: s => s.c > 1,
    show: ({ a, b, c }) => {
      const v = (a + b) * c, n = a + b, r = rowRoom(c, n), H = TALL, ask = `(${A(a)} + ${B(b)}) × ${c} = ${qm}`, split = narrow ? 14 : 36, cell = (i, j, dx = 0) => { const [x, y] = r.at(i, j), k = (SW() - split - 8) / (SW()); return tok(`${j < a ? 'a' : 'b'}${i}-${j}`, dx ? [SW() / 2 + (x - SW() / 2) * k + (j < a ? -dx : dx), y] : [x, y], asDot(j < a ? 'a' : 'b', r.s * (dx ? k : 1)), { i }); }, rows = (m, dx) => range(m).map(i => range(n).map(j => cell(i, j, dx)));
      return [
        [T`The bracket comes first: ${a} + ${b} = ${n}. That is one row.`, scene(H, rows(1)), `${mk(`(${a} + ${b})`)} × ${c} = ${qm}`],
        [T`Now take ${c} of these rows.`, scene(H, rows(c)), `${n} × ${c} = ${qm}`],
        [T`${n} × ${c} = ${C(v)}`, scene(H, rows(c)), `(${A(a)} + ${B(b)}) × ${c} = ${C(v)}`],
        [T`Both colours were multiplied: ${A(a * c)} blue and ${B(b * c)} orange.`, scene(H, rows(c, split / 2)), `${A(a)} × ${c} + ${B(b)} × ${c} = ${C(v)}`]];
    }
  },
  'order/long': {
    key: T('Brackets, orders, divide and multiply, add and subtract.'),
    ok: s => s.b > 1 && s.c - s.d > 1,
    show: ({ a, b, c, d }) => {
      const e = c - d, v = a + b * e * e, all = [[0, `${a} + ${b} × ${mk(`(${c} − ${d})`)}²`], [1, `${a} + ${b} × ${mk(`${e}²`)}`], [2, `${a} + ${mk(`${b} × ${e * e}`)}`], [3, mk(`${a} + ${b * e * e}`)], [4, C(num(v))]], upTo = n => ladder(all.slice(0, n)), ask = `${a} + ${b} × (${c} − ${d})² = ${qm}`;
      return [
        [T('A long sum! Do one small part at a time.'), upTo(1), ask],
        [T`<b>B</b>rackets: ${c} − ${d} = ${e}`, upTo(2), ask],
        [T`<b>O</b>rders: ${e}² = ${e * e}`, upTo(3), ask],
        [T`<b>M</b>ultiply: ${b} × ${e * e} = ${b * e * e}`, upTo(4), ask],
        [T`<b>A</b>dd: ${a} + ${b * e * e} = ${C(num(v))}`, upTo(5), `${a} + ${b} × (${c} − ${d})² = ${C(num(v))}`]];
    }
  },

  'ratio/share': {
    key: T('A ratio is a pattern that repeats.'),
    ok: s => s.a !== s.b,
    show: ({ a, b, u }) => {
      const all = (a + b) * u, small = all <= 60 && u <= 10, one = `${A(a)} : ${B(b)}`, bars = t => `<div class="lists">${row(T('Blue'), partBoxes(a, t, 'a'))}${row(T('Orange'), partBoxes(b, t, 'b', a))}</div>`;
      return [
        [T`For every ${A(a)} blue there {1:is|are} ${B(b)} orange.`, small ? mixedGroups(a, b, 1) : bars(1), one],
        ...(small ? [
          [T`Make ${plural(u, 'group')} just the same.`, mixedGroups(a, b, u), one],
          [T`Sort the colours: ${A(a * u)} blue and ${B(b * u)} orange.`, mixedGroups(a, b, u, true), `${one} = ${A(a * u)} : ${B(b * u)}`]] : []),
        [T`To share ${num(all)}, count the parts first: ${a} + ${b} = ${a + b}.`, bars('?'), `${num(all)} ÷ ${a + b} = ${u}`],
        [T`One part is ${u}. So blue gets ${A(num(a * u))} and orange gets ${B(num(b * u))}.`, bars(u), `${one} = ${A(num(a * u))} : ${B(num(b * u))}`]];
    }
  },
  'ratio/unit': {
    key: T('Find one first. Then find as many as you want.'),
    ok: s => s.n > 1 && s.m > 1 && s.n !== s.m,
    show: ({ n, u, m }) => [
      [T`${A(n)} {0:pencil costs|pencils cost} ${n * u} {1:rupee|rupees}. How much {2:does|do} ${B(m)} {2:pencil|pencils} cost?`, partBoxes(n, '?', 'a'), `${A(n)} → ${n * u}`],
      [T`Find one first. Share the cost: ${n * u} ÷ ${n} = ${u}.`, partBoxes(n, u, 'a'), `1 → ${u}`],
      [T`Now take ${B(m)} of them, at ${u} {1:rupee|rupees} each.`, partBoxes(m, u, 'b'), `${B(m)} × ${u} = ${qm}`],
      [T`${B(m)} {0:pencil costs|pencils cost} ${C(m * u)} {1:rupee|rupees}.`, partBoxes(m, u, 'b'), `${B(m)} × ${u} = ${C(m * u)}`]]
  },

  'powers/squares': {
    key: T('Squared means a number times itself.'),
    ok: s => s.n > 1,
    show: ({ n }) => {
      const r = rowRoom(n, n), rows = k => scene(TALL, range(k).map(i => range(n).map(j => tok(`s${i}-${j}`, r.at(i, j), asTile('c', r.s), { i }))));
      return [
        [T`Here is one row of ${A(plural(n, 'square'))}.`, rows(1), A(n)],
        [T`Make ${plural(n, 'row')}. Now it is a big square.`, rows(n), `${A(n)} × ${A(n)} = ${qm}`],
        [T`It holds ${C(plural(n * n, 'small square'))}. We write ${A(n)}² and say “${n} squared”.`, rows(n), `${A(n)}² = ${C(n * n)}`],
        [T`Go backwards: a square made of ${C(n * n)} has a side of ${A(n)}. That is the square root.`, rows(n), `√${C(n * n)} = ${A(n)}`]];
    }
  },
  'powers/cubes': {
    key: T('Cubed means a number times itself, times itself again.'),
    ok: s => s.n > 1,
    show: ({ n }) => [
      [T`Start with a flat square: ${n} × ${n} = ${n * n} cubes.`, iso(n, n, 1), `${A(n)} × ${A(n)} = ${n * n}`],
      [T`Stack ${plural(n, 'layer')} to make a big cube.`, iso(n, n, n), `${A(n)} × ${A(n)} × ${A(n)} = ${qm}`],
      [T`Count the layers: ${plural(n, 'layer')} of ${n * n} make ${C(n ** 3)}.`, layers(n, n, n), `${A(n)}³ = ${C(n ** 3)}`]]
  },
  'powers/any': {
    key: T('The small number says how many times to multiply.'),
    ok: s => s.a > 1 && s.n > 1 && s.a ** s.n <= 10000,
    show: ({ a, n }) => {
      const small = a ** n <= 27, pic = k => (small ? tree(powerTree(a, k)) : `<div class="pow">${range(k + 1).map(i => `<div class="an" style="--i:${i * 4}"><span>${a}${SUP(i)}</span><i style="width:${Math.max(1, 100 * a ** i / a ** n)}%"></i><b>${num(a ** i)}</b></div>`).join('')}</div>`), steps = n > 4 ? [1, 2, 3, n] : range(n).map(i => i + 1);
      return [
        ...steps.map((k, i) => [k === 1 ? T`Start with ${A(a)}.` : i === 1 ? T`Multiply by ${A(a)} again. Now there are ${C(num(a ** k))}.` : T`And again: ${C(num(a ** k))}.`, pic(k), `${fill(k, A(a)).join(' × ')} = ${C(num(a ** k))}`]),
        [T`We multiplied ${plural(n, 'copy', 'copies')} of ${A(a)}. The small ${B(n)} counts them.`, pic(n), `${A(a)}<sup>${B(n)}</sup> = ${C(num(a ** n))}`]];
    }
  },

  'average/average': {
    key: T('The mean is the height when every tower is made the same.'),
    ok: s => { const v = range(5).map(i => s['v' + i]); return v.reduce((x, y) => x + y, 0) % 5 === 0 && new Set(v).size > 2; },
    show: s => {
      const v = range(5).map(i => s['v' + i]), all = v.reduce((x, y) => x + y, 0), m = all / 5, start = v.map((n, k) => range(n).map(j => `t${k}-${j}`)), extra = start.flatMap(t => t.slice(m)), level = start.map(t => [...t.slice(0, m), ...(t.length < m ? extra.splice(0, m - t.length) : [])]);
      const order = v.map((n, k) => [n, k]).sort((x, y) => x[0] - y[0]).map(x => x[1]), sorted = order.map(k => start[k]), o = order.map(k => v[k]), cnt = x => v.filter(y => y === x).length, often = Math.max(...v.map(cnt)), mode = often === 1 ? [] : [...new Set(o.filter(x => cnt(x) === often))], pic = (stacks, how = {}) => blockTowers(stacks, { ...how, top: Math.max(...v) }), over = id => { const [, k, j] = id.match(/t(\d)-(\d+)/); return +j >= m ? 'b' : 'a'; };
      return [
        [T('Here are five towers. Some are tall and some are short.'), pic(start), v.join(', ')],
        [T('Share the blocks out fairly. Move them from the tall towers to the short ones.'), pic(level, { tint: over }), v.join(', ')],
        [T`Now every tower is ${C(m)} tall. That is the mean.`, pic(level, { tint: () => 'c', line: m }), T`Mean = ${C(num(m))}`],
        [T('Quick way: add them all, then divide by how many there are.'), pic(start, { line: m }), `(${v.join(' + ')}) ÷ 5 = ${C(m)}`],
        [T`Median: put them in order. The one in the middle is ${C(o[2])}.`, pic(sorted, { mark: 2 }), o.map((x, i) => (i === 2 ? C(x) : x)).join(', ')],
        [mode.length ? T`Mode: the one you see most often. That is ${andList(mode.map(x => C(x)))}.` : T('Mode: the one you see most often. Here every tower is different, so there is no mode.'), pic(sorted, { tint: (id, k) => (mode.includes(o[k]) ? 'c' : 'a') }), o.map(x => (mode.includes(x) ? C(x) : x)).join(', ')],
        [T('Range: the tallest take away the shortest.'), pic(sorted, { tint: (id, k) => (k === 0 || k === 4 ? 'b' : 'a') }), `${o[4]} − ${o[0]} = ${C(o[4] - o[0])}`]];
    }
  },

  'shapes/rectangle': {
    key: T('Area is the space inside. Perimeter is the walk around the edge.'),
    ok: s => s.l > 1 && s.w > 1,
    show: ({ l, w }) => [
      [T`Cover a floor with square tiles. One row takes ${A(l)}.`, floor(l, w, 1), A(l)],
      [T`${B(plural(w, 'row'))} {0:covers|cover} the whole floor.`, floor(l, w, w), `${A(l)} × ${B(w)} = ${qm}`],
      [T`Area is how many squares fit inside: ${C(l * w)}.`, floor(l, w, w), T`Area = ${C(l * w)}`],
      [T('Perimeter is different. It is the walk all the way round the edge.'), floor(l, w, w, true), `${A(l)} + ${B(w)} + ${A(l)} + ${B(w)} = ${C(2 * (l + w))}`]]
  },
  'shapes/triangle': {
    key: T('A triangle is half of its box.'),
    ok: s => s.b > 1 && s.h > 1,
    show: ({ b, h, t }) => {
      const s = unitSize(Math.max(b + t, h), b + t);                  // one size for every picture, because they are compared
      return [
        [T`Draw a box ${A(b)} across and ${B(h)} up. It holds ${plural(b * h, 'square')}.`, unitRect(b, h, { s }), `${A(b)} × ${B(h)} = ${b * h}`],
        [T('Draw a triangle inside. It touches the bottom corners and the top.'), triangle(b, h, t, s), `${A(b)} × ${B(h)} = ${b * h}`],
        [T('Two triangles like this fill the same space as the box.'), twoTriangles(b, h, t, s), `${b * h} ÷ 2 = ${qm}`],
        [T`So one triangle is half of the box: ${C(num(b * h / 2))}.`, triangle(b, h, t, s), T`Area = ${C(num(b * h / 2))}`]];
    }
  },
  'shapes/circle': {
    key: T('π is a little more than 3. The way round is π times the way across.'),
    ok: s => s.r > 1,
    show: ({ r }) => {
      const S = num(r1(Math.PI * r * r)), L = num(r1(2 * Math.PI * r)), d = 2 * r;
      return [
        [T`From the middle to the edge is the radius: ${A(r)}.`, circle(r), `<var>r</var> = ${A(r)}`],
        [T`All the way across is the diameter: ${A(r)} + ${A(r)} = ${d}.`, circle(r), `<var>d</var> = ${d}`],
        [T('Wrap a rope around the circle, then lay it straight. It is 3 diameters and a bit more.'), model([[[Math.PI * d, 'b', T('around')]], [...fill(3, [d, 'a', d]), [(Math.PI - 3) * d, 'c', '']]]), 'π ≈ 3.14'],
        [T`So the way around is π × ${d}, which is about ${B(L)}.`, circle(r), T`Around ≈ ${B(L)}`],
        [T('For the area, cut it into thin slices and fit them together. They make almost a rectangle.'), sectors(r), 'π × <var>r</var> × <var>r</var>'],
        [T`So the area is π × ${r} × ${r}, which is about ${C(S)}.`, circle(r), T`Area ≈ ${C(S)}`]];
    }
  },
  'shapes/box': {
    key: T('Volume is how many cubes fill the box.'),
    ok: s => s.l > 1 && s.w > 1 && s.h > 1,
    show: ({ l, w, h }) => [
      [T`Fill the bottom of a box with cubes: ${A(l)} × ${B(w)} = ${l * w}.`, iso(l, w, 1), `${A(l)} × ${B(w)} = ${l * w}`],
      [T`Stack ${plural(h, 'layer')} like that.`, iso(l, w, h), `${l * w} × ${h} = ${qm}`],
      [T`Count the layers: ${plural(h, 'layer')} of ${l * w} make ${C(l * w * h)}.`, layers(l, w, h), `${A(l)} × ${B(w)} × ${h} = ${C(l * w * h)}`]]
  }
});
