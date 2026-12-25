/* Pages, routing, sliders, quiz and saved scores. */
'use strict';
const app = document.getElementById('app');
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const ROUND = 10;

/* redraw the open lesson when a phone is turned sideways */
let redraw = null;
const phone = matchMedia('(max-width: 640px)');
setNarrow(phone.matches);
phone.addEventListener('change', () => { setNarrow(phone.matches); if (redraw) redraw(); });

/* scores stay on this device only */
const store = {
  all() { try { return JSON.parse(localStorage.getItem('number-rods')) || {}; } catch { return {}; } },
  best(id) { return this.all()[id] || 0; },
  save(id, v) { try { const x = this.all(); if (v > (x[id] || 0)) { x[id] = v; localStorage.setItem('number-rods', JSON.stringify(x)); } } catch { /* private mode: play on without saving */ } }
};

/* reading aloud */
function speak(html) {
  if (!('speechSynthesis' in window)) return;
  const d = document.createElement('div');
  d.innerHTML = html;
  $$('.fr', d).forEach(f => f.replaceWith(` ${f.getAttribute('aria-label')} `));
  $$('sup', d).forEach(x => x.replaceWith(` to the power ${x.textContent} `));
  const t = d.textContent.replace(/(\d),(?=\d{3})/g, '$1').replace(/= \?/g, '= what?').replace(/ \? /g, ' blank ').replace(/\|([^|]+)\|/g, ' the absolute value of $1 ')
    .replace(/√/g, ' the square root of ').replace(/²/g, ' squared ').replace(/³/g, ' cubed ').replace(/(\d) : (\d)/g, '$1 to $2')
    .replace(/−/g, ' minus ').replace(/×/g, ' times ').replace(/÷/g, ' divided by ');
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = 'en'; u.rate = 0.9;
  speechSynthesis.speak(u);
}
/* replay the picture piece by piece; long pictures speed up so it never drags */
function play(el) {
  const top = Math.max(1, ...$$('.an', el).map(x => +x.style.getPropertyValue('--i') || 0));
  el.classList.remove('play');
  void el.offsetWidth;
  el.style.setProperty('--d', Math.min(110, 3200 / top) + 'ms');
  el.classList.add('play');
}

