// node tests/pictures.mjs          check everything
// node tests/pictures.mjs 1/6      part 1 of 6, so the parts can run side by side
//
// Reads every kind of picture back from what is drawn (how many things, how long a bar is, where a hop lands)
// and compares it with the numbers. Then follows the pieces on the slides, which must never go missing, and
// checks every line of the written methods, including carried and borrowed digits.
import assert from 'node:assert/strict';
import { load, part, parts, mine, attempt, finish } from './load.mjs';
const { TOPICS, SLIDES, PLACES, PK, HEX, TINT, makeQuestion, randomState, limits, deckFor, colAdd, colSub, colMul, longDivision, setNarrow } =
  load('en', 'TOPICS, SLIDES, PLACES, PK, HEX, TINT, makeQuestion, randomState, limits, deckFor, colAdd, colSub, colMul, longDivision, setNarrow');

/* ---------- small helpers ---------- */
const eq = assert.equal, all = (h, re) => [...h.matchAll(re)], count = (h, x) => h.split(x).length - 1, sum = list => list.reduce((t, x) => t + x, 0), range = n => Array.from({ length: Math.max(0, n) }, (_, i) => i);
const text = h => h.replace(/<[^>]+>/g, ''), val = t => Number(text(String(t)).replace(/,/g, '').replace('−', '-').replace(/[^\d.-]/g, ''));
const near = (x, y, why = '', slack = 1e-3) => assert(Math.abs(x - y) < slack, `${why} ${x} is not ${y}`);
const list = (got, want, why = '') => { eq(got.length, want.length, `${why} ${JSON.stringify(got)} is not ${JSON.stringify(want)}`); got.forEach((x, i) => near(x, want[i], why)); };
const hcf = (a, b) => (b ? hcf(b, a % b) : a), lcm = (a, b) => a / hcf(a, b) * b, prime = n => n > 1 && !range(n).some(i => i > 1 && n % i === 0), factorsOf = n => range(n).map(i => i + 1).filter(i => n % i === 0);
const digitSum = n => sum([...String(n)].map(Number)), hundred = x => Math.round(x * 100), ten = x => Math.round(x * 10);
const rows = h => h.split('<div class="row ').slice(1), figures = h => h.split('<figure>').slice(1), svgs = h => all(h, /<svg.*?<\/svg>/gs).map(m => m[0]);
const attrs = t => Object.fromEntries(all(t, /([\w-]+)="([^"]*)"/g).map(m => [m[1], m[2]]));
const tags = (h, name, cls) => all(h, new RegExp(`<${name}\\b([^>]*?)/?>`, 'g')).map(m => attrs(m[1])).filter(x => !cls || (x.class || '').split(' ').includes(cls));
const words = h => all(h, /<text([^>]*)>(.*?)<\/text>/g).map(m => ({ ...attrs(m[1]), t: m[2] }));
const role = c => ({ [HEX.a]: 'a', [HEX.b]: 'b', [HEX.c]: 'c', [HEX.line]: 'line', [TINT.b]: 'gone' }[c]);   // a colour's job
const byRole = roles => { const out = {}; roles.forEach(k => { if (k) out[k] = (out[k] || 0) + 1; }); return out; };
const same = (got, want, why = '') => { for (const k of new Set([...Object.keys(got), ...Object.keys(want)])) near(got[k] || 0, want[k] || 0, `${why} ${k}:`); };

