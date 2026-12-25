/* Number helpers and picture builders. Everything returns plain HTML/SVG strings. */
'use strict';
const LANG = pickLanguage();                                         // js/lang.js

/* Phones get smaller pictures with fewer labels, instead of ones that have to be scrolled sideways. */
let narrow = false;
const setNarrow = v => { narrow = v; };
const fit = (want, across) => Math.min(want, (narrow ? 236 : 440) / Math.max(across, 1));

/* ---------- numbers ---------- */
const r6 = x => { const v = Math.round(x * 1e6) / 1e6; return v === 0 ? 0 : v; };
const FORMAT = new Intl.NumberFormat(LANGUAGES[LANG].numbers, { maximumFractionDigits: 6 });   // reused: building one per call is slow
const num = x => FORMAT.format(r6(x)).replace('-', '−');
const pn = x => (x < 0 ? `(${num(x)})` : num(x));                    // negatives get brackets
const isExact = (x, dp = 2) => Math.abs(x * 10 ** dp - Math.round(x * 10 ** dp)) < 1e-7;
/* a decimal that ends within 4 places is shown exactly with =, any other is rounded with ≈ */
const rounded = (x, dp = 2) => { const ends = isExact(x, 4); return { ends, sign: ends ? '=' : '≈', text: num(ends ? x : Math.round(x * 10 ** dp) / 10 ** dp) }; };
const eqv = (x, dp) => { const v = rounded(x, dp); return `${v.sign} ${v.text}`; };
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const lcm = (a, b) => (a / gcd(a, b)) * b;
const range = n => Array.from({ length: Math.max(0, n) }, (_, i) => i);
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = list => list[rand(0, list.length - 1)];
const shuffle = list => { const x = [...list]; for (let i = x.length - 1; i > 0; i--) { const j = rand(0, i); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const isPrime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const factors = n => range(n).map(i => i + 1).filter(i => n % i === 0);
const primeFactors = n => { const out = []; for (let p = 2; n > 1; p++) while (n % p === 0) { out.push(p); n /= p; } return out; };
const andList = xs => (xs.length > 1 ? T`${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs.length ? xs[0] : '');
const plural = (n, one, many = one + 's') => `${num(n)} ${T(n === 1 ? one : many)}`;

function words(n) {
  if (LANGUAGES[LANG].words) return LANGUAGES[LANG].words(n);
  const small = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  if (n < 20) return small[n];
  if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? '-' + small[n % 10] : '');
  if (n < 1000) return small[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' and ' + words(n % 100) : '');
  const rest = n % 1000;
  return words(Math.floor(n / 1000)) + ' thousand' + (rest ? (rest < 100 ? ' and ' : ' ') + words(rest) : '');
}

/* ---------- fractions ---------- */
const simp = (n, d) => { const g = gcd(n, d) || 1; return { n: n / g, d: d / g }; };
const vf = (n, d) => {                                              // n and d may hold letters or markup
  const read = x => String(x).replace(/<[^>]+>/g, '').replace('?', T('blank'));
  return `<span class="fr" role="img" aria-label="${T`${read(n)} over ${read(d)}`}"><i>${n}</i><i>${d}</i></span>`;
};
const frac = (n, d) => vf(num(n), num(d));
function frText(n, d) {                                             // simplest form, whole if possible
  const s = simp(n, d);
  return s.d === 1 ? num(s.n) : frac(s.n, s.d);
}
function mixed(n, d) {
  const s = simp(n, d), w = Math.floor(s.n / s.d), r = s.n % s.d;
  return !w ? frText(n, d) : r ? `${num(w)}${frac(r, s.d)}` : num(w);
}

/* ---------- colour roles: a = first number, b = second number, c = answer ---------- */
const A = x => `<b class="a">${x}</b>`;
const B = x => `<b class="b">${x}</b>`;
const C = x => `<b class="c">${x}</b>`;
const HEX = { a: '#1f66d1', b: '#c9400a', c: '#0f7f55', off: '#ffffff', line: '#b9c8de', ink: '#17223f' };
const an = i => `class="an" style="--i:${i}"`;

const row = (label, html, cls = '') => `<div class="row ${cls}"><div class="row-l">${label}</div><div class="row-p">${html}</div></div>`;
/* keep short sums such as 6 × 4 = 24 on one line, and a full stop beside its fraction; long chains may still wrap */
const ONE = '(?:<b class="\\w">)?\\(?−?[\\d.,]+\\)?(?:</b>)?', SHORT = new RegExp(`${ONE} [+−×÷] ${ONE} = ${ONE}`, 'g');
const keep = t => ((t.match(/ [×÷] /g) || []).length > 3 ? t : t.replace(SHORT, (m, at, all) => (m.replace(/<[^>]+>/g, '').length > 17 || / [+−×÷] $/.test(all.slice(0, at)) ? m : m.replace(/ ([+−×÷=]) /g, '&nbsp;$1&nbsp;'))).replace(/ ([×÷]) /g, '&nbsp;$1&nbsp;'))
  .replace(/((?:<b class="\w">)?<span class="fr"[^>]*>(?:(?!<\/span>).)*<\/span>(?:<\/b>)?)([?.,:;])/g, '<span class="nw">$1$2</span>');
const cap = t => `<p class="cap">${keep(t)}</p>`;
const svg = (w, h, body, label, px = w) => `<svg viewBox="0 0 ${r6(w)} ${r6(h)}" style="width:${Math.round(px)}px" role="img" aria-label="${label}">${body}</svg>`;

/* ---------- base-ten blocks ---------- */
const bricks = (w, h, cls, u) => `<rect width="${w * u}" height="${h * u}" fill="${HEX[cls]}"/><path d="${range(w + 1).map(x => `M${x * u} 0V${h * u}`).join('')}${range(h + 1).map(y => `M0 ${y * u}H${w * u}`).join('')}" stroke="#fff" opacity=".75"/>`;
function block(w, h, cls, i, crossed, u) {
  let g = bricks(w, h, cls, u);
  if (crossed) {
    const x = (cx, cy, s) => `M${cx} ${cy}l${s} ${s}m0 ${-s}l${-s} ${s}`;
    const marks = w > 1 ? x(5, 5, w * u - 10) : range(h).map(r => x(2, r * u + 2, u - 4)).join('');
    g = `<g opacity=".25">${g}</g><path d="${marks}" stroke="${HEX.b}" stroke-width="${w > 1 ? 4 : 1.8}"/>`;
  }
  return `<svg class="an blk" style="--i:${i};width:${w * u + 2}px" viewBox="-1 -1 ${w * u + 2} ${h * u + 2}" aria-hidden="true">${g}</svg>`;
}
function blocks(d, cls, { cross = [0, 0, 0], start = 0, u = 7 } = {}) {   // d = [hundreds, tens, ones], u = size of one
  let i = start;
  const set = (n, x, w, h) => range(n).map(k => block(w, h, cls, i++, k >= n - x, u)).join('');
  const parts = [
    d[0] ? `<span class="bg">${set(d[0], cross[0], 10, 10)}</span>` : '',
    d[1] ? `<span class="bg">${set(d[1], cross[1], 1, 10)}</span>` : '',
    d[2] ? `<span class="bg" style="max-width:${5 * (u + 7)}px">${set(d[2], cross[2], 1, 1)}</span>` : ''];
  return `<div class="blocks">${parts.join('') || none()}</div>`;
}
const none = () => `<span class="none">${T('nothing')}</span>`;
const hto = n => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];

/* ---------- column methods. Inputs are whole numbers; p = digits after the decimal point ---------- */
function colTable(rows, p) {
  const html = rows.map(r => {
    const cells = [...r.cells];
    if (p) cells.splice(cells.length - p, 0, r.small ? '' : '.');
    return `<tr class="${r.cls || ''}"><td>${r.sign || ''}</td>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`;
  }).join('');
  return `<table class="col" role="presentation">${html}</table>`;
}
const digitsOf = (n, L, p) => {
  const s = String(n).padStart(p + 1, '0');
  return s.padStart(L, ' ').split('').map(c => (c === ' ' ? '' : c));
};
const lastFew = (cells, done) => cells.map((c, i) => (cells.length - i <= done ? c : ''));
function colAdd(a, b, p = 0, done = 9) {                             // done = how many columns are worked out so far
  const s = a + b, L = Math.max(String(s).length, p + 1);
  const x = digitsOf(a, L, p), y = digitsOf(b, L, p), carry = Array(L).fill('');
  let c = 0;
  for (let i = L - 1; i >= 0; i--) {
    c = Math.floor((+x[i] + +y[i] + c) / 10);
    if (c && i && L - i <= done) carry[i - 1] = c;
  }
  return colTable([{ cells: carry, cls: 'carry', small: 1 }, { cells: x, cls: 'a' }, { cells: y, cls: 'b', sign: '+' }, { cells: lastFew(digitsOf(s, L, p), done), cls: 'c sum' }], p);
}
function borrow(x, y, done = 9) {                                  // digit arrays, returns traded top digits
  const t = x.map(Number);
  for (let i = t.length - 1; i > 0 && t.length - i <= done; i--) if (t[i] < +y[i]) {
    t[i] += 10;
    let j = i - 1;
    for (t[j] -= 1; t[j] < 0; t[j] -= 1) t[j--] += 10;             // a 0 has nothing to give, so it asks the next column
  }
  return t;
}
function colSub(a, b, p = 0, done = 9, trade = done) {               // trade = columns whose trading is already shown
  const L = Math.max(String(a).length, p + 1);
  const x = digitsOf(a, L, p), y = digitsOf(b, L, p), t = borrow(x, y, trade);
  return colTable([
    { cells: t.map((v, i) => (v === +x[i] ? '' : v)), cls: 'carry', small: 1 },
    { cells: x.map((v, i) => (t[i] === +v ? v : `<s>${v}</s>`)), cls: 'a' },
    { cells: y, cls: 'b', sign: '−' },
    { cells: lastFew(digitsOf(a - b, L, p), done), cls: 'c sum' }], p);
}
function colMul(a, b) {
  const L = String(a * b).length, one = b % 10, parts = b > 10 && one ? [a * one, a * (b - one)] : [];
  return colTable([
    { cells: digitsOf(a, L, 0), cls: 'a' }, { cells: digitsOf(b, L, 0), cls: 'b', sign: '×' },
    ...parts.map((v, i) => ({ cells: digitsOf(v, L, 0), cls: i ? 'part' : 'part line', sign: i ? '+' : '' })),
    { cells: digitsOf(a * b, L, 0), cls: 'c sum' }], 0);
}
function longDivision(a, b, p = 0, done = 99) {                    // p = decimal places to carry on to, done = answer digits so far
  const ds = String(a * 10 ** p).split('').map(Number), n = ds.length, pt = n - p, q = Array(n).fill(''), rows = [];
  const tr = (first, cells, dot = '') => {                         // cells are [text, class]; slot 0 leaves room for a minus sign
    if (p) {
      const [l, r] = [cells[pt][1], cells[pt + 1][1]];
      cells.splice(pt + 1, 0, [dot, dot || (l.includes('under') && r.includes('under')) ? r : '']);
    }
    return `<tr><td class="b">${first}</td>${cells.map(([t, c]) => `<td class="${c}">${t}</td>`).join('')}</tr>`;
  };
  const line = (v, end, cls, minus) => {
    const s = String(v), from = end + 2 - s.length;
    rows.push(tr('', range(n + 1).map(k => {
      const on = k >= from && k <= end + 1;
      return [on ? s[k - from] : minus && k === from - 1 ? '−' : '', cls + (minus && on ? ' under' : '')];
    })));
  };
  let r = 0, started = false, made = 0;
  ds.forEach((d, i) => {
    if (made === done) return;
    const cur = r * 10 + d, k = Math.floor(cur / b);
    if (!started && !k && i < n - 1) { r = cur; return; }
    if (started) line(cur, i, '');
    q[i] = k; started = true; made++;
    line(k * b, i, 'b', true);
    r = cur - k * b;
  });
  if (made < done) line(r, n - 1, 'rem');
  if (p) for (let i = pt - 1; i < n; i++) if (q[i] === '') q[i] = 0;   // 0.05, not .5
  const top = tr('', [['', ''], ...q.map(v => [v, 'c'])], '.');
  const mid = tr(b, [['', ''], ...ds.map((d, i) => [d, i ? 'a over' : 'a over bar'])], '.');
  const cols = n + 2 + (p ? 1 : 0) + (String(b).length - 1) / 2;    // lets the columns shrink to fit a small phone
  return `<div class="ldw" style="--n:${cols}"><table class="col ld" role="presentation">${top}${mid}${rows.join('')}</table></div>`;
}

/* ---------- number line ---------- */
function numberLine(min, max, hops, land, o = {}) {                // o: unit, step, points [{v, cls, below}], lanes = room to keep for hops
  const W = narrow ? 320 : 640, pad = narrow ? 23 : 26, x = v => r6(pad + ((v - min) / (max - min)) * (W - 2 * pad));
  const span = max - min, unit = o.unit || 1, points = o.points || [];
  /* number as many marks as fit without touching */
  const need = v => num(v).length * 9.4 + 3, fits = s => range(Math.floor(max / s + 1e-9) - Math.ceil(min / s - 1e-9)).every(i => { const v = r6((Math.ceil(min / s - 1e-9) + i) * s); return s * (W - 2 * pad) / span >= (need(v) + need(r6(v + s))) / 2; });
  const steps = !o.step ? [1, 2, 5, 10, 20, 50, 100] : (o.step === 0.5 ? [1, 2, 4, 10] : [1, 2, 5, 10]).map(k => r6(k * o.step)), step = steps.find(fits) || steps[steps.length - 1];
  const lanes = hops.length ? Math.max(...hops.map(h => h.lane || 0)) + 1 : 0, below = points.some(p => p.below);
  const base = Math.max(34 + Math.max(lanes, o.lanes || 0) * 58, below ? 0 : 34 + points.length * 26);
  let g = `<path d="M4 ${base}H${W - 4}" stroke="${HEX.ink}" stroke-width="2.5"/>`;
  for (let v = min; v <= max + 1e-9; v = r6(v + unit)) {
    const big = Math.abs(v / step - Math.round(v / step)) < 1e-9;
    g += `<path d="M${x(v)} ${base - (big ? 8 : 4)}V${base + (big ? 8 : 4)}" stroke="${HEX.ink}" stroke-width="${v === 0 ? 3.5 : 1.5}"/>`;
    if (big) g += `<text x="${x(v)}" y="${base + 27}" text-anchor="middle" font-size="16" font-weight="${v === 0 ? 700 : 400}">${num(v)}</text>`;
  }
  const said = [];                                                  // hop labels so far. One that would touch another moves up
  hops.forEach((h, i) => {
    const x1 = x(h.from), x2 = x(h.to), y = base - 6 - (h.lane || 0) * 58, w = Math.abs(x2 - x1);
    if (w < 0.5) return;
    const ht = Math.min(40, 14 + w * 0.35), dir = Math.sign(x2 - x1), col = HEX[h.cls], half = String(h.label || '').length * 5.6 + 2, mid = (x1 + x2) / 2;
    let ly = y - ht - 5;
    while (h.label && said.some(([m, k, v]) => Math.abs(m - mid) < k + half && Math.abs(v - ly) < 19)) ly -= 5;
    said.push([mid, half, ly]);
    g += `<g ${an(h.i ?? i * 5)}>${h.lane ? `<path d="M${x1} ${y}V${base}M${x2} ${y}V${base}" stroke="${col}" stroke-dasharray="3 4"/>` : ''}
      <path d="M${x1} ${y}C${x1 + dir * w * 0.2} ${y - ht * 1.33} ${x2 - dir * w * 0.2} ${y - ht * 1.33} ${x2} ${y}" fill="none" stroke="${col}" stroke-width="3.5"/>
      <path d="M${x2} ${y + 2}l${-5 - dir * 3} -10h10z" fill="${col}"/>
      ${h.label ? `<text x="${mid}" y="${ly}" text-anchor="middle" font-size="17" font-weight="700" fill="${col}">${h.label}</text>` : ''}</g>`;
  });
  points.forEach((p, i) => {
    const px = x(p.v), ty = p.below ? base + 48 : base - 20 - i * 26, col = HEX[p.cls];
    g += `<g ${an(i * 5)}>${p.below ? '' : `<path d="M${px} ${ty + 4}V${base}" stroke="${col}" stroke-width="2"/>`}<circle cx="${px}" cy="${base}" r="8" fill="${col}" stroke="#fff" stroke-width="2"/>
      <text x="${px}" y="${ty}" text-anchor="middle" font-size="18" font-weight="700" fill="${col}">${num(p.v)}</text></g>`;
  });
  if (land !== undefined) g += `<g class="me" data-path="${hops.length ? [hops[0].from, ...hops.map(h => h.to)].map(x).join(' ') : ''}" transform="translate(${x(land)} ${base})"><circle r="9" fill="${HEX.c}" stroke="#fff" stroke-width="2"/></g>`;
  return svg(W, base + (below ? 56 : 36), g, T`Number line from ${num(min)} to ${num(max)}` + (points.length ? T`, marking ${andList(points.map(p => num(p.v)))}` : '') + (land !== undefined ? T`, landing on ${num(land)}` : ''));
}
/* three number lines, each zooming in on one tenth of the line above */
function zoomLines(v, seen = 3) {                                  // v = thousandths, 0 to 999; seen = lines drawn so far
  const W = narrow ? 320 : 640, pad = narrow ? 22 : 30, w = W - 2 * pad, gap = 92, X = i => r6(pad + (i * w) / 10);
  const d = [Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10], from = [0, d[0] * 100, d[0] * 100 + d[1] * 10], size = [100, 10, 1];
  let g = '';
  range(seen - 1).forEach(k => { const y = 36 + k * gap; g += `<path ${an(k * 6 + 3)} d="M${X(d[k])} ${y}L${pad} ${y + gap}H${W - pad}L${X(d[k] + 1)} ${y}Z" fill="#cfe0fa" opacity=".65"/>`; });
  range(seen).forEach(k => {
    const y = 36 + k * gap;
    g += `<g ${an(k * 6)}><path d="M${pad} ${y}H${W - pad}" stroke="${HEX.ink}" stroke-width="2.5"/>`;
    range(11).forEach(i => {
      const big = !narrow || i % 5 === 0;
      g += `<path d="M${X(i)} ${y - (big ? 7 : 4)}V${y + (big ? 7 : 4)}" stroke="${HEX.ink}" stroke-width="1.5"/>${big ? `<text x="${X(i)}" y="${y - 13}" text-anchor="middle" font-size="15">${num((from[k] + i * size[k]) / 1000)}</text>` : ''}`;
    });
    if (k < 2) g += `<path d="M${X(d[k])} ${y}H${X(d[k] + 1)}" stroke="${HEX.a}" stroke-width="7"/>`;
    g += '</g>';
  });
  const y = 36 + 2 * gap;
  if (seen === 3) g += `<g ${an(17)}><circle cx="${X(d[2])}" cy="${y}" r="8" fill="${HEX.c}" stroke="#fff" stroke-width="2"/><text x="${X(d[2])}" y="${y + 30}" text-anchor="middle" font-size="18" font-weight="700" fill="${HEX.c}">${num(v / 1000)}</text></g>`;
  return svg(W, y + 40, g, T`Three number lines zooming in on ${num(v / 1000)}`);
}
function thermometer(t, cls) {                                     // cls = its colour role. Without one, cold is blue and warm is orange
  const y = v => 22 + (10 - v) * 9.6, col = HEX[cls || (t < 0 ? 'a' : 'b')];
  let g = `<rect x="50" y="12" width="20" height="216" rx="10" fill="#fff" stroke="${HEX.ink}" stroke-width="2.5"/><circle cx="60" cy="232" r="17" fill="${col}" stroke="${HEX.ink}" stroke-width="2.5"/>
    <rect ${an(2)} x="54" y="${y(t)}" width="12" height="${228 - y(t)}" fill="${col}"/>`;
  [10, 5, 0, -5, -10].forEach(v => { g += `<path d="M${v ? 42 : 36} ${y(v)}H50" stroke="${HEX.ink}" stroke-width="${v ? 1.5 : 3.5}"/><text x="32" y="${y(v) + 5}" text-anchor="end" font-size="15" font-weight="${v ? 400 : 700}">${num(v)}</text>`; });
  g += `<text x="78" y="${y(t) + 6}" font-size="18" font-weight="700" fill="${col}">${num(t)}°C</text>`;
  return svg(138, 254, g, T`Thermometer showing ${num(t)} {0:degree|degrees}`);
}

/* ---------- counters, dots, arrays ---------- */
const chip = (sign, i, gone) => `<span class="chip ${sign > 0 ? 'pos' : 'neg'} an ${gone ? 'gone' : ''}" style="--i:${i}">${sign > 0 ? '+' : '−'}</span>`;
function zeroPairs(p, n) {                                         // p positive and n negative counters
  const pairs = Math.min(p, n);
  return `<div class="chips">${range(pairs).map(i => `<span class="pair">${chip(1, i, 1)}${chip(-1, i, 1)}</span>`).join('')}
    ${range(p - pairs).map(i => chip(1, pairs + i)).join('')}${range(n - pairs).map(i => chip(-1, pairs + i)).join('')}
    ${p + n ? '' : `<span class="none">${T('no counters')}</span>`}</div>`;
}
function dotArray(rows, cols, o = {}) {
  const s = Math.min(fit(34, cols), 330 / rows), l = narrow ? 29 : 34, every = room => [1, 2, 5, 10, 20, 50].find(k => k * s >= room) || 100, [er, ec] = [every(15), every(21)];
  let g = '';
  range(rows).forEach(r => {
    range(cols).forEach(c => {
      if (o.count !== undefined && r * cols + c >= o.count) return;       // the last row can be part full
      g += `<circle ${an(r * 3)} cx="${l + s * (c + 0.5)}" cy="${l + s * (r + 0.5)}" r="${s * 0.36}" fill="${o.color ? o.color(r, c) : HEX.c}"/>`;
    });
    if (!o.bare && (r + 1) % er === 0) g += `<text x="${l - 10}" y="${l + s * (r + 0.5) + 5}" text-anchor="end" font-size="14" font-weight="700" fill="${HEX.a}">${r + 1}</text>`;
  });
  if (!o.bare) range(cols).filter(c => (c + 1) % ec === 0).forEach(c => { g += `<text x="${l + s * (c + 0.5)}" y="${l - 9}" text-anchor="middle" font-size="14" font-weight="700" fill="${HEX.b}">${c + 1}</text>`; });
  return svg(l + s * cols + 6, l + s * rows + 6, g, T`${plural(rows, 'row')} of ${cols} {1:dot|dots}`);
}
const dots = (n, cls, iOf = i => i) => `<span class="dots">${range(n).map(i => `<span class="dot an ${cls}" style="--i:${iOf(i)}"></span>`).join('')}</span>`;

/* ---------- hundred grid: one big square = 1 whole, filled column by column ---------- */
function hundredGrid(cells, pair) {                        // cells: array of 'a' | 'b' | 'c' | 'x'; pair = there is another one beside it
  const boards = Math.max(1, Math.ceil(cells.length / 100)), s = !narrow ? 17 : boards > 2 ? 8.8 : pair || boards > 1 ? 12 : 17, m = r6(s / 4);
  return `<div class="boards">${range(boards).map(k => {
    let g = '';
    range(100).forEach(i => {
      const v = cells[k * 100 + i], cx = Math.floor(i / 10) * s, cy = (i % 10) * s;
      g += `<rect ${v ? an(Math.floor((k * 100 + i) / 5)) : ''} x="${cx}" y="${cy}" width="${s}" height="${s}" fill="${v ? (v === 'x' ? '#fbd9cb' : HEX[v]) : HEX.off}" stroke="${v && v !== 'x' ? '#fff' : HEX.line}"/>`;
      if (v === 'x') g += `<path d="M${r6(cx + m)} ${r6(cy + m)}l${2 * m} ${2 * m}m0 ${-2 * m}l${-2 * m} ${2 * m}" stroke="${HEX.b}" stroke-width="${s < 12 ? 1.2 : 2}"/>`;
    });
    g += `<path d="${range(11).map(i => `M${i * s} 0V${10 * s}`).join('')}M0 0H${10 * s}M0 ${10 * s}H${10 * s}" stroke="${HEX.ink}" stroke-width="1.2" opacity=".55"/>`;
    return `<svg viewBox="-1 -1 ${10 * s + 2} ${10 * s + 2}" style="width:${10 * s + 2}px" role="img" aria-label="${T`Hundred grid, ${Math.min(100, Math.max(0, cells.length - k * 100))} {0:square|squares} used`}">${g}</svg>`;
  }).join('')}</div>`;
}
const fill = (n, v) => Array(Math.max(0, Math.round(n))).fill(v);

/* ---------- fraction bars and pies ---------- */
function frBar(cells, d, wholes) {                                 // cells: colour per piece, d pieces to a whole
  const w = wholes || Math.max(1, Math.ceil(cells.length / d));
  return `<div class="bars">${range(w).map(k => `<div class="bar ${d > 30 ? 'fine' : ''}">${range(d).map(i => {
    const v = cells[k * d + i];
    return `<span class="${v ? 'an f-' + v : ''}" style="--i:${k * d + i}"></span>`;
  }).join('')}</div>`).join('')}</div>`;
}
const pies = (n, d, cls = 'c', size) => cutPies(fill(n, cls), d, size);
function cutPies(cells, d, size = 124) {
  const n = cells.length, R = 58, count = Math.max(1, Math.ceil(n / d));
  return `<div class="boards">${range(count).map(k => {
    let g = '';
    range(d).forEach(i => {
      const v = cells[k * d + i], on = !!v, t = v => (v / d) * 2 * Math.PI - Math.PI / 2;
      const [p, q] = [t(i), t(i + 1)], f = !on ? HEX.off : v === 'x' ? '#fbd9cb' : HEX[v] || v, st = on ? '#fff' : HEX.line;
      g += d === 1
        ? `<circle ${on ? an(k) : ''} r="${R}" fill="${f}" stroke="${st}" stroke-width="2"/>`
        : `<path ${on ? an(k * d + i) : ''} d="M0 0L${R * Math.cos(p)} ${R * Math.sin(p)}A${R} ${R} 0 0 1 ${R * Math.cos(q)} ${R * Math.sin(q)}Z" fill="${f}" stroke="${st}" stroke-width="2"/>`;
    });
    return `<svg viewBox="-62 -62 124 124" style="width:${size}px" role="img" aria-label="${T`Circle cut into ${d}, ${Math.max(0, Math.min(d, n - k * d))} filled`}">${g}<circle r="${R}" fill="none" stroke="${HEX.ink}" stroke-width="1.5"/></svg>`;
  }).join('')}</div>`;
}

/* ---------- area picture: (an/ad) across × (bn/bd) down. For slides, cols and rows are the cuts and across and down the shading so far ---------- */
function areaModel(aN, aD, bN, bD, { cols = aD, rows = bD, across = aN, down = bN } = {}) {
  const wa = Math.max(1, Math.ceil(aN / aD)), wb = Math.max(1, Math.ceil(bN / bD)), S = Math.min(wb > 1 ? 165 : 220, fit(220, wa), fit(220, wb));
  const cw = S / cols, ch = S / rows, l = 30;
  let g = '';
  range(wa * cols).forEach(i => range(wb * rows).forEach(j => {
    const inA = i < across, inB = j < down, f = inA && inB ? HEX.c : inA ? '#cfe0fa' : inB ? '#fbd9cb' : HEX.off;
    g += `<rect ${inA && inB ? an(i + j) : ''} x="${l + i * cw}" y="${l + j * ch}" width="${cw}" height="${ch}" fill="${f}" stroke="${inA && inB ? '#fff' : HEX.line}"/>`;
  }));
  range(wa).forEach(i => range(wb).forEach(j => { g += `<rect x="${l + i * S}" y="${l + j * S}" width="${S}" height="${S}" fill="none" stroke="${HEX.ink}" stroke-width="2.5"/>`; }));
  if (across) g += `<path d="M${l} ${l - 9}h${across * cw}" stroke="${HEX.a}" stroke-width="7"/>`;
  if (down) g += `<path d="M${l - 9} ${l}v${down * ch}" stroke="${HEX.b}" stroke-width="7"/>`;
  return svg(l + wa * S + 4, l + wb * S + 4, g, T`Area picture: ${across * down} small {0:piece|pieces} filled, ${cols * rows} {1:piece|pieces} in one whole`);
}

/* ---------- cubes in 3D ---------- */
function iso(l, w, h) {
  const u = Math.min(42, 300 / (l + w), 230 / h), P = (i, j, k) => `${r6((i - j) * 0.866 * u)} ${r6(((i + j) / 2 - k) * u)}`;
  const face = (pts, f, i) => `<path ${an(i)} d="M${pts.join('L')}Z" fill="${f}" stroke="#fff" stroke-width="1.5"/>`;
  let g = '';
  range(h).forEach(k => {
    range(w).forEach(j => { g += face([P(l, j, k), P(l, j + 1, k), P(l, j + 1, k + 1), P(l, j, k + 1)], '#0b6242', k * 4); });
    range(l).forEach(i => { g += face([P(i, w, k), P(i + 1, w, k), P(i + 1, w, k + 1), P(i, w, k + 1)], HEX.c, k * 4); });
  });
  range(l).forEach(i => range(w).forEach(j => { g += face([P(i, j, h), P(i + 1, j, h), P(i + 1, j + 1, h), P(i, j + 1, h)], '#5cc79b', h * 4); }));
  const W = (l + w) * 0.866 * u + 8, H = ((l + w) / 2 + h) * u + 8;
  return `<svg viewBox="${-w * 0.866 * u - 4} ${-h * u - 4} ${W} ${H}" style="width:${Math.round(W)}px" role="img" aria-label="${T`Block of cubes ${l} by ${w} by ${h}`}">${g}</svg>`;
}

/* ---------- percentage bar ---------- */
function percentBar(parts, total, unit = '') {                     // parts: [{p, cls, label}], p in %
  const all = Math.max(100, parts.reduce((t, x) => t + x.p, 0)), W = narrow ? 320 : 640, l = 22, w = W - 2 * l, X = p => l + (p / all) * w;
  let at = 0, g = `<rect x="${l}" y="34" width="${(100 / all) * w}" height="54" fill="#fff" stroke="${HEX.ink}" stroke-width="2"/>`;
  parts.forEach((q, i) => {
    g += `<g ${an(i * 5)}><rect x="${X(at)}" y="34" width="${(q.p / all) * w}" height="54" fill="${HEX[q.cls] || q.cls}" stroke="${HEX.ink}" stroke-width="2"/>`;
    if ((q.p / all) * w > (q.label || '').length * 10) g += `<text x="${X(at + q.p / 2)}" y="67" text-anchor="middle" font-size="18" font-weight="700" fill="#fff">${q.label || ''}</text>`;
    g += '</g>';
    at += q.p;
  });
  const step = all > 130 ? 50 : 25;
  for (let p = 0; p <= all + 1e-9; p += step) {
    g += `<path d="M${X(p)} 27v7M${X(p)} 88v7" stroke="${HEX.ink}" stroke-width="1.5"/>
      <text x="${X(p)}" y="20" text-anchor="middle" font-size="15">${p}%</text><text x="${X(p)}" y="113" text-anchor="middle" font-size="15">${num((total * p) / 100)}${unit}</text>`;
  }
  return svg(W, 122, g, T`Percentage bar: ${andList(parts.map(q => `${num(q.p)}%`)) || T('empty')}`);
}