/* ---------- home ---------- */
const ROD = ['', '#f3efe4', '#d02c2c', '#79b843', '#8b4fb0', '#f3c400', '#0c6b46', '#23262e', '#8a5a34', '#2b62c0', '#ef7a1a'];
const rodInk = n => ([1, 3, 5, 10].includes(n) ? '#17223f' : '#fff');
function home() {
  const groups = [...new Set(TOPICS.map(t => t.group))];
  app.innerHTML = `
  <section class="hero">
    <div><h1 tabindex="-1">See how maths works</h1>
      <p>Move the numbers and watch the picture change. Every lesson has the formula, the working and a quiz.</p>
      <p class="pairs" aria-live="polite"></p></div>
    <div class="stairs" role="group" aria-label="Rods from 1 to 10. Choose one to find its partner that makes 10.">
      ${range(10).map(i => `<button data-n="${i + 1}" aria-label="Rod ${i + 1}"><span style="width:${(i + 1) * 10}%;background-color:${ROD[i + 1]};color:${rodInk(i + 1)}">${i + 1}</span>${i < 9 ? `<span class="mate" style="width:${(9 - i) * 10}%;background-color:${ROD[9 - i]};color:${rodInk(9 - i)}">${9 - i}</span>` : ''}</button>`).join('')}
    </div>
  </section>
  ${groups.map(g => `<section class="group"><h2>${g}</h2><div class="cards n${TOPICS.filter(t => t.group === g).length}">${TOPICS.filter(t => t.group === g).map(t => {
    const done = t.tabs.filter(b => store.best(`${t.id}/${b.id}`) >= 8).length;
    return `<a class="card" href="#/${t.id}"><span class="sym" aria-hidden="true">${t.sym}</span><span><b>${t.name}</b><small>${t.tabs.map(b => b.name).join(', ')}</small>${done ? `<em>${done} of ${t.tabs.length} mastered</em>` : ''}</span></a>`;
  }).join('')}</div></section>`).join('')}`;
  const choose = n => {
    $$('.stairs button').forEach(b => { const on = +b.dataset.n === n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('.pairs').innerHTML = `${A(n)} + ${B(10 - n)} = ${C(10)}`;
  };
  $$('.stairs button').forEach(b => b.addEventListener('click', () => choose(+b.dataset.n)));
  choose(3);
}

/* ---------- lesson ---------- */
const lines = s => s.replace(/ &nbsp; /g, '<br>');          // two formulas on one card get a line each
const ruleCards = rules => `<div class="rules">${rules.map(r => `<div class="rule"><h3>${r.n}</h3><p class="f">${lines(r.f)}</p>${r.e ? `<p class="e">${lines(r.e)}</p>` : ''}</div>`).join('')}</div>`;
const stepList = steps => `<ol class="steps">${steps.map(s => `<li>${keep(s)}</li>`).join('')}</ol>`;
let lastTopic = null;

function lesson(topic, tab, quiz) {
  const id = `${topic.id}/${tab.id}`, stay = lastTopic === topic.id;
  lastTopic = topic.id;
  app.innerHTML = `
  <section class="lesson">
    <h1 tabindex="-1">${topic.name}</h1><p class="intro">${topic.intro}</p>
    ${topic.tabs.length > 1 ? `<nav class="tabs" aria-label="Parts of this topic">${topic.tabs.map(t => `<a href="#/${topic.id}/${t.id}${quiz ? '/quiz' : ''}" ${t === tab ? 'aria-current="page"' : ''}>${t.name}</a>`).join('')}</nav>` : ''}
    <nav class="mode" aria-label="Learn or practise"><a href="#/${id}" ${quiz ? '' : 'aria-current="page"'}>Learn</a><a href="#/${id}/quiz" ${quiz ? 'aria-current="page"' : ''}>Practise</a></nav>
    <div id="body"></div>
  </section>`;
  (quiz ? practise : learn)(tab, id, $('#body'));
  return stay;
}

function learn(tab, id, el) {
  let s = { ...tab.init };
  el.innerHTML = `
  <div class="lab">
    <div class="eq" aria-live="polite"></div>
    <div class="ctls c${tab.controls.length} ${tab.controls.length > 2 ? 'many' : ''}">${tab.controls.map(c => c.opts
      ? `<fieldset class="ctl opts"><legend>${c.label}</legend>${c.opts.map(([v, t]) => `<button data-k="${c.key}" data-v="${v}">${t}</button>`).join('')}</fieldset>`
      : `<div class="ctl ${c.cls} ${(c.max - c.min) / c.step <= 12 ? 'small' : ''}"><label for="c-${c.key}">${c.label}</label><output for="c-${c.key}"></output><div><button data-k="${c.key}" data-by="-1" aria-label="${c.label}: less">−</button><input id="c-${c.key}" data-k="${c.key}" type="range" min="${c.min}" max="${c.max}" step="${c.step}"><button data-k="${c.key}" data-by="1" aria-label="${c.label}: more">+</button></div></div>`).join('')}</div>
    ${tab.note ? `<p class="note">${tab.note}</p>` : ''}
    <div class="tools"><button data-act="play">Watch it happen</button><button data-act="speak">Read it to me</button><button data-act="mix">New numbers</button></div>
    <div class="pic"></div>
  </div>
  <section><h2>How to work it out</h2><div class="work"></div></section>
  <section><h2>Formulas to remember</h2>${ruleCards(tab.rules)}</section>
  <p class="next"><a class="btn" href="#/${id}/quiz">Practise this</a></p>`;
  if (!('speechSynthesis' in window)) $('[data-act=speak]', el).remove();
  let v;
  const draw = () => {
    v = tab.view(s);
    const head = $('.eq', el);
    head.innerHTML = v.eq;
    if (head.offsetHeight > (parseFloat(head.style.minHeight) || 0)) head.style.minHeight = head.offsetHeight + 'px';   // never shrink, so sliders stay under the finger
    $('.pic', el).classList.remove('play');
    $('.pic', el).innerHTML = v.pic;
    $('.work', el).innerHTML = stepList(v.steps);
    tab.controls.forEach(c => {
      if (c.opts) { $$(`[data-k=${c.key}]`, el).forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === s[c.key])); return; }
      const inp = $(`#c-${c.key}`, el);
      inp.value = s[c.key];
      inp.setAttribute('aria-valuetext', num(s[c.key]));
      inp.closest('.ctl').querySelector('output').textContent = num(s[c.key]);
    });
  };
  const set = (k, val) => {
    const c = tab.controls.find(x => x.key === k), old = { ...s };
    s = { ...s, [k]: c.opts ? val : r6(Math.min(c.max, Math.max(c.min, val))) };
    if (tab.norm) tab.norm(s, k, old);
    draw();
  };
  el.addEventListener('input', e => { if (e.target.type === 'range') set(e.target.dataset.k, +e.target.value); });
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.by) { const c = tab.controls.find(x => x.key === b.dataset.k); set(c.key, s[c.key] + c.step * b.dataset.by); }
    else if (b.dataset.v) set(b.dataset.k, +b.dataset.v);
    else if (b.dataset.act === 'play') play($('.pic', el));
    else if (b.dataset.act === 'speak') speak(v.say);
    else if (b.dataset.act === 'mix') { s = randomState(tab, 'medium'); draw(); play($('.pic', el)); }
  });
  redraw = () => { $('.eq', el).style.minHeight = ''; draw(); };
  draw();
}