/* ---------- reading a picture back ---------- */
const painted = body => all(body, /fill="(#\w+)"/g).map(m => role(m[1])).find(Boolean);
const things = h => byRole(all(h, /<svg class="an thing( gone)?"[^>]*>(.*?)<\/svg>/gs).map(m => (m[1] ? 'gone' : painted(m[2]))));
const dots = h => byRole(all(h, /class="dot an d(\w)"/g).map(m => m[1]));
const circles = h => byRole(tags(h, 'circle', 'an').map(c => role(c.fill)));
const fingers = h => ({ ...byRole(tags(h, 'rect', 'up').map(r => role(r.fill))), ...(count(h, 'class="folded"') ? { gone: count(h, 'class="folded"') } : {}) });
const squares = h => byRole(tags(h, 'rect').map(r => role(r.fill)));
const blocks = h => all(h, /<svg class="an blk"[^>]*viewBox="-1 -1 (\d+) (\d+)"[^>]*>(.*?)<\/svg>/gs).reduce((t, [, w, H, body]) => { const v = w > 40 ? 100 : H > 40 ? 10 : 1; return { all: t.all + v, gone: t.gone + (body.includes('opacity=".25"') ? v : 0) }; }, { all: 0, gone: 0 });
const pieces = h => byRole(all(h, /class="an f-(\w+)"/g).map(m => (m[1] === 'x' ? 'gone' : m[1])));                     // pieces of fraction bars and boxes
const cells = h => count(h, 'style="--i:');
/* a number line. The numbers under it give the scale, so everything on it can be turned back into a number */
function line(h) {
  const marks = words(h).filter(w => w['font-size'] === '16' && (!w.fill || w.fill === HEX.ink)).map(w => [+w.x, val(w.t)]), [p, q] = [marks[0], marks[marks.length - 1]];
  assert(marks.length > 1, 'a number line needs at least two numbers'); marks.forEach(([x, v]) => near(p[1] + (x - p[0]) * (q[1] - p[1]) / (q[0] - p[0]), v, 'a number is in the wrong place on the line:', 0.02 * (q[1] - p[1])));
  const at = x => p[1] + (x - p[0]) * (q[1] - p[1]) / (q[0] - p[0]), me = h.match(/class="me"[^>]*translate\(([\d.-]+) /), end = Math.abs(q[1] - p[1]) * 0.004;
  return {
    end, me: me ? at(+me[1]) : undefined, points: tags(h, 'circle').filter(c => c.r === '8').map(c => [role(c.fill), at(+c.cx)]),
    hops: all(h, /<path d="M([\d.-]+) [\d.-]+C[^"]* ([\d.-]+) [\d.-]+" fill="none" stroke="(#\w+)" stroke-width="3.5"/g).map(m => ({ from: at(+m[1]), to: at(+m[2]), who: role(m[3]) }))
  };
}
/* hops that follow on from each other, through these places */
const path = (l, stops, who, why = 'hops:') => { const hops = l.hops.filter(x => !who || x.who === who), go = stops.filter((v, i) => i === 0 || v !== stops[i - 1]); eq(hops.length, go.length - 1, `${why} wrong number of hops`); hops.forEach((x, i) => { near(x.from, go[i], why, l.end); near(x.to, go[i + 1], why, l.end); }); };
const lands = (l, v) => near(l.me, v, 'lands on', l.end);
const points = (l, want) => { eq(l.points.length, want.length, 'marked numbers:'); l.points.forEach(([who, v], i) => { eq(who, want[i][0]); near(v, want[i][1], 'marked number', l.end); }); };
const steps = (n, size, from = 0) => range(n + 1).map(i => from + i * size);
/* bars drawn to scale. want: rows of [size, colour] */
const bars = (h, want) => { const got = h.split('<div class="mrow">').slice(1).map(r => all(r, /<span class="an m-(\w)[^"]*" style="flex:([\d.]+) /g).map(m => [m[1], +m[2]])), long = Math.max(...want.map(r => sum(r.map(x => x[0])))); eq(got.length, want.length); want.forEach((r, i) => { const full = r.filter(x => x[0] > 0); eq(got[i].length, full.length, 'pieces of a bar:'); full.forEach(([v, c], j) => { eq(got[i][j][0], c); near(got[i][j][1], v / long * 100, 'length of a bar:'); }); }); };
const bond = (h, whole, left, right) => { const w = words(h), c = tags(h, 'circle'); list([val(w[3].t), val(w[0].t), val(w[1].t)], [whole[0], left[0], right[0]], 'parts:'); eq([c[2], c[0], c[1]].map(x => role(x.fill)).join(), [whole[1], left[1], right[1]].join()); };
const balance = (h, left, right) => { const c = tags(h, 'rect', 'cube'), side = f => byRole(c.filter(f).map(x => role(x.fill))), pan = all(h, /M[\d.-]+ ([\d.-]+)h108q/g).map(m => +m[1]); same(side(x => +x.x < 170), left, 'left pan'); same(side(x => +x.x >= 170), right, 'right pan'); eq(Math.sign(pan[0] - pan[1]), Math.sign(sum(Object.values(left)) - sum(Object.values(right))), 'the heavier side goes down'); };
const abacus = h => { const names = words(h).map(w => [+w.x, w.t]), out = {}; tags(h, 'rect', 'bead').forEach(b => { const x = +b.x + b.width / 2, n = names.find(y => Math.abs(y[0] - x) < 1)[1], v = [...PLACES, ['Thousandths', 0.001]].find(p => p[0] === n)[1], k = role(b.fill); out[k] = (out[k] || 0) + v; }); return out; };
/* plates: how many on each, which must match the number written on it */
const plates = h => h.split('<div class="plate"').slice(1).map(p => { const on = p.split('</small>')[0].split('</div>')[0], n = sum(Object.values(things(on))) + sum(Object.values(dots(on))); if (on.includes('<small>')) eq(val(on.split('<small>')[1]), n, 'number on a plate:'); return n; });
const array = (h, r, c) => { const d = tags(h, 'circle', 'an'); eq(d.length, r * c, 'dots:'); eq(new Set(d.map(x => x.cy)).size, r, 'rows:'); eq(new Set(d.map(x => x.cx)).size, c, 'columns:'); };
const tiles = (h, l, w) => { const t = tags(h, 'rect', 'an'); eq(t.length, l * w, 'squares:'); eq(new Set(t.map(x => x.x)).size, l, 'across:'); eq(new Set(t.map(x => x.y)).size, w, 'down:'); };
const lifts = (h, from, to) => { const floor = y => val(words(h).filter(w => w.x === '60').find(w => Math.abs(w.y - 6 - y) < 0.6).t), car = x => { const c = tags(h, 'rect').find(r => r.x === x && r.width === '32'); return floor(+c.y + c.height / 2); }; eq(car('92'), from, 'lift starts at'); eq(car('136'), to, 'lift stops at'); };
const ruler = h => { const t = words(h).map(w => +w.x), cm = t[1] - t[0]; return tags(h, 'rect', 'length').map(r => [role(r.fill), r.width / cm]); };
const slices = h => ({ ...byRole(all(h, /(?:d="M0 0L[^"]*Z"|<circle (?:class="an" style="--i:\d+")? r="58") fill="(#\w+)"/g).map(m => role(m[1]))), cut: count(h, 'd="M0 0L') });
const signs = (h, a, b) => { const here = all(h, /<td class="(\w+) here">(.)<\/td>/g); if (!a || !b) { eq(here.length, 0); return; } eq(here.length, 1); eq(here[0][2], a * b > 0 ? '+' : '−'); eq(all(h, /<tr>.*?<\/tr>/gs)[a > 0 ? 1 : 2][0].split('<td').findIndex(x => x.includes('here')), b > 0 ? 1 : 2); };
const table = (h, hit, op) => { const r = all(h, /<tr class="an( hit)?"[^>]*><td>(.*?)<\/td>/g).map(m => ({ hit: !!m[1], n: text(m[2]).split(/ [+×=] /).map(val) })); r.forEach(({ n: [x, y, z] }) => near(op(x, y), z, 'a line of the pattern:')); eq(r.filter(x => x.hit).length, 1); list(r.find(x => x.hit).n, hit, 'the marked line:'); return r.length; };
const dial = h => { const t = words(h).filter(w => w.x === '32').map(w => [val(w.t), w.y - 5]), y = +tags(h, 'rect', 'an')[0].y; return t[0][0] + (y - t[0][1]) * (t[4][0] - t[0][0]) / (t[4][1] - t[0][1]); };
const jugs = h => sum(tags(h, 'rect', 'level').map(r => r.height / 156));
const share = h => { const w = tags(h, 'rect').filter(r => r.y === '34').map(r => [role(r.fill), +r.width]); return w.slice(1).filter(x => x[1]).map(([c, x]) => [c, x / w[0][1] * 100]); };          // a percent bar, as parts of 100
const under = (h, total) => { const t = words(h), at = p => t.find(w => w.t === p + '%'); near(val(t.find(w => w.y === '113' && w.x === at(100).x).t), total, 'under 100%:'); };
const wedge = (h, p) => { if (p >= 100) { eq(tags(h, 'circle', 'an').length, 1); return; } const m = h.match(/data-p="[\d.]+" d="M0 0V-58A58 58 0 (\d) 1 ([\d.-]+) ([\d.-]+)Z"/), t = (Math.atan2(+m[2], -m[3]) / (2 * Math.PI) * 100 + 100) % 100; near(t, p, 'part of the circle:', 0.02); eq(m[1], p > 50 ? '1' : '0'); };
const boxes = (h, cls) => all(h, new RegExp(`<span class="an f-${cls}"[^>]*>([\\d,]+)</span>`, 'g')).map(m => val(m[1]));
const listed = (h, cls) => all(h, new RegExp(`<span class="an ${cls}"[^>]*>([\\d,]+)</span>`, 'g')).map(m => val(m[1]));
/* a tree: every circle must be worked out from the ones joined to it. Returns the top or bottom number and the ends */
function tree(h, down) {
  const nodes = all(h, /<circle class="node n-(\w+)" cx="([\d.]+)" cy="([\d.]+)"[^>]*fill="(#\w+)"\/>(?:<text[^>]*>(\d+)<\/text>)?/g).map(m => ({ leaf: m[1] === 'leaf', x: +m[2], y: +m[3], who: role(m[4]), v: +m[5], kids: [] }));
  const at = (x, y) => nodes.find(n => Math.abs(n.x - x) < 0.01 && Math.abs(n.y - y) < 0.01);
  all(h, /<path class="an"[^>]*d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"/g).forEach(m => { const p = at(+m[1], +m[2]), k = at(+m[3], +m[4]); p.kids.push(k); k.up = p; });
  const ops = words(h).filter(w => /^[+−×²]$/.test(w.t)), roots = nodes.filter(n => !n.up);
  eq(roots.length, 1, 'one start:');
  if (!down) nodes.filter(n => !n.leaf).forEach(n => {
    const k = n.kids.sort((p, q) => p.x - q.x).map(c => c.v), op = ops.filter(o => Math.abs(o.x - n.x) < 12 && (o.t === '²') === (k.length === 1)).sort((p, q) => Math.abs(p.y - n.y) - Math.abs(q.y - n.y))[0].t;
    eq(n.v, op === '²' ? k[0] ** 2 : k.reduce((x, y) => (op === '+' ? x + y : op === '−' ? x - y : x * y)), `a circle of the tree (${k.join(` ${op} `)}):`);
  });
  return { top: roots[0].v, ends: nodes.filter(n => n.leaf), nodes };
}

/* ---------- what each picture of each lesson must show ---------- */
const PLACE = s => sum(PK.map((k, i) => s[k] * PLACES[i][1])), change = up => ({ bar: (h, { a, p }) => { list(share(h).map(x => x[1]), [up ? 100 : 100 - p, p].filter(Boolean), 'parts:'); under(h, a); }, towers: (h, { a, p }) => { const r = tags(h, 'rect'), v = up ? a + a * p / 100 : a - a * p / 100, k = r[0].height / a; near(up ? (+r[1].height + +r[2].height) / k : r[1].height / k, v, 'after:', 0.05); list(words(h).slice(0, 2).map(w => val(w.t)), [a, v]); } });
const fr = s => { const m = lcm(s.ad, s.bd); return { m, x: s.an * m / s.ad, y: s.bn * m / s.bd }; };
const two = (h, s) => { const r = rows(h); same(pieces(r[0]), { a: s.an }); eq(cells(r[0]), s.ad); same(pieces(r[1]), { b: s.bn }); eq(cells(r[1]), s.bd); return r; };
const LOOKS = {
  'count/count': {
    things: (h, { n }) => same(things(h), { c: n }), hands: (h, { n }) => same(fingers(h), { c: n }), frame: (h, { n }) => { same(circles(h), { c: n }); eq(svgs(h).length, Math.max(1, Math.ceil(n / 10))); }, tally: (h, { n }) => { eq(tags(h, 'path', 'an').length, n); eq(svgs(h).length, Math.ceil(n / 5)); },
    line: (h, { n }) => { const l = line(h); lands(l, n); path(l, n <= 20 ? steps(n, 1) : [0, n]); }, blocks: (h, { n }) => eq(blocks(h).all, n)
  },
  'more-less/compare': {
    things: (h, { a, b }) => { same(things(h), { a, b }); eq(count(h, 'class="extra"'), Math.abs(a - b)); }, balance: (h, { a, b }) => balance(h, { a }, { b }), line: (h, { a, b }) => points(line(h), [['a', a], ['b', b]]),
    bar: (h, { a, b }) => bars(h, [[[a, 'a']], [[b, 'b']]]), blocks: (h, { a, b }) => list(rows(h).map(r => blocks(r).all), [a, b])
  },
  'make-ten/make': {
    frame: (h, { w, a }) => same(circles(h), { a, b: w - a }), hands: (h, { w, a }) => same(fingers(h), { a, b: w - a }), things: (h, { w, a }) => same(things(h), { a, b: w - a }), bar: (h, { w, a }) => bars(h, [[[w, 'c']], [[a, 'a'], [w - a, 'b']]]),
    bond: (h, { w, a }) => bond(h, [w, 'c'], [a, 'a'], [w - a, 'b']), pattern: (h, { w, a }) => eq(table(h, [a, w - a, w], (x, y) => x + y), w + 1)
  },
  'add/whole': {
    things: (h, { a, b }) => same(things(h), { a, b }), hands: (h, { a, b }) => same(fingers(h), { a, b }), frame: (h, { a, b }) => same(circles(h), { a, b }),
    line: (h, { a, b }) => { const l = line(h), first = l.hops[0] && l.hops[0].who === 'a'; lands(l, a + b); if (first) path(l, [0, a], 'a'); else if (a && b) points(l, [['a', a]]); near(sum(l.hops.filter(x => x.who === 'b').map(x => x.to - x.from)), b, 'hops add up to', l.end * 4); let at = a; l.hops.filter(x => x.who === 'b').forEach(x => { near(x.from, at, 'hops join up:', l.end); at = x.to; }); },
    bar: (h, { a, b }) => bars(h, [[[a, 'a'], [b, 'b']], [[a + b, 'c']]]), bond: (h, { a, b }) => bond(h, [a + b, 'c'], [a, 'a'], [b, 'b']), balance: (h, { a, b }) => balance(h, { a, b }, { c: a + b }),
    blocks: (h, { a, b }) => list(rows(h).map(r => blocks(r).all), [a, b, a + b]), abacus: (h, { a, b }) => same(abacus(h), { a, b })
  },
  'add/integers': { line: (h, { a, b }) => { const l = line(h); lands(l, a + b); path(l, [0, a, a + b]); }, counters: (h, { a, b }) => { eq(count(h, 'chip pos') - count(h, 'chip neg'), a + b); eq(count(h, 'chip pos'), Math.max(a, 0) + Math.max(b, 0)); }, lift: (h, { a, b }) => lifts(h, a, a + b) },
  'add/decimals': { grid: (h, { a, b }) => same(squares(h), { a: hundred(a), b: hundred(b) }), line: (h, { a, b }) => { const l = line(h); lands(l, a + b); path(l, [0, a, a + b]); }, bar: (h, { a, b }) => bars(h, [[[a, 'a'], [b, 'b']], [[a + b, 'c']]]), ruler: (h, { a, b }) => { const r = ruler(h); eq(r.map(x => x[0]).join(), 'a,b'); list(r.map(x => x[1]), [a, b]); } },
  'add/fractions': { bar: (h, s) => { const { m, x, y } = fr(s), r = two(h, s); same(pieces(r[2]), { a: x, b: y }); eq(cells(r[2]) % m, 0); }, pie: (h, s) => { const { m, x, y } = fr(s), p = slices(h); same({ a: p.a, b: p.b }, { a: x, b: y }); eq(p.cut % m, 0); }, line: (h, s) => { const { m, x, y } = fr(s), l = line(h); path(l, [0, x / m, (x + y) / m]); points(l, [['c', (x + y) / m]]); } },
  'subtract/whole': {
    things: (h, { a, b }) => same(things(h), { a: a - b, gone: b }), hands: (h, { a, b }) => same(fingers(h), { a: a - b, gone: b }), frame: (h, { a, b }) => same(circles(h), { a: a - b, gone: b }),
    blocks: (h, { a, b }) => { const r = rows(h).map(blocks); eq(r[0].all, a); eq(r[1].all, a, 'traded blocks changed the amount'); eq(r[1].gone, b); eq(r[2].all, a - b); },
    line: (h, { a, b }) => { const l = line(h); lands(l, a - b); if (b) points(l, [['a', a]]); let at = a; l.hops.forEach(x => { near(x.from, at, 'hops join up:', l.end); at = x.to; }); near(at, a - b, 'hops end at', l.end); },
    bar: (h, { a, b }) => bars(h, [[[a, 'a']], [[a - b, 'c'], [b, 'x']]]), bond: (h, { a, b }) => bond(h, [a, 'a'], [b, 'b'], [a - b, 'c'])
  },
  'subtract/integers': { line: (h, { a, b }) => { const l = line(h); lands(l, a - b); path(l, [0, a, a - b]); }, counters: (h, { a, b }) => eq(count(h, 'chip pos') - count(h, 'chip neg'), a - b), lift: (h, { a, b }) => lifts(h, a, a - b) },
  'subtract/decimals': { grid: (h, { a, b }) => same(squares(h), { c: hundred(a) - hundred(b), gone: hundred(b) }), line: (h, { a, b }) => { const l = line(h); lands(l, a - b); path(l, [a, a - b]); points(l, [['a', a]]); }, bar: (h, { a, b }) => bars(h, [[[a, 'a']], [[a - b, 'c'], [b, 'x']]]) },
  'subtract/fractions': { bar: (h, s) => { const { x, y } = fr(s), r = two(h, s); same(pieces(r[2]), { c: x - y, gone: y }); }, pie: (h, s) => { const { x, y } = fr(s), p = slices(h); same({ c: p.c, gone: p.gone }, { c: x - y, gone: y }); }, line: (h, s) => { const { m, x, y } = fr(s), l = line(h); path(l, [0, x / m, (x - y) / m]); points(l, [['c', (x - y) / m]]); } },
  'multiply/whole': {
    groups: (h, { a, b }) => list(plates(h), Array(a).fill(b)), rows: (h, { a, b }) => array(h, a, b), line: (h, { a, b }) => { const l = line(h); lands(l, a * b); path(l, steps(a, b)); }, bar: (h, { a, b }) => bars(h, [Array(a).fill([b, 'b']), [[a * b, 'c']]]),
    area: (h, { a, b }) => tiles(h, b, a), chart: (h, { a, b }) => list(all(h, /<span class="on an [^>]*>(\d+)</g).map(m => +m[1]), steps(a, b).slice(1)), box: (h, { a, b }) => { const c = all(h, /<small>(\d+) × (\d+)<\/small>([\d,]+)<\/div>/g); c.forEach(m => eq(m[1] * m[2], val(m[3]))); eq(sum(c.map(m => val(m[3]))), a * b); },
    sticks: (h, { a, b }) => { eq(sum(tags(h, 'circle', 'an').map(c => 10 ** c['data-place'])), a * b); eq(count(h, `stroke="${HEX.a}" stroke-width="2.2"`), digitSum(a)); eq(count(h, `stroke="${HEX.b}" stroke-width="2.2"`), digitSum(b)); }
  },
  'multiply/integers': { line: (h, { a, b }) => { const l = line(h); lands(l, a * b); path(l, b ? steps(Math.abs(a), a < 0 ? -b : b) : [0]); }, signs: (h, { a, b }) => signs(h, a, b), pattern: (h, { a, b }) => table(h, [a, b, a * b], (x, y) => x * y) },
  'multiply/decimals': { area: (h, { a, b }) => eq(squares(h).c, ten(a) * ten(b)), pattern: (h, { a, b }) => eq(table(h, [a, b, a * b], (x, y) => x * y), 3) },
  'multiply/fractions': { area: (h, s) => { const f = c => count(h, `fill="${c}"`); eq(f(HEX.c), s.an * s.bn); eq(f(HEX.c) + f(TINT.a) + f(TINT.b) + f(HEX.off), s.ad * s.bd); }, bar: (h, s) => { const r = rows(h); same(pieces(r[0]), { b: s.bn }); eq(pieces(r[1]).c || 0, s.an * s.bn); eq(sum(Object.values(pieces(r[1]))), s.bn * s.ad); eq(cells(r[1]), s.ad * s.bd); } },
  'divide/whole': {
    share: (h, { a, b }) => { const q = Math.floor(a / b), p = plates(h); list(p, Array(b).fill(q)); eq((things(h).b || 0), a % b); }, groups: (h, { a, b }) => { list(plates(h), Array(Math.floor(a / b)).fill(b)); eq(things(h).b || 0, a % b); },
    line: (h, { a, b }) => { const l = line(h); lands(l, a % b); path(l, steps(Math.floor(a / b), -b, a)); }, bar: (h, { a, b }) => bars(h, [[[a, 'a']], [...Array(b).fill([Math.floor(a / b), 'c']), [a % b, 'b']]]), rows: (h, { a, b }) => { array(h.split('<div class="row ')[0], b, Math.floor(a / b)); eq(things(h).b || 0, a % b); }
  },
  'divide/integers': { line: (h, { a, b }) => { const l = line(h); lands(l, a); path(l, steps(Math.abs(a / b), a < 0 ? -Math.abs(b) : Math.abs(b))); }, signs: (h, { a, b }) => signs(h, a, b), bond: (h, { a, b }) => bond(h, [a, 'a'], [b, 'b'], [a / b, 'c']) },
  'divide/decimals': {
    bar: (h, { a, b }) => { const r = rows(h)[1], f = all(r, /class="an f-(\w+)" style="flex:(\d+);/g).map(m => [m[1], +m[2]]), full = Math.floor(ten(a) / ten(b)); eq(f.filter(x => x[0] === 'b').length, full); eq(sum(f.map(x => x[1])), ten(a)); f.slice(0, full).forEach(x => eq(x[1], ten(b))); },
    line: (h, { a, b }) => { const l = line(h), full = Math.floor(ten(a) / ten(b)); path(l, steps(full, b)); lands(l, full * b); points(l, ten(a) % ten(b) ? [['a', a]] : []); }, ruler: (h, { a, b }) => list(ruler(h).map(x => x[1]), Array(Math.floor(ten(a) / ten(b))).fill(b))
  },
  'divide/fractions': { bar: (h, s) => { const { m, x, y } = fr(s), r = rows(h); same(pieces(r[0]), { a: x }); eq(cells(r[0]), m); same(pieces(r[1]), { b: y }); eq(count(r[2], 'f-c'), x); eq(count(r[2], 'class="grp"'), Math.ceil(x / y)); eq(cells(r[2]), Math.ceil(x / y) * y); }, line: (h, s) => { const { m, x, y } = fr(s), l = line(h); path(l, steps(Math.floor(x / y), y / m)); points(l, [['a', x / m]]); } },
  'place-value/digits': { counters: (h, s) => near(sum(all(h, /<span class="an"[^>]*>([\d.,]+)<\/span>/g).map(m => val(m[1]))), PLACE(s)), blocks: (h, s) => eq(blocks(h).all, PLACE(s)), abacus: (h, s) => same(abacus(h), { c: PLACE(s) }), cards: (h, s) => { const c = all(h, /class="an nc p\d"[^>]*>([\d.,]+)</g).map(m => val(m[1])); near(sum(c), PLACE(s)); eq(c.length, PK.filter(k => s[k]).length); } },
  'place-value/shift': { table: (h, { a, k }) => { const v = h.split('<tr>').slice(2).map(r => all(r, /<td class="([^"]*)">(\d?)<\/td>/g).reduce((t, m) => t + m[2] + (m[1].includes('pt') ? '.' : ''), '')); near(+v[0], a); near(+v[1], a * 10 ** k); }, counters: (h, { a, k }) => { const r = rows(h), [x, y] = [boxed(r[0], 'a'), boxed(r[1], 'c')]; near(sum(x), a); near(sum(y), a * 10 ** k); eq(x.length, y.length); } },
  'place-value/rounding': { line: (h, { a, k }) => { const l = line(h), v = Math.round(a / k) * k; lands(l, v); path(l, [a, v]); }, hill: (h, { a, k }) => { const lo = Math.floor(a / k) * k, v = Math.round(a / k) * k; near(lo + (tags(h, 'circle', 'ball')[0].cx - 34) / 252 * k, a, 'ball at', 0.01 * k); eq(val(words(h).find(w => role(w.fill) === 'c').t), v); if (a % k) near(lo + (tags(h, 'circle').find(c => role(c.fill) === 'c').cx - 34) / 252 * k, v, 'ball rolls to', 0.01 * k); } },
  'integers/zero': { line: (h, { n }) => { const l = line(h); points(l, n ? [['a', n], ['b', -n]] : [['a', 0]]); if (n) { path(l, [0, n], 'a'); path(l, [0, -n], 'b'); } }, heat: (h, { n }) => near(dial(h), n, 'thermometer'), lift: (h, { n }) => lifts(h, 0, n) },
  'integers/compare': { line: (h, { a, b }) => points(line(h), [['a', a], ['b', b]]), heat: (h, { a, b }) => list(svgs(h).map(dial), [a, b], 'thermometers:') },
  'decimals/meaning': { grid: (h, { x }) => same(squares(h), { c: hundred(x) }), line: (h, { x }) => { const l = line(h); lands(l, x); path(l, [0, x]); }, jug: (h, { x }) => near(jugs(h), x, 'jugs:'), ruler: (h, { x }) => near(sum(ruler(h).map(r => r[1])), x, 'strip:') },
  'decimals/compare': { grid: (h, { a, b }) => { const f = figures(h); same(squares(f[0]), { a: hundred(a) }); same(squares(f[1]), { b: hundred(b) }); }, line: (h, { a, b }) => points(line(h), [['a', a], ['b', b]]), bar: (h, { a, b }) => bars(h, [[[a, 'a']], [[b, 'b']]]) },
  'decimals/zoom': { zoom: (h, { x }) => { const w = words(h), t = w.filter(y => y['font-size'] === '15').map(y => +y.t), n = t.length / 3, [lo, hi] = [t[2 * n], t[3 * n - 1]], last = w.filter(y => y['font-size'] === '15').slice(2 * n), dot = tags(h, 'circle')[0]; near(hi - lo, 0.01, 'last line:', 1e-9); near(lo + (dot.cx - last[0].x) / (last[n - 1].x - last[0].x) * 0.01, x, 'dot at', 1e-5); }, abacus: (h, { x }) => near(sum(Object.values(abacus(h))), x) },
  'fractions/meaning': { pie: (h, { n, d }) => { const p = slices(h); eq(p.c || 0, n); if (d > 1) eq(p.cut % d, 0); }, bar: (h, { n, d }) => { same(pieces(h), { c: n }); eq(cells(h) % d, 0); }, line: (h, { n, d }) => points(line(h), [['c', n / d]]), things: (h, { n, d }) => same(things(h), { c: n, line: d - n }), jug: (h, { n, d }) => near(jugs(h), n / d, 'jugs:') },
  'fractions/equal': { bar: (h, { n, d, k }) => { const r = rows(h); same(pieces(r[0]), { a: n }); eq(cells(r[0]), d); same(pieces(r[1]), { c: n * k }); eq(cells(r[1]), d * k); }, pie: (h, { n, d, k }) => { const f = figures(h).map(slices); eq(f[0].a, n); eq(f[0].cut, d); eq(f[1].c, n * k); eq(f[1].cut, d * k); }, line: (h, { n, d }) => points(line(h), [['a', n / d], ['c', n / d]]) },
  'fractions/compare': { bar: two, pie: (h, s) => { const f = figures(h).map(slices); eq(f[0].a, s.an); eq(f[0].cut, s.ad); eq(f[1].b, s.bn); eq(f[1].cut, s.bd); }, line: (h, s) => points(line(h), [['a', s.an / s.ad], ['b', s.bn / s.bd]]) },
  'same-amount/convert': { grid: (h, { p }) => same(squares(h), { c: p }), bar: (h, { p }) => list(share(h).map(x => x[1]), p ? [p] : []), pie: (h, { p }) => { if (p) wedge(h, p); }, battery: (h, { p }) => near(tags(h, 'rect', 'level')[0].width / 2.04, p, 'battery:') },
  'factors/factors': {
    area: (h, { n }) => { const f = figures(h); eq(f.length, factorsOf(n).filter(x => x * x <= n).length); f.forEach(x => { const [p, q] = x.match(/<figcaption>(.*?)<\/figcaption>/)[1].split(' × ').map(val); eq(p * q, n); tiles(x, q, p); }); },
    rainbow: (h, { n }) => { const f = words(h).map(w => [+w.x, val(w.t)]); list(f.map(x => x[1]), factorsOf(n)); all(h, /data-arc="(\d+)" d="M([\d.]+) [\d.]+A[^"]* ([\d.]+) [\d.]+"/g).forEach(m => { const [p, q] = [m[2], m[3]].map(x => f.find(y => Math.abs(y[0] - x) < 0.01)[1]); eq(p, +m[1]); eq(p * q, n, 'an arc joins'); }); eq(count(h, 'data-arc='), Math.floor(f.length / 2)); },
    tree: (h, { n }) => { const t = tree(h); eq(t.top, n); t.ends.forEach(e => assert(prime(e.v), `${e.v} is not prime`)); eq(t.ends.reduce((x, e) => x * e.v, 1), n); }
  },
  'factors/multiples': { chart: (h, { n }) => { const s = all(h, /<span class="(on an)? ?(prime)?" style="[^"]*">(\d+)</g); eq(s.length, 100); s.forEach(([, on, p, i]) => { eq(!!on, i % n === 0); eq(!!p, prime(+i)); }); }, line: (h, { n }) => path(line(h), steps(n > 4 ? 5 : 10, n)), groups: (h, { n }) => figures(h).forEach((f, i) => { array(f, i + 1, n); eq(val(f.split(' = ')[1].split('</figcaption>')[0]), n * (i + 1)); }) },
  'factors/hcf-lcm': {
    list: (h, { a, b }) => { const l = lcm(a, b), g = hcf(a, b); list(rows(h).flatMap(r => listed(r, 'best')), [g, g, l, l]); list(rows(h).slice(0, 2).flatMap(r => [...listed(r, ''), ...listed(r, 'hit'), ...listed(r, 'best')].sort((x, y) => x - y)), [...factorsOf(a), ...factorsOf(b)]); },
    venn: (h, { a, b }) => { const part = c => all(h.split(`<g class="${c}">`)[1].split('</g>')[0], />(\d+)</g).reduce((t, m) => t * m[1], 1), [l, m, r] = ['left', 'both', 'right'].map(part); eq(l * m, a); eq(m * r, b); eq(m, hcf(a, b)); eq(l * m * r, lcm(a, b)); },
    line: (h, { a, b }) => { const l = line(h), m = lcm(a, b); lands(l, m); path(l, steps(m / a, a), 'a'); path(l, steps(m / b, b), 'b'); }
  },
  'percent/of': { bar: (h, { p, n }) => { list(share(h).map(x => x[1]), p ? [p] : []); under(h, n); }, grid: (h, { p }) => same(squares(h), { c: p }), pie: (h, { p }) => { if (p) wedge(h, p); }, battery: (h, { p }) => near(tags(h, 'rect', 'level')[0].width / 2.04, p, 'battery:') },
  'percent/what': { bar: (h, { a, b }) => { list(share(h).map(x => x[1]), a ? [a / b * 100] : []); under(h, b); }, grid: (h, { a, b }) => same(squares(h), { c: a / b * 100 }), things: (h, { a, b }) => same(things(h), { a, line: b - a }), pie: (h, { a, b }) => { if (a) wedge(h, a / b * 100); } },
  'percent/increase': change(true), 'percent/decrease': change(false),
  'order/times-first': { things: (h, { a, b, c }) => { eq(dots(h).a || 0, a); array(h.split('<b>+</b>')[1], b, c); }, ladder: h => eq(count(h, 'class="rung an"'), 3), tree: (h, { a, b, c }) => eq(tree(h).top, a + b * c) },
  'order/brackets': { rows: (h, { a, b, c }) => { array(h, c, a + b); same(circles(h), { a: a * c, b: b * c }); }, ladder: h => eq(count(h, 'class="rung an"'), 3), tree: (h, { a, b, c }) => eq(tree(h).top, (a + b) * c) },
  'order/long': { ladder: h => eq(count(h, 'class="rung an"'), 5), tree: (h, { a, b, c, d }) => eq(tree(h).top, a + b * (c - d) ** 2) },
  'ratio/share': { bar: (h, { a, b, u }) => { list(boxes(h, 'a'), Array(a).fill(u)); list(boxes(h, 'b'), Array(b).fill(u)); }, groups: (h, { a, b, u }) => { const p = h.split('<div class="plate"').slice(1); eq(p.length, u); p.forEach(x => same(things(x.split('</div>')[0]), { a, b })); }, pie: (h, { a, b }) => { const p = slices(h); same({ a: p.a, b: p.b }, { a, b }); eq(p.cut, a + b); } },
  'ratio/unit': { bar: (h, { n, u, m }) => { list(boxes(h, 'a'), Array(n).fill(u)); list(boxes(h, 'c'), [u]); list(boxes(h, 'b'), Array(m).fill(u)); }, table: (h, { n, u, m }) => { const c = all(h, /<td class="an (\w*)" style="[^"]*">(\d+)</g).map(x => [x[1], +x[2]]), k = Math.max(n, m), row = /<th>\w+<\/th><td/.test(h), [x, y] = row ? [c.slice(0, k), c.slice(k)] : [c.filter((_, i) => i % 2 === 0), c.filter((_, i) => i % 2)]; eq(x.length, k); x.forEach((q, i) => { eq(q[1], i + 1); eq(y[i][1], (i + 1) * u); }); eq(x.find(q => q[0] === 'mb')[1], m); eq(y.find(q => q[0] === 'mc')[1], m * u); } },
  'powers/squares': { area: (h, { n }) => eq(squares(h).c, n * n), odd: (h, { n }) => { const r = tags(h, 'rect', 'an'), s = r[0].width; eq(r.length, n * n); range(n).forEach(k => eq(r.filter(q => Math.round((Math.max(q.x, q.y) - 1) / s) === k).length, 2 * k + 1, `layer ${k + 1}:`)); }, rows: (h, { n }) => array(h, n, n) },
  'powers/cubes': { cubes: (h, { n }) => eq(count(h, '<path'), 3 * n * n), layers: (h, { n }) => { eq(figures(h).length, n); figures(h).forEach(f => tiles(f, n, n)); } },
  'powers/any': { bar: (h, { a, n }) => { list(all(h, /<b>([\d,]+)<\/b><\/div>/g).map(m => val(m[1])), range(n + 1).map(i => a ** i)); if (a > 1) list(all(h, /<i style="width:([\d.e-]+)%/g).map(m => +m[1]), range(n + 1).map(i => Math.max(1, 100 * a ** i / a ** Math.max(n, 1)))); }, tree: (h, { a, n }) => eq(tree(h, true).ends.length, a ** n) },
  'average/average': {
    towers: (h, s) => { const v = range(5).map(i => s['v' + i]), r = tags(h, 'rect'); v.forEach((x, i) => eq(r.filter(q => +q.x === 20 + i * 75).length, x)); near((230 - h.match(/M8 ([\d.]+)H/)[1]) / 22, sum(v) / 5, 'mean line:', 0.01); }, level: (h, s) => { const m = sum(range(5).map(i => s['v' + i])) / 5, r = tags(h, 'rect'); range(5).forEach(i => near(sum(r.filter(q => +q.x === 20 + i * 75).map(q => (+q.height + 2) / 22)), m, 'shared tower:', 0.01)); },
    seesaw: (h, s) => { const v = range(5).map(i => s['v' + i]), t = words(h).filter(w => w['font-size'] === '14').map(w => [+w.x, val(w.t)]), at = x => t[0][1] + (x - t[0][0]) * (t[10][1] - t[0][1]) / (t[10][0] - t[0][0]); list(tags(h, 'circle').map(c => at(c.cx)), v, 'weights:'); near(at(h.match(/d="M([\d.]+) 150l-17 26h34z"/)[1]), sum(v) / 5, 'balances at', 0.01); }
  },
  'shapes/rectangle': { area: (h, { l, w }) => tiles(h, l, w), rope: (h, { l, w }) => bars(h, [[[l, 'a'], [w, 'b'], [l, 'a'], [w, 'b']], [[2 * (l + w), 'c']]]) },
  'shapes/triangle': { area: (h, { b, h: H, t }) => { const m = h.match(/d="M0 ([\d.]+)L([\d.]+) 0L([\d.]+) [\d.]+Z"/).slice(1).map(Number), s = m[2] / b; near(m[0] / s, H); near(m[1] / s, t); }, two: (h, { b, h: H, t }) => { const m = h.match(/d="M0 ([\d.]+)L([\d.]+) 0L([\d.]+) [\d.]+Z"/).slice(1).map(Number), n = h.match(/d="M([\d.]+) 0H([\d.]+)L([\d.]+) ([\d.]+)Z"/).slice(1).map(Number), s = m[2] / b; near(m[0] / s, H); near(m[1] / s, t); near((n[1] - n[0]) / s, b, 'second triangle:', 0.01); near(n[2], m[2]); } },
  'shapes/circle': { area: (h, { r }) => eq(count(h.match(/<path d="([^"]*)"/)[1], 'M'), 2 * (2 * r + 1)), slices: h => eq(count(h, 'Z" fill='), 16), rope: (h, { r }) => bars(h, [[[Math.PI * 2 * r, 'b']], [[2 * r, 'a'], [2 * r, 'a'], [2 * r, 'a'], [(Math.PI - 3) * 2 * r, 'c']]]) },
  'shapes/box': { cubes: (h, { l, w, h: H }) => { eq(count(h, `fill="${HEX.c}"`), l * H); eq(count(h, 'fill="#0b6242"'), w * H); eq(count(h, 'fill="#5cc79b"'), l * w); }, layers: (h, { l, w, h: H }) => { eq(figures(h).length, H); figures(h).forEach(f => { tiles(f, l, w); eq(val(f.split('<figcaption>')[1].split('<')[0]), l * w); }); } }
};
function boxed(h, cls) { return all(h, new RegExp(`<span class="an f-${cls}"[^>]*>([\\d.,]+)</span>`, 'g')).map(m => val(m[1])); }

/* ---------- the picture that helps with a question ---------- */
const chips = h => all(h, /<span class="an[^"]*"[^>]*>([\d,]+|[×…])<\/span>/g).map(m => (/\d/.test(m[1]) ? val(m[1]) : m[1]));
const pairOf = (h, s) => { const r = rows(h); same(pieces(r[0]), { a: s.an }); eq(cells(r[0]), s.ad); same(pieces(r[1]), { b: s.bn }); eq(cells(r[1]), s.bd); }, blanks = (h, c) => count(h, `class="an f-${c}"`);
const use = (lesson, way) => (h, s) => LOOKS[lesson][way](h, s), sums = h => sum(all(h, /<small>(\d+) × (\d+)<\/small>/g).map(m => m[1] * m[2]));
const HINTS = {
  'count/count': (h, { n }) => (n <= 20 ? same(circles(h), { c: n }) : eq(blocks(h).all, n)), 'more-less/compare': (h, s) => use('more-less/compare', Math.max(s.a, s.b) <= 10 ? 'things' : 'bar')(h, s),
  'make-ten/make': (h, { w, a }) => { if (w > 20) { bars(h, [[[w, 'c']], [[a, 'a']]]); return; } same(circles(h), { a }); eq(svgs(h).length, Math.ceil(w / 10)); },
  'add/whole': (h, { a, b }) => (a + b <= 20 ? same(things(h), { a, b }) : list(rows(h).map(r => blocks(r).all), [a, b])), 'add/integers': (h, { a }) => path(line(h), [0, a]), 'add/decimals': use('add/decimals', 'grid'), 'add/fractions': pairOf,
  'subtract/whole': (h, { a, b }) => (a <= 20 ? same(things(h), { a: a - b, gone: b }) : list(rows(h).map(r => blocks(r).all), [a, b])), 'subtract/integers': (h, { a }) => path(line(h), [0, a]), 'subtract/decimals': (h, { a, b }) => same(squares(h), { a: hundred(a) - hundred(b), gone: hundred(b) }), 'subtract/fractions': pairOf,
  'multiply/whole': (h, { a, b }) => (a <= 12 && b <= 12 ? array(h, a, b) : eq(sums(h), a * b)), 'multiply/integers': (h, { a, b }) => signs(h, a, b), 'multiply/decimals': use('multiply/decimals', 'area'), 'multiply/fractions': use('multiply/fractions', 'area'),
  'divide/whole': (h, { a, b }) => { if (a > 30) { list(chips(h), steps(12, b).slice(1)); return; } same(things(h), { a }); eq(count(h, 'class="plate"'), b); }, 'divide/integers': (h, { a, b }) => signs(h, a, b), 'divide/decimals': (h, { a, b }) => { const l = line(h); path(l, [0, b]); points(l, [['a', a]]); }, 'divide/fractions': pairOf,
  'place-value/digits': use('place-value/digits', 'counters'), 'place-value/shift': (h, { a }) => near(+all(h.split('<tr>').slice(2)[0], /<td class="([^"]*)">(\d?)<\/td>/g).reduce((t, m) => t + m[2] + (m[1].includes('pt') ? '.' : ''), ''), a),
  'place-value/rounding': (h, { a, k }) => { const l = line(h), t = words(h).filter(w => w['font-size'] === '16' && (!w.fill || w.fill === HEX.ink)).map(w => val(w.t)); points(l, [['a', a]]); near(t[0], Math.floor(a / k) * k); near(t[t.length - 1], Math.floor(a / k) * k + k); },
  'integers/zero': (h, { n }) => { const l = line(h); path(l, [0, n]); points(l, [['a', n]]); }, 'integers/compare': use('integers/compare', 'line'), 'decimals/meaning': (h, s, q) => near(jugs(h), q, 'jug:'), 'decimals/compare': (h, { a, b }) => { const f = svgs(h); same(squares(f[0]), { a: hundred(a) }); same(squares(f[1]), { b: hundred(b) }); }, 'decimals/zoom': (h, { x }) => near(sum(Object.values(abacus(h))), x),
  'fractions/meaning': (h, { n, d }) => { same(pieces(h), { c: n }); eq(cells(h) % d, 0); }, 'fractions/equal': (h, { n, d, k }) => { same(pieces(h), { a: n }); eq(cells(h), d + d * k); }, 'fractions/compare': pairOf, 'same-amount/convert': (h, { p }) => same(squares(h), { c: p }),
  'factors/factors': (h, { n }) => figures(h).forEach(f => eq(tags(f, 'rect', 'an').length, n)), 'factors/multiples': (h, { n }) => list(chips(h).filter(x => x !== '…'), [n, 2 * n, 3 * n]), 'factors/hcf-lcm': (h, { a, b }, q, ask) => { const r = rows(h).map(chips); list(r[0], ask.includes('ighest') ? factorsOf(a) : steps(5, a).slice(1)); list(r[1], ask.includes('ighest') ? factorsOf(b) : steps(5, b).slice(1)); },
  'percent/of': (h, { p, n }) => { list(share(h).map(x => x[1]), [p]); under(h, n); }, 'percent/what': (h, { a, b }) => { list(share(h).map(x => x[1]), [a / b * 100]); under(h, b); }, 'percent/increase': (h, { a, p }) => { list(share(h).map(x => x[1]), [100, p]); under(h, a); }, 'percent/decrease': (h, { a, p }) => { list(share(h).map(x => x[1]), [100 - p, p].filter(Boolean)); under(h, a); },
  'order/times-first': use('order/times-first', 'things'), 'order/brackets': use('order/brackets', 'rows'), 'order/long': (h, s) => assert(text(h).replace(/&nbsp;/g, ' ').includes(`${s.a} + ${s.b} × (${s.c} − ${s.d})²`)), 'ratio/share': (h, { a, b }) => { eq(blanks(h, 'a'), a); eq(blanks(h, 'b'), b); },
  'ratio/unit': (h, { n, u, m }) => { eq(blanks(h, 'a'), n); eq(blanks(h, 'b'), m); eq(val(h.match(/class="row-l">(.*?)<\/div>/)[1]), n * u); }, 'powers/squares': (h, { n }) => array(h, n, n), 'powers/cubes': use('powers/cubes', 'layers'), 'powers/any': (h, { a, n }) => { const c = chips(h); eq(c.length, 2 * n - 1); c.forEach((x, i) => eq(x, i % 2 ? '×' : a)); },
  'average/average': (h, s) => { const r = tags(h, 'rect'), got = range(5).map(i => r.filter(q => +q.x === 20 + i * 75).length); list([...got].sort((x, y) => x - y), range(5).map(i => s['v' + i]).sort((x, y) => x - y)); }, 'shapes/rectangle': (h, { l, w }) => tiles(h, l, w),
  'shapes/triangle': (h, { b, h: H }) => use('shapes/triangle', 'area')(h, { b, h: H, t: Math.floor(b / 2) }), 'shapes/circle': (h, { r }) => LOOKS['shapes/circle'].area(h, { r }), 'shapes/box': (h, { l, w, h: H }) => { eq(figures(h).length, H); figures(h).forEach(f => tiles(f, l, w)); }
};

/* ---------- slides: every piece has one name, stays on the stage, and none goes missing ---------- */
const stages = h => all(h, /<svg class="stage" viewBox="0 0 ([\d.]+) ([\d.]+)"[^>]*>(.*?)<\/svg>/gs).map(m => ({ w: +m[1], h: +m[2], body: m[3], toks: all(m[3], /<g class="tok( gone)?" data-m="([^"]+)" transform="translate\(([\d.-]+) ([\d.-]+)\)"[^>]*>(.*?)<\/g>(?=<g|<path|<rect|<text|<ellipse|$)/gs).map(t => ({ gone: !!t[1], id: t[2], x: +t[3], y: +t[4], body: t[5] })) }));
const worth = t => { const b = attrs(t.body.match(/<rect ([^>]*)/)[1]), u = 10 * Math.min(b.width, b.height) > Math.max(b.width, b.height) ? 0 : 1, big = Math.max(b.width, b.height); return u ? 10 : big > 45 ? 100 : 1; };      // a brick: long = 10, big square = 100, small square = 1
const live = s => s.toks.filter(t => !t.gone).length;
const KEEPS = {                                                     // [numbers it holds for, what the pieces on a stage must come to]
  'count/count': [() => true, (st, { n }) => eq(st.toks.length, n)],
  'more-less/compare': [s => Math.max(s.a, s.b) <= 20, (st, { a, b }) => eq(st.toks.length, a + b)],
  'make-ten/make': [s => s.w <= 20, (st, { w, a }) => assert([a, w].includes(st.toks.length), `${st.toks.length} counters`)],
  'add/whole': [() => true, (st, { a, b }, i) => { if (a + b <= 20 && Math.min(a, b) <= 10) eq(st.toks.length, i ? a + b : a); else eq(sum(st.toks.map(worth)), a + b, 'blocks on the mat:'); }],
  'add/integers': [() => true, (st, { a, b }) => eq(sum(st.toks.filter(t => !t.gone).map(t => (t.id[0] === 'p' ? 1 : -1))), a + b)],
  'subtract/integers': [() => true, (st, { a, b }) => eq(sum(st.toks.filter(t => !t.gone).map(t => (t.id[0] === 'p' ? 1 : -1))), a - b)],
  'subtract/whole': [() => true, (st, { a, b }) => { if (a <= 20 && b <= 10) { eq(st.toks.length, a); assert([a, a - b].includes(live(st)), `${live(st)} left`); } else { eq(sum(st.toks.map(worth)), a, 'blocks on the mat:'); const left = sum(st.toks.filter(t => !t.gone).map(worth)); assert(left <= a && left >= a - b, `${left} left`); } }],
  'add/fractions': [() => true, (st, s, i) => { const { x, y } = fr(s); eq(st.toks.length, i ? x + y : x); }], 'subtract/fractions': [() => true, (st, s) => { const { x, y } = fr(s); assert([x, x + y, x - y].includes(st.toks.length), `${st.toks.length} pieces`); }],
  'multiply/whole': [s => s.a <= 12 && s.b <= 12, (st, { a, b }, i) => eq(st.toks.length, i ? a * b : b)], 'divide/whole': [s => Math.floor(s.a / s.b) < 10, (st, { a }) => eq(st.toks.length, a)],
  'ratio/share': [() => true, (st, { a, b, u }) => eq(st.toks.length % (a + b), 0) || assert([a + b, (a + b) * u].includes(st.toks.length), `${st.toks.length} pieces for ${u} groups`)],
  'average/average': [() => true, (st, s) => eq(st.toks.length, sum(range(5).map(i => s['v' + i])))]
};
function deck(id, s, b) {
  const list = SLIDES[id].show(s), keep = KEEPS[id];
  let at = 0;
  list.forEach(([say, pic], i) => {
    for (const st of stages(pic)) {
      const w = `slide ${i + 1}:`;
      eq(new Set(st.toks.map(t => t.id)).size, st.toks.length, `${w} two pieces with one name`);
      eq(count(st.body, 'data-m="'), st.toks.length, `${w} the test missed some pieces`);
      st.toks.forEach(t => assert(t.x >= 0 && t.x <= st.w && t.y >= 0 && t.y <= st.h, `${w} piece ${t.id} is off the stage at ${t.x}, ${t.y}`));
      if (keep && st.toks.length && keep[0](s)) { try { keep[1](st, s, at); } catch (e) { e.message = `${w} ${e.message}`; throw e; } at++; }
    }
    if (/class="me"/.test(pic) && /fill="none" stroke="#\w+" stroke-width="3.5"/.test(pic)) { const l = line(pic), last = l.hops[l.hops.length - 1], apart = l.hops.length > 1 && l.hops.every(x => x.from === last.from); if (!apart || Math.abs(last.from - l.me) > l.end) near(last.to, l.me, `slide ${i + 1}: the last hop ends where the marker is:`, l.end); }
  });
  return list.length;
}

/* ---------- run it ---------- */
let drawn = 0, slides = 0, hints = 0;
for (const t of TOPICS) for (const b of t.tabs) {
  if (!mine()) continue;
  const id = `${t.id}/${b.id}`, looks = LOOKS[id], seen = new Set(), states = [[{ ...b.init }, 'easy']];
  if (!looks) { attempt(id, () => assert.fail('no picture checks written')); continue; }
  for (const lv of ['easy', 'medium', 'hard']) {
    const lim = Object.fromEntries(b.controls.map(c => [c.key, limits(b, c, lv)]));
    for (let i = 0; i < 150; i++) states.push([randomState(b, lv), lv]);
    b.controls.map(c => { const l = lim[c.key]; return l.opts ? l.opts.map(o => o[0]) : [l.min, l.max]; }).reduce((acc, e) => acc.flatMap(x => e.map(v => [...x, v])), [[]])
      .forEach(c => { const s = { ...b.init }; b.controls.forEach((k, i) => { s[k.key] = c[i]; }); b.norm?.(s, b.controls[0].key, { ...b.init }, lv, lim); states.push([s, lv]); });
  }
  for (const [s] of states) for (const small of [false, true]) {
    setNarrow(small);
    for (const w of b.view(s).ways) { seen.add(w.id); attempt(id, () => { assert(looks[w.id], `no check written for the picture "${w.id}"`); looks[w.id](w.draw(), s); }, `${w.id} ${JSON.stringify(s)}: `); drawn++; }
  }
  for (const lv of ['easy', 'medium', 'hard']) for (let i = 0; i < 120; i++) { setNarrow(i % 2 === 1); const k = makeQuestion(b, lv); attempt(id, () => { assert(HINTS[id], 'no check written for the hint'); HINTS[id](k.hint, k.s, val(k.a), k.q); }, `hint for ${text(k.q)} ${JSON.stringify(k.s)}: `); hints++; }
  attempt(id, () => assert.deepEqual(Object.keys(looks).filter(w => !seen.has(w)), [], 'pictures never offered:'));
  for (const lv of ['easy', 'medium', 'hard']) for (let i = 0; i < 40; i++) { setNarrow(i % 2 === 1); const s = deckFor(b, id, lv, i > 0); attempt(id, () => { slides += deck(id, s, b); }, `slides ${JSON.stringify(s)}: `); }
}

/* ---------- written methods, line by line ---------- */
const lineOf = (h, cls) => all(h.match(new RegExp(`<tr class="${cls}">(.*?)</tr>`))[1], /<td>(.*?)<\/td>/g).slice(1).map(m => text(m[1])).filter(x => x !== '.');
const digits = (h, cls, p) => { const c = lineOf(h, cls); if (p && cls === 'carry') c.splice(c.length - p - 1, 1); return c.map(x => (x === '' ? 0 : +x)); };
if (part === 1) for (let a = 0; a <= 400; a++) for (let b = 0; b <= a; b += 3) for (const p of [0, 2]) attempt('column methods', () => {
  const h = colAdd(a, b, p), [k, x, y, z] = ['carry', 'a', 'b', 'c sum'].map(c => digits(h, c, p));
  z.forEach((d, i) => eq(x[i] + y[i] + k[i], d + 10 * (i ? k[i - 1] : 0), 'carrying'));
  const q = colSub(a, b, p), [t0, u, w, r] = ['carry', 'a', 'b', 'c sum'].map(c => lineOf(q, c)); if (p) t0.splice(t0.length - p - 1, 1);
  const top = t0.map((v, i) => +(v === '' ? u[i] || 0 : v));
  top.forEach((d, i) => eq(d - (w[i] || 0), +(r[i] || 0), 'borrowing')); eq(top.reduce((s, d) => s * 10 + d, 0), a, 'borrowing changed the number');
}, `${a} ${b} ${p}: `);
if (part === parts) for (let a = 1; a <= 144; a++) for (let b = 1; b <= 20; b++) for (const p of [0, 1, 2, 3, 4]) attempt('long division', () => {
  const l = longDivision(a, b, p).split('</tr>').slice(2, -1).map(text), rem = +l.pop();
  const takes = l.filter(x => x.includes('−')).map(x => +x.replace('−', '')), curs = l.filter(x => !x.includes('−')).map(Number);
  eq(takes.reduce((s, x) => s * 10 + x, 0), a * 10 ** p - rem, 'taken away'); assert(rem < b);
  takes.forEach((x, i) => { eq(x % b, 0); if (i) { const left = curs[i - 1] - x; assert(left >= 0 && left < b); eq(left, i < takes.length - 1 ? Math.floor(curs[i] / 10) : rem, 'bring down'); } });
}, `${a} ${b} ${p}: `);
if (part === parts) for (let a = 1; a <= 99; a++) for (let b = 1; b <= 99; b++) attempt('column multiplication', () => {
  const ps = all(colMul(a, b), /<tr class="part[^"]*">(.*?)<\/tr>/g).map(m => +text(m[1]).replace('+', ''));
  if (ps.length) assert.deepEqual(ps, [a * (b % 10), a * (b - b % 10)]);
}, `${a} ${b}: `);
finish(`${drawn} pictures and ${hints} hints read back and right, ${slides} slides followed piece by piece`);
