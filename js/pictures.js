/* More ways to see a number. Like js/core.js, everything here returns plain HTML/SVG strings. */
'use strict';

const TINT = { a: '#cfe0fa', b: '#fbd9cb', c: '#cfe8dc' };
const cross = (x, y, s, w = 3) => `<path d="M${r6(x)} ${r6(y)}l${s} ${s}m0 ${-s}l${-s} ${s}" fill="none" stroke="${HEX.b}" stroke-width="${w}"/>`;
const label = (x, y, t, { size = 17, fill = HEX.ink, at = 'middle', bold = 700 } = {}) => `<text x="${r6(x)}" y="${r6(y)}" text-anchor="${at}" font-size="${size}" font-weight="${bold}" fill="${fill}">${t}</text>`;

/* ---------- things to count, drawn in the colour of their number ---------- */
const THINGS = {
  star: c => `<path d="M20 2l5.3 11.6 12.7 1.3-9.5 8.4 2.8 12.4L20 29.3 8.700 35.700l2.8-12.4L2 14.9l12.7-1.300z" fill="${c}"/>`,
  balloon: c => `<path d="M20 32q-4 3 0 7" fill="none" stroke="${HEX.ink}" stroke-width="1.5"/><path d="M20 29l-4 5h8z" fill="${c}"/><ellipse cx="20" cy="16" rx="12.5" ry="15" fill="${c}"/><ellipse cx="15.5" cy="10" rx="3" ry="4.5" fill="#fff" opacity=".55"/>`,
  fish: c => `<path d="M27 20l11-10v20z" fill="${c}"/><path d="M2 20C8 7 24 7 31 20 24 33 8 33 2 20Z" fill="${c}"/><circle cx="10" cy="17" r="2.6" fill="#fff"/><path d="M18 12.5q5 7.5 0 15" fill="none" stroke="#fff" stroke-width="1.8"/>`,
  flower: c => `${[0, 72, 144, 216, 288].map(t => `<circle cx="20" cy="9.5" r="7.5" transform="rotate(${t} 20 20)" fill="${c}"/>`).join('')}<circle cx="20" cy="20" r="6" fill="#ffce3a"/>`,
  kite: c => `<path d="M20 28q7 3 1 6t1 5" fill="none" stroke="${HEX.ink}" stroke-width="1.8"/><path d="M20 1L33 14 20 29 7 14Z" fill="${c}"/><path d="M20 1V29M7 14H33" stroke="#fff" stroke-width="1.6"/>`,
  mango: c => `<path d="M14 7C25 3 37 12 34 24 31 35 17 39 9 32 1 24 4 11 14 7Z" fill="${c}"/><path d="M14 8q1-7 11-7-1 8-11 7z" fill="#4c9a2a"/><path d="M10 16q2-4 6-5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>`
};
const THING_NAMES = { star: ['star', 'stars'], balloon: ['balloon', 'balloons'], fish: ['fish||one', 'fish||many'], flower: ['flower', 'flowers'], kite: ['kite', 'kites'], mango: ['mango', 'mangoes'] };
let thing = 'mango';
const theThings = n => plural(n, ...THING_NAMES[thing]);
const newThing = () => { thing = pick(Object.keys(THINGS)); };
const oneThing = (cls, i, gone) => `<svg class="an thing${gone ? ' gone' : ''}" style="--i:${i}" viewBox="0 0 40 40" aria-hidden="true"><g${gone ? ' opacity=".35"' : ''}>${THINGS[thing](HEX[cls] || cls)}</g>${gone ? cross(7, 7, 26, 4) : ''}</svg>`;
const things = (n, cls, { gone = 0, start = 0 } = {}) => `<span class="things${n ? '' : ' zero'}" style="--k:${Math.min(5, Math.max(1, n))}">${n ? range(n).map(i => oneThing(cls, start + i, i >= n - gone)).join('') : none()}</span>`;
const sum = (...parts) => `<div class="sum">${parts.join('')}</div>`;
/* two rows matched one to one; the extra ones stand out */
const match = (a, b) => `<div class="match" style="--k:${Math.max(a, b, 1)}">${[[a, 'a', b], [b, 'b', a]].map(([n, cls, other]) => `<div class="things${n ? '' : ' zero'}">${range(n).map(i => `<span class="${i >= other ? 'extra' : ''}">${oneThing(cls, i * 2)}</span>`).join('') || none()}</div>`).join('')}</div>`;

/* ---------- fingers: ten places, each 'a' | 'b' | 'c' (up), 'x' (just folded) or empty (down) ---------- */
function hands(slots) {
  const finger = (v, i, n) => {
    const up = v && v !== 'x', paint = `fill="${up ? HEX[v] : v === 'x' ? TINT.b : '#e6ecf5'}" stroke="${v === 'x' ? HEX.b : HEX.ink}" stroke-width="2"`, tag = up ? `class="an up" style="--i:${n * 2}"` : v === 'x' ? 'class="folded"' : '';
    if (i === 4) return up ? `<rect ${tag} x="-4" y="38" width="12" height="34" rx="6" transform="rotate(-40 6 68)" ${paint}/>` : `<rect ${tag} x="4" y="54" width="14" height="13" rx="6" ${paint}/>`;
    const [x, y] = [[13, 13], [25, 6], [37, 10], [49, 20]][i];
    return up ? `<rect ${tag} x="${x}" y="${y}" width="12" height="${54 - y}" rx="6" ${paint}/>` : `<rect ${tag} x="${x}" y="38" width="12" height="16" rx="6" ${paint}/>`;
  };
  const one = h => `<svg viewBox="-20 0 84 96" style="width:${narrow ? 108 : 140}px" aria-hidden="true"><g${h ? ' transform="translate(44 0) scale(-1 1)"' : ''}>${[4, 0, 1, 2, 3].map(i => finger(slots[h * 5 + i], i, h * 5 + i)).join('')}<rect x="12" y="48" width="50" height="42" rx="14" fill="#e6ecf5" stroke="${HEX.ink}" stroke-width="2"/></g></svg>`;
  return `<div class="boards" role="img" aria-label="${T`${slots.filter(v => v && v !== 'x').length} {0:finger|fingers} up`}">${one(0)}${one(1)}</div>`;
}