/* ---------- quiz ---------- */
let level = 'easy';
function practise(tab, id, el) {
  let at, score, marks, k, seen;
  const track = () => `<div class="track" role="img" aria-label="Question ${Math.min(at + 1, ROUND)} of ${ROUND}, ${score} right">${range(ROUND).map(i => `<span class="${marks[i] === undefined ? (i === at ? 'now' : '') : marks[i] ? 'yes' : 'no'}">${marks[i] === undefined ? '' : marks[i] ? '✓' : '✗'}</span>`).join('')}</div>`;
  const levels = () => `<div class="levels" role="group" aria-label="Level">${Object.keys(LEVELS).map(l => `<button data-level="${l}" aria-pressed="${l === level}">${l[0].toUpperCase() + l.slice(1)}</button>`).join('')}</div>`;
  const start = () => { at = 0; score = 0; marks = []; seen = new Set(); ask(); };
  const ask = () => {
    for (let i = 0; i < 25; i++) { k = makeQuestion(tab, level); if (!seen.has(k.q)) break; }   // avoid repeats when possible
    seen.add(k.q);
    el.innerHTML = `${levels()}${track()}<div class="quiz"><div class="q-text">${k.q}</div>
      <div class="answers n${k.opts.length}">${k.opts.map((o, i) => `<button data-i="${i}">${o}</button>`).join('')}</div><div class="after" aria-live="polite"></div>
      ${'speechSynthesis' in window ? '<p class="tools"><button data-act="speak">Read it to me</button></p>' : ''}</div>`;
  };
  const answer = btn => {
    if (marks[at] !== undefined) return;
    const right = k.opts[+btn.dataset.i] === k.a, v = tab.view(k.s);
    marks[at] = right;
    if (right) score++;
    $$('.answers button', el).forEach(b => { b.disabled = true; if (k.opts[+b.dataset.i] === k.a) b.classList.add('yes'); });
    if (!right) btn.classList.add('no');
    $('.track', el).outerHTML = track();
    $('.after', el).innerHTML = `<p class="verdict ${right ? 'yes' : 'no'}">${right ? 'Yes, that’s right.' : k.fixed ? 'Not this time. The right answer is in green.' : `Not this time. The answer is ${k.a}.`}</p>
      <button class="btn" data-act="next">${at + 1 < ROUND ? 'Next question' : 'See my score'}</button>
      <details ${right ? '' : 'open'}><summary>See why</summary><div class="eq small">${v.eq}</div><div class="pic">${v.pic}</div>${stepList(v.steps)}</details>`;
    $('[data-act=next]', el).focus({ preventScroll: true });
  };
  const finish = () => {
    store.save(id, score);
    el.innerHTML = `${levels()}${track()}<div class="quiz done"><h2 tabindex="-1">You got ${score} out of ${ROUND}</h2>
      <p>${score === ROUND ? 'Every single one! Try a harder level or a new topic.' : score >= 8 ? 'You have mastered this. Ready for a harder level?' : score >= 5 ? 'Good work. Look at the pictures again, then have another go.' : 'This one is tricky. Go back to Learn, move the numbers slowly, and try again.'}</p>
      <p class="muted">Best score: ${store.best(id)} out of ${ROUND}. Score 8 or more to master it.</p>
      <button class="btn" data-act="again">Play again</button> <a class="btn quiet" href="#/${id}">Back to Learn</a></div>`;
    $('h2', el).focus({ preventScroll: true });
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.level) { level = b.dataset.level; start(); }
    else if (b.dataset.i) answer(b);
    else if (b.dataset.act === 'next') { at++; if (at < ROUND) ask(); else finish(); }
    else if (b.dataset.act === 'again') start();
    else if (b.dataset.act === 'speak') speak(k.q);
  });
  start();
}

