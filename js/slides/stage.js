/* The slideshow: a stage to draw on, and the deck of slides for a lesson.

   How the slides teach (the research behind this is in README.md):
   - something real first, then a drawing, then the numbers, with the sum in view the whole time
   - one small step on each slide, and the child decides when to go on
   - every piece on the stage keeps its name (data-m) from slide to slide, so js/app.js can glide it to its new place
   - after the worked example the child does one with help, then one alone

   SLIDES['topic/tab'] = {
     key    the one thing to remember
     ok     which numbers are worth showing (optional)
     show   numbers → [[what to say, picture, sum], …] } */
'use strict';
const SLIDES = {};

const SW = () => (narrow ? 320 : 640);
const TALL = 236;                                                   // most stages are this tall, so nothing jumps between slides
const scene = (h, ...body) => `<svg class="stage" viewBox="0 0 ${SW()} ${r6(h)}" style="--w:${SW()}" aria-hidden="true">${body.flat(9).join('')}</svg>`;

/* ---------- pieces. (x, y) is the middle of a piece ---------- */
const tok = (m, [x, y], look, { i, gone } = {}) => `<g class="tok${gone ? ' gone' : ''}" data-m="${m}" transform="translate(${r6(x)} ${r6(y)})"${i === undefined ? '' : ` style="--i:${i}"`}>${look}</g>`;
const group = (name, places, look, more = () => ({})) => places.map((p, i) => tok(name + i, p, typeof look === 'function' ? look(i) : look, more(i)));
const asThing = (c, s) => `<g transform="scale(${r6(s / 44)}) translate(-20 -20)">${THINGS[thing](HEX[c] || c)}</g>`;
const asDot = (c, s) => `<circle r="${r6(s * 0.4)}" fill="${HEX[c] || c}"/>`;
const asTile = (c, w, h = w, edge = '#fff') => `<rect x="${r6(-w / 2)}" y="${r6(-h / 2)}" width="${r6(w)}" height="${r6(h)}" fill="${HEX[c] || c}" stroke="${edge}" stroke-width="1.5"/>`;
const asSign = (v, s) => `<circle r="${r6(s * 0.44)}" fill="${v > 0 ? HEX.a : HEX.b}"/>${label(0, s * 0.17, v > 0 ? '+' : '−', { size: r6(s * 0.5), fill: '#fff' })}`;
const cubesOr = n => (n <= 40 ? asThing : asDot);                   // real things while they are big enough to see, then dots

/* writing on the stage; i = when it appears */
const tag = (x, y, t, i, o) => `<g ${an(i)}>${label(x, y, t, o)}</g>`;
const badge = (x, y, t, i, c = 'ink', size = 1) => { const w = 16 + 11 * String(t).length; return `<g ${an(i)}><g transform="translate(${r6(x)} ${r6(y)}) scale(${size})"><rect x="${-w / 2}" y="-16" width="${w}" height="32" rx="8" fill="#fff" stroke="${HEX[c]}" stroke-width="2.5"/>${label(0, 6.5, t, { size: 19, fill: HEX[c] })}</g></g>`; };
const ring = (x, y, w, h, i = 0) => `<rect ${an(i)} x="${r6(x - w / 2)}" y="${r6(y - h / 2)}" width="${r6(w)}" height="${r6(h)}" rx="${r6(Math.min(w, h) / 3)}" fill="none" stroke="${HEX.ink}" stroke-width="3" stroke-dasharray="7 5"/>`;