/* ---------- ten frames: 'a' | 'b' | 'c' for a counter, 'x' for one that is taken away ---------- */
function tenFrames(cells, least = 1) {
  const s = cells.length > 20 ? (narrow ? 24 : 30) : 36, dot = s * 0.36;
  return `<div class="boards">${range(Math.max(least, Math.ceil(cells.length / 10))).map(f => svg(5 * s + 4, 2 * s + 4, range(10).map(i => {
    const v = cells[f * 10 + i], x = 2 + (i % 5) * s, y = 2 + Math.floor(i / 5) * s;
    return `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#fff" stroke="${HEX.ink}" stroke-width="2"/>${v ? `<circle ${an(f * 10 + i)} cx="${x + s / 2}" cy="${y + s / 2}" r="${dot}" fill="${v === 'x' ? TINT.b : HEX[v]}"/>` : ''}${v === 'x' ? cross(x + s / 4, y + s / 4, s / 2) : ''}`;
  }).join(''), T`Ten frame, ${Math.max(0, Math.min(10, cells.length - f * 10))} filled`)).join('')}</div>`;
}
const tally = (n, cls) => `<div class="tally">${range(Math.ceil(n / 5)).map(g => {
  const k = Math.min(5, n - g * 5);
  return `<svg viewBox="0 0 62 56" width="62" height="56" aria-hidden="true">${range(Math.min(4, k)).map(i => `<path ${an(g * 5 + i)} d="M${12 + i * 12} 6V50" stroke="${HEX[cls]}" stroke-width="5" stroke-linecap="round"/>`).join('')}${k === 5 ? `<path ${an(g * 5 + 4)} d="M4 44L56 12" stroke="${HEX[cls]}" stroke-width="5" stroke-linecap="round"/>` : ''}</svg>`;
}).join('') || none()}</div>`;

/* ---------- bars drawn to scale. rows: lists of [size, colour, label]; 'x' = taken away ---------- */
function model(rows, units) {
  const len = r => r.reduce((t, p) => t + p[0], 0), all = Math.max(...rows.map(len)), wide = narrow ? 240 : 600;
  let i = 0;
  return `<div class="model">${rows.map(r => `<div class="mrow">${r.filter(p => p[0] > 0).map(([v, cls, t = '']) => `<span class="an m-${cls}${units ? ' units' : ''}" style="flex:${r6((v / all) * 100)} 1 0;--i:${i++ * 4};--u:${r6(v)}">${(v / all) * wide > String(t).replace(/<[^>]+>/g, '').length * 11 + 5 ? `<b>${t}</b>` : ''}</span>`).join('')}${all - len(r) > 1e-9 ? `<span class="m-off" style="flex:${r6((1 - len(r) / all) * 100)} 1 0"></span>` : ''}</div>`).join('')}</div>`;
}

/* ---------- part, part, whole. Each is [text, colour] ---------- */
function bond(whole, left, right, sign = '+') {
  const ball = (x, y, [t, c], i) => `<g ${an(i)}><circle cx="${x}" cy="${y}" r="42" fill="${HEX[c]}"/>${label(x, y + 9, t, { size: String(t).length > 4 ? 18 : 27, fill: '#fff' })}</g>`;
  return svg(300, 204, `<path d="M150 50L64 156M150 50L236 156" stroke="${HEX.line}" stroke-width="7"/>${ball(64, 156, left, 0)}${ball(236, 156, right, 4)}${label(150, 166, sign, { size: 32 })}${ball(150, 48, whole, 8)}`, T`${whole[0]} on top, joined to ${left[0]} and ${right[0]}`);
}

/* ---------- scales. Each side: { n, cubes: [colours], text: [[text, colour], …] } ---------- */
function balance(left, right) {
  const turn = Math.sign(r6(right.n - left.n)) * 9 * Math.PI / 180, L = 104, k = 14;
  const pan = (s, dir, start) => {
    const x = r6(170 + dir * L * Math.cos(turn)), y = r6(34 + dir * L * Math.sin(turn)), py = r6(y + 84);
    return `<path d="M${x} ${y}L${r6(x - 48)} ${py}M${x} ${y}L${r6(x + 48)} ${py}" stroke="${HEX.ink}" stroke-width="2"/>${s.cubes.map((c, i) => `<rect class="an cube" style="--i:${start + i}" x="${r6(x - 2.5 * k + (i % 5) * k)}" y="${r6(py - k - Math.floor(i / 5) * k)}" width="${k}" height="${k}" fill="${HEX[c]}" stroke="#fff" stroke-width="1.5"/>`).join('')}
      <path d="M${r6(x - 54)} ${py}h108q-10 17-54 17t-54-17z" fill="${HEX.ink}"/><text x="${x}" y="${r6(py + 44)}" text-anchor="middle" font-size="22" font-weight="700">${s.text.map(([t, c]) => `<tspan fill="${HEX[c] || HEX.ink}">${t}</tspan>`).join(' ')}</text>`;
  };
  return svg(340, 204, `<path d="M170 34V188" stroke="${HEX.ink}" stroke-width="7"/><rect x="128" y="184" width="84" height="12" rx="5" fill="${HEX.ink}"/><path d="M${r6(170 - L * Math.cos(turn))} ${r6(34 - L * Math.sin(turn))}L${r6(170 + L * Math.cos(turn))} ${r6(34 + L * Math.sin(turn))}" stroke="${HEX.ink}" stroke-width="7" stroke-linecap="round"/><circle cx="170" cy="34" r="8" fill="#ffce3a" stroke="${HEX.ink}" stroke-width="2.5"/>${pan(left, -1, 0)}${pan(right, 1, left.cubes.length)}`,
    turn ? T('Scales tipping down on the heavier side') : T('Scales in balance'));
}

/* ---------- bead abacus. cols: [{ name, beads: [colours] }], biggest place first; point = column the decimal point follows ---------- */
function abacus(cols, point = -1) {
  const gap = Math.min(narrow ? 74 : 92, (narrow ? 300 : 560) / cols.length), h = 15, most = Math.max(9, ...cols.map(c => c.beads.length)), H = most * h + 24, W = cols.length * gap + 16;
  const tight = Math.max(...cols.map(c => c.name.length)) * 8.4 > gap;             // long names take turns on two lines
  return svg(W, H + (tight ? 60 : 44), cols.map((c, i) => {
    const x = 8 + gap * (i + 0.5), w = Math.min(44, gap - 8);
    return `<path d="M${x} 8V${H}" stroke="${HEX.ink}" stroke-width="5" stroke-linecap="round"/>${c.beads.map((b, j) => `<rect class="an bead" style="--i:${j}" x="${r6(x - w / 2)}" y="${H - (j + 1) * h}" width="${w}" height="${h - 1.5}" rx="6.5" fill="${HEX[b]}"/>`).join('')}${label(x, H + (tight && i % 2 ? 52 : 36), c.name, { size: gap < 60 ? 11 : tight ? 12 : 14, bold: 500 })}`;
  }).join('') + `<rect x="2" y="${H}" width="${W - 4}" height="14" rx="4" fill="#8a5a34"/>` + (point >= 0 ? `<circle cx="${r6(8 + gap * (point + 1))}" cy="${H + 7}" r="5" fill="#ffce3a"/>` : ''), T('Abacus with beads on rods'));
}

/* ---------- equal groups on plates ---------- */
const plates = (counts, { cls = 'c', order = (g, i) => g * 3 + i } = {}) => {
  const icons = counts.reduce((t, n) => t + n, 0) <= 40;
  return `<div class="plates">${counts.map((n, g) => {
    const across = icons ? Math.min(5, Math.max(2, Math.ceil(Math.sqrt(n)))) * 32 : Math.max(5, Math.ceil(Math.sqrt(n) * 1.3)) * 18;
    return `<div class="plate" style="width:${across + 26}px"><span class="${icons ? 'pile' : 'dots'}">${range(n).map(i => (icons ? oneThing(cls, order(g, i)) : `<span class="dot an d${cls}" style="--i:${order(g, i)}"></span>`)).join('')}</span><small>${n}</small></div>`;
  }).join('')}</div>`;
};

/* ---------- a lift: start on one floor, ride up or down ---------- */
function lift(from, by) {
  const to = from + by, hi = Math.max(from, to, 1) + 1, lo = Math.min(from, to, -1) - 1, h = 24, y = v => 8 + (hi - v) * h, mid = v => y(v) + h / 2;
  let g = `<rect x="70" y="8" width="120" height="${(hi + 1) * h}" fill="#eef4fb"/><rect x="70" y="${y(0) + h}" width="120" height="${-lo * h}" fill="#efe3d3"/>`;
  for (let v = hi; v >= lo; v--) g += `<path d="M70 ${y(v)}H190" stroke="${HEX.line}"/>${label(60, mid(v) + 6, num(v), { size: 15, at: 'end', bold: v === 0 ? 800 : 500 })}`;
  g += `<path d="M14 ${y(0) + h}H250" stroke="#4c9a2a" stroke-width="5"/>`;
  const car = (v, c, i, x) => `<rect ${an(i)} x="${x}" y="${y(v) + 2}" width="32" height="${h - 4}" rx="4" fill="${HEX[c]}"/>`;
  g += car(from, 'a', 0, 92) + (by ? `<path ${an(4)} d="M206 ${mid(from)}V${mid(to)}" stroke="${HEX.b}" stroke-width="5"/><path ${an(5)} d="M206 ${mid(to) + (by > 0 ? -7 : 7)}l-9 ${by > 0 ? 13 : -13}h18z" fill="${HEX.b}"/>${label(222, (mid(from) + mid(to)) / 2 + 6, (by > 0 ? '+' : '') + num(by), { at: 'start', fill: HEX.b })}` : '') + car(to, 'c', 8, 136);
  return svg(270, y(lo) + h + 8, g, T`Lift going from floor ${num(from)} to floor ${num(to)}`);
}

/* ---------- everyday measures ---------- */
const battery = p => svg(252, 112, `<rect x="4" y="8" width="222" height="96" rx="14" fill="#fff" stroke="${HEX.ink}" stroke-width="5"/><rect x="228" y="38" width="18" height="36" rx="5" fill="${HEX.ink}"/><rect class="an level" style="--i:0" x="13" y="17" width="${r6(204 * p / 100)}" height="78" fill="${HEX.c}"/>${range(9).map(i => `<path d="M${r6(13 + 20.4 * (i + 1))} 17V95" stroke="#fff" stroke-width="2"/>`).join('')}${p >= 40 ? label(13 + 102 * p / 100, 66, p + '%', { size: 28, fill: '#fff' }) : label(22 + 204 * p / 100, 66, p + '%', { size: 28, at: 'start' })}`, T`Battery ${p}% full`);
function jug(n, d, marks = []) {                                    // n parts out of d, over as many jugs as it takes; marks: [[part, text]]
  const jugs = Math.max(1, Math.ceil(n / d - 1e-9));
  return `<div class="boards">${range(jugs).map(k => {
    const full = Math.min(1, Math.max(0, (n - k * d) / d)), y = v => 178 - v * 156;
    return svg(150, 192, `<rect class="an level" style="--i:${k * 3}" x="24" y="${r6(y(full))}" width="86" height="${r6(full * 156)}" fill="#5b9bf0"/>${d <= 24 ? range(d + 1).map(i => `<path d="M24 ${r6(y(i / d))}h${i % 5 && d >= 10 ? 14 : 26}" stroke="${HEX.ink}" stroke-width="1.8"/>`).join('') : ''}<path d="M24 12V178H110V12M110 44h20v70h-20" fill="none" stroke="${HEX.ink}" stroke-width="4.5" stroke-linejoin="round"/>${marks.map(([i, t]) => label(19, y(i / d) + 5, t, { size: 13, at: 'end', bold: 600 })).join('')}`, T`Jug filled to ${num(full)}`, narrow ? (jugs > 1 ? 104 : 126) : 150);
  }).join('')}</div>`;
}
function ruler(parts, max) {                                        // parts: [[size in cm, colour]], laid end to end
  const W = narrow ? 320 : 640, s = (W - 32) / max;
  let at = 16, g = '';
  parts.forEach(([v, c], i) => { g += `<rect class="an length" style="--i:${i * 5}" x="${r6(at)}" y="6" width="${r6(v * s)}" height="34" fill="${HEX[c]}" stroke="#fff" stroke-width="1.5"/>`; at += v * s; });
  g += `<rect x="4" y="44" width="${W - 8}" height="58" rx="5" fill="#ffe9a8" stroke="${HEX.ink}" stroke-width="2"/>`;
  range(max * 10 + 1).forEach(i => { g += `<path d="M${r6(16 + i * s / 10)} 44v${i % 10 === 0 ? 26 : i % 5 === 0 ? 19 : 12}" stroke="${HEX.ink}" stroke-width="${i % 10 ? 1.2 : 2.4}"/>${i % 10 ? '' : label(16 + i * s / 10, 92, i / 10, { size: 17 })}`; });
  return svg(W, 106, g, T`Ruler with ${num(parts.reduce((t, p) => t + p[0], 0))} {0:centimetre|centimetres} measured`);
}

/* ---------- fractions on a number line ---------- */
const svgFr = (x, y, n, d, fill, size = 16) => `<g fill="${fill}" font-weight="700">${[[n, y - 4], [d, y + size]].map(([t, v]) => `<text x="${r6(x)}" y="${r6(v)}" text-anchor="middle" font-size="${size}" fill="${fill}">${t}</text>`).join('')}<path d="M${r6(x - 5 * Math.max(String(n).length, String(d).length) - 2)} ${y}h${10 * Math.max(String(n).length, String(d).length) + 4}" stroke="${fill}" stroke-width="2"/></g>`;
/* marks: [{ n, d, cls, up }], hops: [{ from, to (as numbers), n, d, cls }] */
function fracLine(top, marks, hops = []) {
  const up = h => (h.to < h.from ? 84 : 0);                           // a hop back goes above the hop it undoes
  const W = narrow ? 320 : 640, pad = 24, X = v => r6(pad + (v / top) * (W - 2 * pad)), base = hops.length ? 104 + Math.max(...hops.map(up)) : 72;
  const cuts = [...new Set([...marks, ...hops].map(m => m.d))].filter(d => d * top <= 48);
  let g = `<path d="M6 ${base}H${W - 6}" stroke="${HEX.ink}" stroke-width="2.5"/>`;
  cuts.forEach((d, k) => range(d * top + 1).forEach(i => { g += `<path d="M${X(i / d)} ${base - (k ? 0 : 7)}v7" stroke="${HEX.ink}" stroke-width="1.4"/>`; }));
  range(top + 1).forEach(i => { g += `<path d="M${X(i)} ${base - 11}v22" stroke="${HEX.ink}" stroke-width="3.2"/>${label(X(i), base + 28, i, { size: 16, bold: 600 })}`; });
  hops.forEach((h, i) => {
    const [x1, x2] = [X(h.from), X(h.to)], w = Math.abs(x2 - x1), dir = Math.sign(x2 - x1), ht = Math.min(38, 14 + w * 0.3), y = base - 8 - up(h), col = HEX[h.cls];
    if (w < 0.5) return;
    g += `<g ${an(i * 6)}>${up(h) ? `<path d="M${x1} ${y}V${base}M${x2} ${y}V${base}" stroke="${col}" stroke-dasharray="3 4"/>` : ''}<path d="M${x1} ${y}C${r6(x1 + dir * w * 0.2)} ${r6(y - ht * 1.33)} ${r6(x2 - dir * w * 0.2)} ${r6(y - ht * 1.33)} ${x2} ${y}" fill="none" stroke="${col}" stroke-width="3.5"/><path d="M${x2} ${y + 2}l${-5 - dir * 3} -10h10z" fill="${col}"/>${h.n === undefined ? '' : svgFr((x1 + x2) / 2, y - ht - 24, h.n, h.d, col, 15)}</g>`;
  });
  marks.forEach((m, i) => {
    const x = X(m.n / m.d), col = HEX[m.cls], whole = m.n % m.d === 0;                        // on a whole number, leave the number under it clear
    g += `<g ${an(i * 5 + hops.length * 6)}>${whole && !m.up ? '' : `<path d="M${x} ${base}V${m.up ? base - 26 : base + 40}" stroke="${col}" stroke-width="2"/>`}<circle class="mark" data-v="${r6(m.n / m.d)}" cx="${x}" cy="${base}" r="8" fill="${col}" stroke="#fff" stroke-width="2"/>${m.n ? svgFr(x, m.up ? base - 46 : base + 56, m.n, m.d, col) : ''}</g>`;
  });
  return svg(W, base + (marks.some(m => !m.up) ? 78 : 38), g, T`Number line from 0 to ${top} with fractions marked`);
}

/* ---------- a hill: the ball rolls down to the nearer number ---------- */
function hill(a, lo, hi, to) {
  const x = t => r6(34 + t * 252), y = t => r6(148 - 44 * (1 - Math.cos(2 * Math.PI * t))), t = (a - lo) / (hi - lo), end = to === hi ? 1 : 0;
  const path = (p, q, up) => range(41).map(i => { const v = p + (q - p) * i / 40; return `${i ? 'L' : 'M'}${x(v)} ${r6(y(v) - up)}`; }).join('');
  return svg(320, 192, `<path d="${path(0, 1, 0)}V164H34Z" fill="#dcebd2"/><path d="${path(0, 1, 0)}" fill="none" stroke="#4c9a2a" stroke-width="5"/>${t > 0 && t < 1 ? `<path ${an(4)} d="${path(t, end ? 0.97 : 0.03, 24)}" fill="none" stroke="${HEX.b}" stroke-width="3" stroke-dasharray="6 6"/><circle ${an(8)} cx="${x(end)}" cy="${y(end) - 12}" r="10" fill="${HEX.c}"/>` : ''}
    <circle class="an ball" style="--i:0" cx="${x(t)}" cy="${r6(y(t) - 13)}" r="12" fill="${HEX.a}"/>${label(x(t), y(t) - 34, num(a), { fill: HEX.a, size: 18 })}${label(160, 94, num((lo + hi) / 2), { size: 15, bold: 500 })}${label(x(0), 186, num(lo), { fill: to === lo ? HEX.c : HEX.ink })}${label(x(1), 186, num(hi), { fill: to === hi ? HEX.c : HEX.ink })}`, T`Hill between ${num(lo)} and ${num(hi)}, with a ball at ${num(a)}`);
}

/* ---------- trees. A node is { t: text, cls, op, kids }; up = leaves on top, answer at the bottom ---------- */
function tree(root, { up = false, side } = {}) {
  let leaves = 0, deep = 0;
  const all = [], place = (n, d) => { n.d = d; deep = Math.max(deep, d); (n.kids || []).forEach(k => place(k, d + 1)); n.x = n.kids ? (n.kids[0].x + n.kids[n.kids.length - 1].x) / 2 : leaves++; all.push(n); };
  place(root, 0);
  const l = side ? 52 : 0, W = (narrow ? 320 : 580) - l, R = Math.min(24, Math.max(4, ((W - 8) / leaves) * 0.42)), gap = Math.min(84, (W - 2 * R - 8) / Math.max(1, leaves - 1)), dy = Math.max(46, R * 3);
  const X = n => r6(l + 4 + R + n.x * gap), Y = d => r6(4 + R + (up ? deep - d : d) * dy);
  const lines = all.flatMap(n => (n.kids || []).map(k => `<path ${an((up ? deep - k.d : k.d) * 5)} d="M${X(n)} ${Y(n.d)}L${X(k)} ${Y(k.d)}" stroke="${HEX.line}" stroke-width="${R > 12 ? 4 : 2}"/>`)).join('');
  const dots = all.map(n => `<g ${an((up ? deep - n.d : n.d) * 5 + 1)}><circle class="node n-${n.kids ? 'join' : 'leaf'}" cx="${X(n)}" cy="${Y(n.d)}" r="${r6(R)}" fill="${HEX[n.cls]}"/>${R > 12 && n.t !== undefined ? label(X(n), Y(n.d) + 6, n.t, { size: String(n.t).length > 3 ? 13 : 17, fill: '#fff' }) : ''}</g>${!n.op ? '' : n.kids.length > 1 ? label(X(n), Y(n.d + 1) + 8, n.op, { size: 24 }) : label(X(n) + 9, (Y(n.d) + Y(n.d + 1)) / 2 + 11, n.op, { size: 26, at: 'start' })}`).join('');
  return svg(l + (leaves - 1) * gap + 2 * R + 8, deep * dy + 2 * R + 8, lines + dots + (side ? side.map((t, d) => label(l - 8, Y(d) + 6, t, { at: 'end', size: 16 })).join('') : ''), T('Tree diagram'));
}

/* ---------- prime factors in two overlapping circles ---------- */
const venn = (a, b, left, both, right) => {
  const stack = (list, x, c) => list.map((v, i) => label(x, 104 + (i - (list.length - 1) / 2) * 28 + 7, v, { size: 21, fill: HEX[c] })).join('');
  return svg(330, 206, `<circle cx="120" cy="112" r="88" fill="${TINT.a}" opacity=".8"/><circle cx="210" cy="112" r="88" fill="${TINT.b}" opacity=".7"/><circle cx="120" cy="112" r="88" fill="none" stroke="${HEX.a}" stroke-width="3.5"/><circle cx="210" cy="112" r="88" fill="none" stroke="${HEX.b}" stroke-width="3.5"/>${label(44, 22, a, { size: 22, fill: HEX.a })}${label(286, 22, b, { size: 22, fill: HEX.b })}<g class="left">${stack(left, 74, 'a')}</g><g class="both">${stack(both, 165, 'c')}</g><g class="right">${stack(right, 256, 'b')}</g>`, T`Prime factors of ${a} and ${b} in overlapping circles`);
};
/* factor pairs joined by arcs */
function rainbow(f) {
  const n = f.length, W = narrow ? 320 : 560, gap = Math.min(70, (W - 48) / Math.max(1, n - 1)), X = i => r6(24 + i * gap), high = Math.min(120, 14 + ((n - 1) * gap) / 2);
  return svg(48 + (n - 1) * gap, high + 42, range(Math.floor(n / 2)).map(i => { const w = X(n - 1 - i) - X(i), c = HEX['abc'[i % 3]]; return `<path ${an(i * 4)} data-arc="${f[i]}" d="M${X(i)} ${high + 6}A${r6(w / 2)} ${r6(Math.min(high - 4, w / 2))} 0 0 1 ${X(n - 1 - i)} ${high + 6}" fill="none" stroke="${c}" stroke-width="5"/>`; }).join('') +
    f.map((v, i) => { const mid = n % 2 && i === (n - 1) / 2, c = mid ? HEX.ink : HEX['abc'[Math.min(i, n - 1 - i) % 3]]; return label(X(i), high + 30, v, { size: 19, fill: c }); }).join(''), T`Factor pairs of ${f[n - 1]} joined by arcs`);
}

/* ---------- averages ---------- */
function towers(v, line, even) {                                    // line = the mean, even = the height after sharing out
  const u = 22, H = 10 * u, W = 400, tall = even === undefined ? v : v.map(() => even);
  let g = '';
  tall.forEach((x, i) => {
    range(Math.ceil(x - 1e-9)).forEach(j => { const h = Math.min(1, x - j); g += `<rect ${an(j)} x="${20 + i * 75}" y="${r6(H - (j + h) * u + 10)}" width="56" height="${r6(h * u - 2)}" rx="3" fill="${even !== undefined ? HEX.c : line === undefined || j + 1 <= line + 1e-9 ? HEX.a : HEX.b}"/>`; });
    g += label(48 + i * 75, H + 30, num(x));
  });
  if (line !== undefined) g += `<path d="M8 ${r6(H - line * u + 10)}H${W - 8}" stroke="${HEX.c}" stroke-width="4" stroke-dasharray="9 6"/>`;
  return svg(W, H + 40, g, line === undefined ? T`Five towers of heights ${tall.map(num).join(', ')}` : T`Five towers of heights ${tall.map(num).join(', ')} with a line at ${num(line)}`);
}
function seesaw(v, m, top = 10) {
  const W = narrow ? 320 : 560, X = x => r6(22 + (x / top) * (W - 44)), base = 118, seen = {};
  return svg(W, 196, v.map((x, i) => { seen[x] = (seen[x] || 0) + 1; return `<circle ${an(i * 3)} data-w="${x}" cx="${X(x)}" cy="${base - 13 - (seen[x] - 1) * 21}" r="10" fill="${HEX.a}"/>`; }).join('') + `<path d="M8 ${base}H${W - 8}" stroke="${HEX.ink}" stroke-width="6" stroke-linecap="round"/>${range(top + 1).map(i => `<path d="M${X(i)} ${base}v8" stroke="${HEX.ink}" stroke-width="2"/>${label(X(i), base + 25, i, { size: 14, bold: 500 })}`).join('')}<path ${an(18)} d="M${X(m)} ${base + 32}l-17 26h34z" fill="${HEX.c}"/>${label(X(m), base + 76, num(m), { fill: HEX.c })}`, T`Dots on a see-saw that balances at ${num(m)}`);
}

/* ---------- area and solid shapes ---------- */
const unitSize = (n, across) => fit(Math.min(50, Math.max(34, 200 / n)), across);           // a few squares can be big ones
function unitRect(l, w, { s = unitSize(Math.max(l, w), l + 1), top = 'a', side = 'b' } = {}) {   // l squares across, w squares down
  return svg(l * s + 44, w * s + 40, `<g transform="translate(34 30)">${range(w).map(j => range(l).map(i => `<rect ${an(j * 3 + i)} x="${r6(i * s)}" y="${r6(j * s)}" width="${r6(s)}" height="${r6(s)}" fill="#bfe8d6" stroke="#fff"/>`).join('')).join('')}<path d="M0 0H${r6(l * s)}M0 ${r6(w * s)}H${r6(l * s)}" stroke="${HEX[top]}" stroke-width="6"/><path d="M0 0V${r6(w * s)}M${r6(l * s)} 0V${r6(w * s)}" stroke="${HEX[side]}" stroke-width="6"/>${label(l * s / 2, -11, l, { fill: HEX[top] })}${label(-12, w * s / 2 + 6, w, { fill: HEX[side], at: 'end' })}</g>`, T`Rectangle ${l} by ${w}`);
}
const layers = (l, w, h) => `<div class="boards">${range(h).map(k => { const s = Math.min(34, (narrow && h > 2 ? 84 : 132) / Math.max(l, w)); return `<figure>${svg(l * s + 2, w * s + 2, range(w).map(j => range(l).map(i => `<rect ${an(k * 4)} x="${r6(1 + i * s)}" y="${r6(1 + j * s)}" width="${r6(s)}" height="${r6(s)}" fill="${k % 2 ? '#5cc79b' : HEX.c}" stroke="#fff"/>`).join('')).join(''), T`Layer ${k + 1}`)}<figcaption>${l * w}</figcaption></figure>`; }).join('')}</div>`;
const growing = n => { const s = fit(32, n); return svg(n * s + 2, n * s + 2, range(n).map(j => range(n).map(i => `<rect ${an(Math.max(i, j) * 4)} x="${r6(1 + i * s)}" y="${r6(1 + j * s)}" width="${r6(s)}" height="${r6(s)}" fill="${Math.max(i, j) % 2 ? HEX.b : HEX.a}" stroke="#fff"/>`).join('')).join(''), T`Square of side ${n} grown in L-shaped layers`); };
function twoTriangles(b, h, t, s = unitSize(Math.max(b + t, h), b + t)) {
  const [W, H, X] = [b * s, h * s, t * s].map(r6);
  return svg(W + X + 44, H + 42, `<g transform="translate(34 8)"><path ${an(0)} d="M0 ${H}L${X} 0L${W} ${H}Z" fill="${HEX.c}"/><path ${an(6)} d="M${X} 0H${r6(W + X)}L${W} ${H}Z" fill="#9ddcc0"/><path d="M0 ${H}H${W}" stroke="${HEX.a}" stroke-width="6"/><path d="M${X} 0V${H}" stroke="${HEX.b}" stroke-width="5" stroke-dasharray="8 5"/>${label(W / 2, H + 26, b, { fill: HEX.a })}<circle cx="${X}" cy="${r6(H / 2)}" r="15" fill="#fff" stroke="${HEX.b}" stroke-width="2.5"/>${label(X, H / 2 + 6, h, { fill: HEX.b })}</g>`, T`Two equal triangles joined into one shape, base ${b} and height ${h}`);
}
function columns(a, b, up) {                                        // before and after a change
  const k = 170 / Math.max(a, b, 1), H = 200, [x, y] = [a * k, b * k].map(r6);
  return svg(260, 236, `<rect ${an(0)} x="30" y="${r6(H - x)}" width="80" height="${x}" fill="${HEX.a}"/>${up ? `<rect ${an(4)} x="150" y="${r6(H - x)}" width="80" height="${x}" fill="${HEX.a}"/><rect ${an(8)} x="150" y="${r6(H - y)}" width="80" height="${r6(y - x)}" fill="${HEX.b}"/>` : `<rect ${an(4)} x="150" y="${r6(H - y)}" width="80" height="${y}" fill="${HEX.c}"/><rect ${an(8)} x="151.5" y="${r6(H - x)}" width="77" height="${r6(x - y)}" fill="${TINT.b}" stroke="${HEX.b}" stroke-width="3" stroke-dasharray="7 5"/>`}<path d="M10 ${H}H250" stroke="${HEX.ink}" stroke-width="3"/>${label(70, H - x - 9, num(a), { fill: HEX.a })}${label(190, H - Math.max(x, y) - 9, num(b), { fill: HEX.c })}${label(70, H + 26, T('before'), { size: 15, bold: 500 })}${label(190, H + 26, T('after'), { size: 15, bold: 500 })}`, T`Two columns: ${num(a)} before and ${num(b)} after`);
}

/* ---------- multiplying with crossing lines: count the crossings in each part ---------- */
function sticks(a, b) {
  const g = 9, lay = n => { const d = n > 9 ? [Math.floor(n / 10), n % 10] : [n]; let at = 16; return { groups: d.map((k, i) => { const from = at, us = range(k).map(j => from + j * g); at += Math.max(0, k - 1) * g + 34; return { k, us, mid: from + Math.max(0, k - 1) * g / 2, place: d.length - 1 - i }; }), end: at - 34 + 16 }; };
  const A1 = lay(a), B1 = lay(b), r = Math.SQRT1_2, X = (u, v) => r6((u + v) * r + 14), Y = (u, v) => r6((v - u) * r + A1.end * r + 14);
  const line = (p, q, c) => `<path d="M${p}L${q}" stroke="${c}" stroke-width="2.2"/>`;
  return svg(r6((A1.end + B1.end) * r + 28), r6((A1.end + B1.end) * r + 28), A1.groups.flatMap(m => m.us.map(u => line(`${X(u, 0)} ${Y(u, 0)}`, `${X(u, B1.end)} ${Y(u, B1.end)}`, HEX.a))).join('') + B1.groups.flatMap(m => m.us.map(v => line(`${X(0, v)} ${Y(0, v)}`, `${X(A1.end, v)} ${Y(A1.end, v)}`, HEX.b))).join('') +
    A1.groups.flatMap(m => B1.groups.flatMap(n => m.us.flatMap(u => n.us.map(v => `<circle ${an((m.place + n.place) * 6)} data-place="${m.place + n.place}" cx="${X(u, v)}" cy="${Y(u, v)}" r="3.4" fill="${['#0f7f55', '#17223f', '#8b3fb0'][m.place + n.place]}"/>`)))).join('') +
    A1.groups.map(m => label(X(m.mid, -13), Y(m.mid, -13) + 6, m.k, { fill: HEX.a })).join('') + B1.groups.map(m => label(X(-13, m.mid), Y(-13, m.mid) + 6, m.k, { fill: HEX.b })).join(''), T`Lines for ${a} crossing lines for ${b}`);
}

/* ---------- small helpers for tables ---------- */
const chart = (on, primes) => `<div class="hundred">${range(100).map(i => `<span class="${on(i + 1) ? 'on an' : ''} ${primes && isPrime(i + 1) ? 'prime' : ''}" style="--i:${Math.floor(i / 2)}">${i + 1}</span>`).join('')}</div>`;
const pattern = (rows, hit) => `<table class="pat">${rows.map((r, i) => `<tr class="an${i === hit ? ' hit' : ''}" style="--i:${i * 3}"><td>${r}</td></tr>`).join('')}</table>`;
const chips = (list, on) => `<div class="tags mid">${list.map((t, i) => `<span class="an ${on(i) || ''}" style="--i:${i * 2}">${t}</span>`).join('')}</div>`;
/* a circle filled to a percentage */
function percentPie(p, cls = 'c') {
  const R = 58, t = (p / 100) * 2 * Math.PI - Math.PI / 2;
  return `<svg viewBox="-62 -62 124 124" style="width:170px" role="img" aria-label="${T`Circle ${num(p)}% filled`}"><circle r="${R}" fill="#fff"/>${p >= 100 ? `<circle ${an(0)} r="${R}" fill="${HEX[cls]}"/>` : p > 0 ? `<path ${an(0)} data-p="${r6(p)}" d="M0 0V${-R}A${R} ${R} 0 ${p > 50 ? 1 : 0} 1 ${r6(R * Math.cos(t))} ${r6(R * Math.sin(t))}Z" fill="${HEX[cls]}"/>` : ''}${range(10).map(i => { const v = (i / 10) * 2 * Math.PI; return `<path d="M${r6(50 * Math.sin(v))} ${r6(-50 * Math.cos(v))}L${r6(R * Math.sin(v))} ${r6(-R * Math.cos(v))}" stroke="${HEX.ink}" stroke-width="1.5"/>`; }).join('')}<circle r="${R}" fill="none" stroke="${HEX.ink}" stroke-width="2.5"/></svg>`;
}

/* ---------- the pictures a lesson can offer: [name, icon] ---------- */
const WAYS = {
  things: ['Count', '<circle cx="7" cy="8" r="3.500"/><circle cx="17" cy="8" r="3.500"/><circle cx="12" cy="17" r="3.500"/>'],
  hands: ['Fingers', '<path d="M6 21v-9M6 13V7M10 12V3M14 12V3M18 13V6M6 13h12v4a4 4 0 0 1-4 4H6"/>'],
  frame: ['Ten frame', '<path d="M2 7h20v10H2zM2 12h20M6 7v10M10 7v10M14 7v10M18 7v10"/>'],
  tally: ['Tally marks', '<path d="M5 4v16M9 4v16M13 4v16M17 4v16M2 17L21 7"/>'],
  line: ['Number line', '<path d="M2 18h20M4 15v6M12 15v6M20 15v6M4 12c2-8 6-8 8 0c2-8 6-8 8 0"/>'],
  bar: ['Bars', '<path d="M2 5h11v5H2zM13 5h9v5h-9zM2 14h20v5H2z"/>'],
  blocks: ['Blocks', '<path d="M3 3h5v18H3zM3 7.500h5M3 12h5M3 16.500h5M13 16h5v5h-5zM13 9h5v5h-5z"/>'],
  abacus: ['Abacus', '<path d="M2 21h20M7 3v18M17 3v18"/><path d="M3 18h8M3 14h8M13 18h8" stroke-width="3"/>'],
  bond: ['Parts', '<circle cx="12" cy="6" r="4"/><circle cx="6" cy="18" r="4"/><circle cx="18" cy="18" r="4"/><path d="M10 10l-2 4M14 10l2 4"/>'],
  balance: ['Balance', '<path d="M12 3v18M7 21h10M4 6h16M4 6l-2.500 7h5zM20 6l-2.500 7h5z"/>'],
  groups: ['Groups', '<circle cx="6.500" cy="12" r="5"/><circle cx="17.500" cy="12" r="5"/><path d="M5 12h.1M8 12h.1M16 12h.1M19 12h.1" stroke-width="2.500"/>'],
  share: ['Share out', '<path d="M12 3v6l-7 6M12 9l7 6M2 19h6M16 19h6"/>'],
  rows: ['Rows', '<path d="M5 6h.1M12 6h.1M19 6h.1M5 12h.1M12 12h.1M19 12h.1M5 18h.1M12 18h.1M19 18h.1" stroke-width="4"/>'],
  area: ['Area', '<path d="M3 5h18v14H3zM3 12h18M9 5v14M15 5v14"/>'],
  box: ['Box', '<path d="M3 4h18v16H3zM14 4v16M3 13h18"/>'],
  chart: ['Number chart', '<path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18"/>'],
  counters: ['Counters', '<circle cx="6.500" cy="12" r="5"/><circle cx="17.500" cy="12" r="5"/><path d="M4.500 12h4M6.500 10v4M15.500 12h4"/>'],
  lift: ['Lift', '<path d="M5 2h14v20H5zM9 10l3-4 3 4M9 14l3 4 3-4"/>'],
  heat: ['Thermometer', '<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0zM12 10v7"/>'],
  signs: ['Signs', '<path d="M3 3h18v18H3zM12 3v18M3 12h18M7.500 5.500v4M5.500 7.500h4M14.500 7.500h4M5.500 16.500h4M14.500 16.500h4M16.500 14.500v4"/>'],
  pattern: ['Pattern', '<path d="M3 5h18M3 10h14M3 15h10M3 20h6"/>'],
  grid: ['Squares', '<path d="M3 3h18v18H3zM3 7.500h18M3 12h18M3 16.500h18M7.500 3v18M12 3v18M16.500 3v18"/>'],
  pie: ['Circles', '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l7 5"/>'],
  jug: ['Jug', '<path d="M4 3v17a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V3M16 7h5v7h-5M4 12h12"/>'],
  ruler: ['Ruler', '<path d="M2 8h20v8H2zM6 8v4M10 8v3M14 8v4M18 8v3"/>'],
  battery: ['Battery', '<path d="M2 7h17v10H2zM19 10h3v4h-3M6 10v4M10 10v4M14 10v4"/>'],
  hill: ['Hill', '<path d="M2 20C7 20 8 8 12 8s5 12 10 12"/><circle cx="16" cy="6" r="2.500"/>'],
  table: ['Table', '<path d="M3 4h18v16H3zM3 9h18M9 4v16M15 4v16"/>'],
  cards: ['Stretch it out', '<path d="M8 6h8v12H8zM5 9l-3 3 3 3M19 9l3 3-3 3"/>'],
  tree: ['Tree', '<circle cx="12" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="19" r="3"/><path d="M11 8l-5 8M13 8l5 8"/>'],
  venn: ['Overlap', '<circle cx="9" cy="12" r="6.500"/><circle cx="15" cy="12" r="6.500"/>'],
  rainbow: ['Rainbow', '<path d="M2 19a10 10 0 0 1 20 0M7 19a5 5 0 0 1 10 0"/>'],
  list: ['Lists', '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.1M3 12h.1M3 18h.1" stroke-width="3"/>'],
  towers: ['Towers', '<path d="M3 21v-9h4v9M10 21V5h4v16M17 21v-6h4v6M2 21h20"/>'],
  level: ['Fair shares', '<path d="M3 21V10h4v11M10 21V10h4v11M17 21V10h4v11M2 21h20"/>'],
  seesaw: ['See-saw', '<path d="M2 13h20M12 13l-4 8h8z"/><circle cx="5" cy="9" r="2.500"/><circle cx="19" cy="9" r="2.500"/>'],
  layers: ['Layers', '<path d="M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>'],
  ladder: ['Step by step', '<path d="M6 3v18M18 3v18M6 7h12M6 12h12M6 17h12"/>'],
  rope: ['Rope', '<path d="M3 8c3-5 6 5 9 0s6 5 9 0M3 18h18M3 15v6M21 15v6"/>'],
  zoom: ['Zoom', '<circle cx="10" cy="10" r="6.500"/><path d="M15 15l6 6M10 7.500v5M7.500 10h5"/>'],
  slices: ['Slices', '<path d="M2 18L6 6h16l-4 12zM6 6l4 12 4-12 4 12"/>'],
  sticks: ['Crossing lines', '<path d="M2 15L15 2M7 21L21 7M3 6l15 15M9 3l12 12"/>'],
  cubes: ['Cubes', '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 12l8-4.500M12 12v9M12 12L4 7.500"/>'],
  odd: ['Growing', '<path d="M3 3h18v18H3zM3 15h12V3M3 9h6V3"/>'],
  two: ['Two triangles', '<path d="M2 19L9 5h13l-7 14zM9 5l6 14"/>']
};