/* ---------- times tables ---------- */
function tables() {
  app.innerHTML = `<section class="lesson"><h1 tabindex="-1">Times tables</h1><p class="intro">Tap any square. The shaded rectangle has exactly that many squares in it.</p>
    <div class="eq" aria-live="polite"></div>
    <div class="wide"><table class="tt"><tr><th>×</th>${range(12).map(i => `<th scope="col">${i + 1}</th>`).join('')}</tr>${range(12).map(r => `<tr><th scope="row">${r + 1}</th>${range(12).map(c => `<td><button data-r="${r + 1}" data-c="${c + 1}" aria-label="${r + 1} times ${c + 1}">${(r + 1) * (c + 1)}</button></td>`).join('')}</tr>`).join('')}</table></div>
    <p class="cap">Look for twins: 3 × 7 and 7 × 3 are the same. That nearly halves what you need to learn.</p></section>`;
  const choose = (r, c) => {
    $('.eq').innerHTML = eq(r, '×', c, r * c);
    $$('.tt button').forEach(b => { const x = +b.dataset.r, y = +b.dataset.c; b.className = x === r && y === c ? 'hit' : x <= r && y <= c ? 'in' : x === c && y === r ? 'twin' : ''; });
  };
  $('.tt').addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(+b.dataset.r, +b.dataset.c); });
  choose(6, 7);
}

/* ---------- formula book ---------- */
function formulas() {
  app.innerHTML = `<section class="lesson book"><h1 tabindex="-1">Formula book</h1><p class="intro">Every formula from every lesson. Letters stand for any number.</p>
    <p class="noprint"><button class="btn" id="print">Print it</button></p>
    ${TOPICS.map(t => {
      const seen = new Set();
      return `<section><h2><a href="#/${t.id}">${t.name}</a></h2>${t.tabs.map(b => {
        const rules = b.rules.filter(r => { const key = r.n + r.f; return !seen.has(key) && seen.add(key); });
        return rules.length ? `${t.tabs.length > 1 ? `<h3 class="sub">${b.name}</h3>` : ''}${ruleCards(rules)}` : '';
      }).join('')}</section>`;
    }).join('')}</section>`;
  $('#print').addEventListener('click', () => window.print());
}

/* ---------- router ---------- */
let first = true;
function route() {
  redraw = null;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const [t, b, m] = location.hash.replace(/^#\/?/, '').split('/');
  const topic = TOPICS.find(x => x.id === t);
  let stay = false, title = 'Number Rods: see how maths works';
  if (topic) {
    const tab = topic.tabs.find(x => x.id === b) || topic.tabs[0];
    stay = lesson(topic, tab, m === 'quiz');
    title = `${topic.name}: ${tab.name} | Number Rods`;
  } else {
    lastTopic = null;
    if (t === 'tables') { tables(); title = 'Times tables | Number Rods'; }
    else if (t === 'formulas') { formulas(); title = 'Formula book | Number Rods'; }
    else home();
  }
  document.title = title;
  $$('.top nav a').forEach(a => {
    const h = a.getAttribute('href').slice(2);
    if (h === (t === 'tables' || t === 'formulas' ? t : '')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  if (!first && !stay) { scrollTo(0, 0); $('h1').focus({ preventScroll: true }); }
  if (!first && stay) $('.mode [aria-current], .tabs [aria-current]')?.focus({ preventScroll: true });
  first = false;
}
addEventListener('hashchange', route);
route();