/* ---------- places to put them ---------- */
/* n places in rows, in the middle of a box */
function spots(n, [x, y, w, h], { across = n <= 10 ? 5 : 10, most = 66, tall = 1 } = {}) {
  const c = Math.max(1, Math.min(across, n)), r = Math.max(1, Math.ceil(n / across)), gap = Math.min(most, w / c, h / r / tall);
  const at = range(n).map(i => [x + w / 2 + (i % across - (c - 1) / 2) * gap, y + h / 2 + (Math.floor(i / across) - (r - 1) / 2) * gap * tall]);
  at.gap = gap;
  return at;
}
/* two groups beside each other. Every piece is the same size, so neither group looks like more than it is */
function sides(a, b, middle = 16) {
  const half = SW() / 2 - middle, fives = narrow ? 3 : 5, put = most => [[a, 0], [b, SW() - half]].map(([n, x]) => spots(n, [x, 0, half, TALL], { across: n > 9 ? fives + 1 : fives, most }));
  const [p, q] = put(66);
  return put(Math.min(p.gap, q.gap));
}
/* lying about: a loose grid with every piece nudged off its place */
function scattered(n, h) {
  const c = Math.ceil(Math.sqrt(n * SW() / h)), w = SW() / c, t = h / Math.ceil(n / c), s = Math.min(58, w * 0.74, t * 0.74), nudge = (i, k, room) => Math.sin(i * k + 1.3) * room / 2;
  const at = range(n).map(i => [(i % c + 0.5) * w + nudge(i, 12.9, w - s), (Math.floor(i / c) + 0.5) * t + nudge(i, 78.2, t - s)]);
  at.gap = s;
  return at;
}
/* k ten frames: where counter number i goes, and the empty boxes */
function tenRoom(k, h = TALL, places = 10 * k) {
  const per = narrow ? (k > 2 ? 2 : 1) : Math.min(5, k), rows = Math.ceil(k / per), s = Math.min(k > 1 ? 50 : 60, (SW() - 12 - (per - 1) * 14) / (per * 5), (h - 6 - (rows - 1) * 12) / (rows * 2));
  const left = (SW() - per * 5 * s - (per - 1) * 14) / 2, top = (h - rows * 2 * s - (rows - 1) * 12) / 2;
  const at = i => { const f = Math.floor(i / 10), j = i % 10; return [left + (f % per) * (5 * s + 14) + (j % 5 + 0.5) * s, top + Math.floor(f / per) * (2 * s + 12) + (Math.floor(j / 5) + 0.5) * s]; };
  return { at, s, box: range(places).map(i => { const [x, y] = at(i); return `<rect x="${r6(x - s / 2)}" y="${r6(y - s / 2)}" width="${r6(s)}" height="${r6(s)}" fill="#fff" stroke="${HEX.ink}" stroke-width="2"/>`; }).join('') };
}
/* n plates with room for `each` pieces on every one */
function dishes(n, each, y = 0, h = TALL) {
  const per = narrow ? (n <= 3 ? n : n <= 6 ? 3 : 4) : n <= 6 ? n : Math.ceil(n / 2), rows = Math.ceil(n / per), w = Math.min(170, SW() / per), t = Math.min(130, h / rows);
  const mid = g => { const inRow = Math.min(per, n - Math.floor(g / per) * per); return [SW() / 2 + (g % per - (inRow - 1) / 2) * w, y + h / 2 + (Math.floor(g / per) - (rows - 1) / 2) * t]; };
  const across = Math.max(1, Math.min(each, Math.round(Math.sqrt(each * w / t) + 0.3))), inside = spots(Math.max(1, each), [-w * 0.35, -t * 0.34, w * 0.7, t * 0.68], { across });
  return {
    mid, w, t, s: inside.gap, at: (g, i) => { const [a, b] = mid(g), [p, q] = inside[i] || [0, 0]; return [a + p, b + q]; },
    plates: range(n).map(g => { const [a, b] = mid(g); return `<ellipse cx="${r6(a)}" cy="${r6(b)}" rx="${r6(w * 0.47)}" ry="${r6(t * 0.46)}" fill="#fff" stroke="${HEX.line}" stroke-width="3"/><ellipse cx="${r6(a)}" cy="${r6(b)}" rx="${r6(w * 0.4)}" ry="${r6(t * 0.38)}" fill="none" stroke="${HEX.line}"/>`; }).join('')
  };
}
/* r rows of c; at(row, column) */
function rowRoom(r, c, h = TALL, side = 0) {
  const s = Math.min(62, (SW() - side) / c, h / r);
  return { s, at: (i, j) => [SW() / 2 - side / 2 + (j - (c - 1) / 2) * s, h / 2 + (i - (r - 1) / 2) * s] };
}

/* ---------- a mat for hundreds, tens and ones, so trading can be watched. (x, y) is the top left here ---------- */
function mat(from) {                                                // from 0: hundreds, tens, ones. from 1: tens and ones
  const u = from ? (narrow ? 8 : 10) : narrow ? 5 : 7, gap = from ? 30 : narrow ? 14 : 24, wide = [3 * (10 * u + 6), 15 * u, 5.1 * u], x = [0, 0, 0], top = 34 + u, next = 10 * u + 10;
  let at = 8;
  for (let k = from; k < 3; k++) { x[k] = at; at += wide[k] + gap; }
  const W = at - gap + 14, H = top + next + 10 * u + 6;
  return {
    u, flat: (i, r = 0) => [x[0] + (i % 3) * (10 * u + 6), top + r * next], rod: (i, r = 0) => [x[1] + (i % 10) * 1.5 * u, top + (r + Math.floor(i / 10)) * next], one: (i, r = 0) => [x[2] + (i % 3) * 1.7 * u, top + r * next + Math.floor(i / 3) * 1.7 * u],
    carry: j => [x[1] + j * u, 25],                                 // a carried ten lies on top of the tens, like the small 1 we write
    draw: list => `<svg class="stage" viewBox="0 0 ${r6(W)} ${r6(H)}" style="--w:${r6(W)}" aria-hidden="true">${range(3).filter(k => k >= from).map(k => label(x[k] + wide[k] / 2, 14, PLACE_NAMES[k], { size: 13, bold: 600 }) + (k > from ? `<path d="M${r6(x[k] - gap / 2)} 4V${r6(H)}" stroke="${HEX.line}" stroke-width="2"/>` : '')).join('')}${list.map(([id, p, w, h, c, o]) => tok(id, p, bricks(w, h, c, u), o)).join('')}</svg>`
  };
}
const duo = (pic, sums) => `<div class="duo">${pic}${sums}</div>`;

/* ---------- a lesson's deck ---------- */
function deckFor(tab, id, level, fresh) {
  const d = SLIDES[id];
  let s = { ...tab.init };
  if (fresh || level !== 'easy') for (let i = 0; i < 300; i++) { const x = randomState(tab, level); if (!d.ok || d.ok(x)) { s = x; break; } }
  return s;
}
