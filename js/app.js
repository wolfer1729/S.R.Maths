/* Pages and routing, the slideshow player, sliders, quiz, reading aloud and saved scores. */
'use strict';
const app = document.getElementById('app');
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const ROUND = 10;
document.documentElement.lang = LANG;
$$('[data-t]').forEach(e => { e.textContent = T(e.textContent); });
$('.top nav').setAttribute('aria-label', T('Main'));
/* the other language, named in its own letters. Choosing it opens the same page again, and js/lang.js remembers it */
$('.langs').innerHTML = Object.keys(LANGUAGES).filter(l => l !== LANG).map(l => `<a lang="${l}" hreflang="${l}">${LANGUAGES[l].name}</a>`).join('');

/* redraw the open lesson when a phone is turned sideways */
let redraw = null, onKey = null;
const phone = matchMedia('(max-width: 640px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
setNarrow(phone.matches);
phone.addEventListener('change', () => { setNarrow(phone.matches); if (redraw) redraw(); });

/* scores and choices stay on this device only */
const store = {
  all() { try { return JSON.parse(localStorage.getItem('sr-maths')) || {}; } catch { return {}; } },
  best(id) { return this.all()[id] || 0; },
  save(id, v) { try { const x = this.all(); if (v > (x[id] || 0)) { x[id] = v; localStorage.setItem('sr-maths', JSON.stringify(x)); } } catch { /* private mode: play on without saving */ } }
};

/* ---------- reading aloud ---------- */
const CAN_TALK = 'speechSynthesis' in window;
if (CAN_TALK) speechSynthesis.getVoices();                          // the list arrives a little later, so ask early
const hasVoice = () => { const v = speechSynthesis.getVoices(); return LANG === 'en' || !v.length || v.some(x => x.lang.toLowerCase().startsWith(LANG)); };
function spoken(html) {
  const d = document.createElement('div'), lang = LANGUAGES[LANG];
  d.innerHTML = html;
  $$('svg, .hundred, table', d).forEach(x => x.remove());
  $$('.fr', d).forEach(f => f.replaceWith(` ${f.getAttribute('aria-label')} `));
  $$('sup', d).forEach(x => x.replaceWith(lang.power(x.textContent)));
  return lang.speech.reduce((t, [from, to]) => t.replace(from, to), d.textContent.replace(/(\d),(?=\d)/g, '$1'));
}
function speak(html, near) {
  if (!CAN_TALK) return;
  speechSynthesis.cancel();
  const hush = near && $('.hush', near);
  if (hush) hush.textContent = hasVoice() ? '' : T('This device has no voice for this language. Read it together with someone.');
  if (!hasVoice()) return;
  const u = new SpeechSynthesisUtterance(spoken(html)), voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(LANG));
  u.lang = LANGUAGES[LANG].voice;
  if (voice && LANG !== 'en') u.voice = voice;
  u.rate = 0.9;
  speechSynthesis.speak(u);
}

/* ---------- pictures that move ---------- */
/* show the new parts of a picture one after another; long pictures speed up so it never drags */
const orderOf = e => +e.style.getPropertyValue('--i') || 0;
function play(el, parts = $$('.an', el), wait = 0, pace) {
  const top = Math.max(1, ...parts.map(orderOf));
  el.classList.remove('play');
  void el.offsetWidth;
  el.style.setProperty('--d', (pace || Math.min(110, 3200 / top)) + 'ms');
  el.style.setProperty('--wait', wait + 'ms');
  el.classList.add('play');
}
const placeOf = e => (e.getAttribute('transform').match(/-?[\d.]+/g) || [0, 0]).slice(0, 2).map(Number);
const go = (x, y, more = '') => `translate(${x}px, ${y}px)${more}`;
/* put a picture on the stage. Pieces that were in the picture before glide to their new place, and only new parts appear */
function show(box, html, before) {
  box.classList.remove('play');
  box.innerHTML = html;
  if (before === undefined || calm.matches || !box.animate) return;
  const old = document.createElement('div');
  old.innerHTML = before;
  const was = new Map($$('[data-m]', old).map(e => [e.dataset.m, placeOf(e)])), had = new Set($$('.an', old).map(e => e.outerHTML)), pieces = $$('[data-m]', box);
  const most = Math.max(1, ...pieces.map(orderOf)), step = Math.min(150, 2000 / most);
  let end = 0, born = 0;
  pieces.forEach(e => {
    const [x, y] = placeOf(e), from = was.get(e.dataset.m), moved = from && Math.hypot(from[0] - x, from[1] - y) > 0.5;
    if (from && !moved) return;
    const delay = e.style.getPropertyValue('--i') ? orderOf(e) * step : from ? 0 : Math.min(900, born++ * 45), time = from ? 620 : 260;
    e.animate(from ? [{ transform: go(...from) }, { transform: go(x, y) }] : [{ transform: go(x, y, ' scale(.2)'), opacity: 0 }, { transform: go(x, y), opacity: 1 }], { duration: time, delay, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'backwards' });
    end = Math.max(end, delay + time);
  });
  const fresh = $$('.an', box).filter(e => !had.has(e.outerHTML) || (e.classList.remove('an'), false)), first = Math.min(...fresh.map(orderOf));
  fresh.forEach(e => e.style.setProperty('--i', orderOf(e) - first));
  const walker = $('.me', box), marker = $('.me', old);
  let pace;
  if (walker) {
    const [x, y] = placeOf(walker), start = marker && placeOf(marker)[0], path = (walker.dataset.path || '').split(' ').filter(Boolean).map(Number);
    if (walker.dataset.walk) walk(walker, walker.dataset.walk.split(' ').map(p => p.split(',').map(Number)), end);
    else {
      const at = start === undefined || start === null ? 0 : path.map(p => Math.abs(p - start) < 1).lastIndexOf(true), stops = at < 0 ? [start, x] : path.slice(at), hops = stops.length - 1;
      if (hops > 0) { const each = Math.max(240, Math.min(620, 2800 / hops)); hop(walker, stops, y, each, end); if (hops > 1) pace = each * (hops - 1) / Math.max(1, ...fresh.filter(e => e.tagName === 'g').map(orderOf)); }
    }
  }
  play(box, fresh, end, pace);
}
/* hop along a number line */
function hop(e, stops, y, each, delay) {
  const frames = [{ transform: go(stops[0], y) }];
  stops.slice(1).forEach((x, i) => frames.push({ transform: go((stops[i] + x) / 2, y - Math.min(40, 14 + Math.abs(x - stops[i]) * 0.35)) }, { transform: go(x, y) }));
  e.animate(frames, { duration: each * (stops.length - 1), delay, easing: 'linear', fill: 'backwards' });
}
/* walk along straight lines at one speed */
function walk(e, points, delay) {
  const far = points.map((p, i) => (i ? Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0)), all = far.reduce((t, d) => t + d, 0);
  let sum = 0;
  e.animate(points.map((p, i) => { sum += far[i]; return { transform: go(...p), offset: Math.min(1, sum / all) }; }), { duration: 3600, delay, fill: 'backwards' });
}

/* ---------- installing ---------- */
let offer = null;
const installButton = () => { const b = $('#install'); if (b) b.hidden = !offer; };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; installButton(); });
addEventListener('appinstalled', () => { offer = null; installButton(); });
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', async () => {
  try { await navigator.serviceWorker.register('sw.js'); (await navigator.serviceWorker.ready).active.postMessage('refresh'); } catch { /* the site works without it */ }
});

/* ---------- home ---------- */
const ROD = ['', '#f3efe4', '#d02c2c', '#79b843', '#8b4fb0', '#f3c400', '#0c6b46', '#23262e', '#8a5a34', '#2b62c0', '#ef7a1a'];
const rodInk = n => ([1, 3, 5, 10].includes(n) ? '#17223f' : '#fff');
function home() {
  const groups = [...new Set(TOPICS.map(t => t.group))];
  app.innerHTML = `
  <section class="hero">
    <div><h1 tabindex="-1">${T('See how maths works')}</h1>
      <p>${T('Watch a short slideshow, play with the numbers, then try the quiz.')}</p>
      <p class="pairs" aria-live="polite"></p>
      <button class="btn" id="install" hidden>${T('Install the app')}</button></div>
    <div class="stairs" role="group" aria-label="${T('Rods from 1 to 10. Choose one to find its partner that makes 10.')}">
      ${range(10).map(i => `<button data-n="${i + 1}" aria-label="${T`Rod ${i + 1}`}"><span style="width:${(i + 1) * 10}%;background-color:${ROD[i + 1]};color:${rodInk(i + 1)}">${i + 1}</span>${i < 9 ? `<span class="mate" style="width:${(9 - i) * 10}%;background-color:${ROD[9 - i]};color:${rodInk(9 - i)}">${9 - i}</span>` : ''}</button>`).join('')}
    </div>
  </section>
  ${groups.map(g => `<section class="group"><h2>${g}</h2><div class="cards n${TOPICS.filter(t => t.group === g).length}">${TOPICS.filter(t => t.group === g).map(t => {
    const done = t.tabs.filter(b => store.best(`${t.id}/${b.id}`) >= 8).length;
    return `<a class="card" href="#/${t.id}"><span class="sym" aria-hidden="true">${t.sym}</span><span><b>${t.name}</b><small>${t.tabs.map(b => b.name).join(', ')}</small>${done ? `<em>${T`${done} of ${t.tabs.length} mastered`}</em>` : ''}</span></a>`;
  }).join('')}</div></section>`).join('')}`;
  const choose = n => {
    $$('.stairs button').forEach(b => { const on = +b.dataset.n === n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('.pairs').innerHTML = `${A(n)} + ${B(10 - n)} = ${C(10)}`;
  };
  $$('.stairs button').forEach(b => b.addEventListener('click', () => choose(+b.dataset.n)));
  choose(3);
  installButton();
  $('#install').addEventListener('click', async () => { if (!offer) return; offer.prompt(); await offer.userChoice; offer = null; installButton(); });
}

/* ---------- lesson: slideshow, play or practise ---------- */
const lines = s => s.replace(/ &nbsp; /g, '<br>');          // two formulas on one card get a line each
const ruleCards = rules => `<div class="rules">${rules.map(r => `<div class="rule"><h3>${r.n}</h3><p class="f">${lines(r.f)}</p>${r.e ? `<p class="e">${lines(r.e)}</p>` : ''}</div>`).join('')}</div>`;
const stepList = steps => `<ol class="steps">${steps.map(s => `<li>${keep(s)}</li>`).join('')}</ol>`;
const MODES = [['', T('Slideshow')], ['play', T('Play')], ['quiz', T('Practise')]];
const icon = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
let level = 'easy', lastTopic = null, lastLesson = null;

function lesson(topic, tab, mode) {
  const id = `${topic.id}/${tab.id}`, stay = lastTopic === topic.id;
  if (lastLesson !== id) { level = 'easy'; newThing(); }
  lastTopic = topic.id;
  lastLesson = id;
  const after = !mode && narrow;                                    // on a phone the slides come first, so the picture is on the first screen
  const sizes = `<div class="levels" role="group" aria-label="${T('Size of the numbers')}">${Object.keys(LEVELS).map((l, i) => `<button data-level="${l}">${(tab.sizes || SIZES)[i]}</button>`).join('')}</div>`;
  app.innerHTML = `
  <section class="lesson m-${mode || 'show'}">
    <h1 tabindex="-1">${topic.name}</h1><p class="intro">${topic.intro}</p>
    ${topic.tabs.length > 1 ? `<nav class="tabs" aria-label="${T('Parts of this topic')}">${topic.tabs.map(t => `<a href="#/${topic.id}/${t.id}${mode ? '/' + mode : ''}" ${t === tab ? 'aria-current="page"' : ''}>${t.name}</a>`).join('')}</nav>` : ''}
    <div class="how"><nav class="mode" aria-label="${T('Ways to learn')}">${MODES.map(([m, name]) => `<a href="#/${id}${m ? '/' + m : ''}" ${m === mode ? 'aria-current="page"' : ''}>${name}</a>`).join('')}</nav>${after ? '' : sizes}</div>
    <div id="body"></div>${after ? sizes : ''}
  </section>`;
  const open = () => {
    redraw = onKey = null;
    if (CAN_TALK) speechSynthesis.cancel();
    $$('.levels button').forEach(b => b.setAttribute('aria-pressed', b.dataset.level === level));
    $('#body').replaceWith(Object.assign(document.createElement('div'), { id: 'body' }));      // a clean page: old listeners go with it
    ({ play: learn, quiz: practise }[mode] || watch)(tab, id, $('#body'));
  };
  $('.levels').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { level = b.dataset.level; open(); } });
  open();
  return stay;
}

/* ---------- slideshow ---------- */
const VOICE_KEY = 'sr-maths-voice';
let reading = false;
try { reading = CAN_TALK && localStorage.getItem(VOICE_KEY) === 'on'; } catch { /* private mode */ }

function watch(tab, id, el) {
  const deck = SLIDES[id];
  let s, list, at = 0;
  const make = fresh => {
    if (fresh) newThing();
    s = deckFor(tab, id, level, fresh);
    const used = new Set(), ask = () => { let k; for (let i = 0; i < 25; i++) { k = makeQuestion(tab, level); if (!used.has(k.q) && JSON.stringify(k.s) !== JSON.stringify(s)) break; } used.add(k.q); return k; };
    list = [...deck.show(s).map(([say, pic, sum]) => ({ say, pic, sum })), { ask: ask(), help: true }, { ask: ask() }, { end: true }];
  };
  el.innerHTML = `
  <div class="show">
    <div class="track slim" role="img"></div>
    <div class="say" aria-live="polite"></div>
    <div class="scene"></div>
    <div class="eq sum-line"></div>
    <p class="hush" role="status"></p>
    <div class="turn">
      <button data-go="-1">${icon('<path d="M15 5l-7 7 7 7"/>')}<span>${T('Back')}</span></button>
      <button data-act="again">${icon('<path d="M4 12a8 8 0 1 0 3-6.200M4 4v5h5"/>')}<span>${T('Show me again')}</span></button>
      ${CAN_TALK ? `<button data-act="voice">${icon('<path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>')}<span>${T('Read to me')}</span></button>` : ''}
      ${document.fullscreenEnabled ? `<button data-act="full">${icon('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}<span>${T('Full screen')}</span></button>` : ''}
      <button class="btn" data-go="1"><span>${T('Next')}</span>${icon('<path d="M9 5l7 7-7 7"/>')}</button>
    </div>
  </div>`;
  const box = $('.show', el), scene = $('.scene', el), say = $('.say', el), sumLine = $('.eq', el), [back, next] = $$('[data-go]', el);
  const read = () => { const x = list[at]; speak(x.end ? deck.key : x.ask ? x.ask.q : `${x.say} ${x.sum || ''}`, el); };
  const draw = (before, quiet) => {
    const x = list[at];
    $('.track', el).innerHTML = list.map((_, i) => `<span class="${i < at ? 'yes' : i === at ? 'now' : ''}"></span>`).join('');
    $('.track', el).setAttribute('aria-label', T`Slide ${at + 1} of ${list.length}`);
    box.className = 'show ' + (x.end ? 'is-end' : x.ask ? 'is-ask' : 'is-pic');
    back.disabled = at === 0;
    next.disabled = !!x.end;
    $('[data-act=again]', el).disabled = !!(x.end || x.ask);
    if (x.end) {
      const group = TOPICS.find(t => t.tabs.includes(tab)).group, plain = group === START || (group === FOUR && (level === 'easy' || tab.id === 'whole')), harder = $('.levels [aria-pressed=true]').nextElementSibling;
      say.innerHTML = `<h2>${T('Remember this')}</h2><p>${deck.key}</p>`;
      show(scene, `${plain ? `<div class="eq">${tab.view(s).eq}</div>` : ruleCards(tab.rules.slice(0, 1))}<p class="cap">${T('Now tell someone how you did it.')}</p>
        <div class="ends"><button class="btn" data-act="fresh">${T('New numbers')}</button>${harder ? `<button class="btn quiet" data-act="harder">${T`Next: ${harder.textContent}`}</button>` : ''}<a class="btn quiet" href="#/${id}/play">${T('Play with it')}</a><a class="btn quiet" href="#/${id}/quiz">${T('Practise this')}</a></div>`);
      sumLine.innerHTML = '';
    } else if (x.ask) {
      say.innerHTML = `<p>${x.help ? T('Now one together. Tap the answer.') : T('Your turn. Can you do it alone?')}</p>`;
      sumLine.innerHTML = '';
      tryIt(scene, x.ask, tab, x.help);
    } else {
      say.innerHTML = `<p>${keep(x.say)}</p>`;
      sumLine.innerHTML = keep(x.sum || '');
      show(scene, x.pic, quiet ? undefined : before);
    }
    if (reading && !quiet) read();
  };
  const turn = by => {
    if (!list[at + by]) return;
    const before = list[at].pic || '';
    at += by;
    draw(by > 0 ? before : undefined);
    const r = box.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight + 4) box.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const act = b.dataset.act;
    if (b.dataset.go) turn(+b.dataset.go);
    else if (act === 'again') draw(at ? list[at - 1].pic : '');
    else if (act === 'fresh') { make(true); at = 0; draw(''); }
    else if (act === 'harder') $('.levels [aria-pressed=true]').nextElementSibling.click();
    else if (act === 'full') { if (document.fullscreenElement) document.exitFullscreen(); else box.requestFullscreen().catch(() => { /* the browser said no */ }); }
    else if (act === 'voice') {
      reading = !reading;
      try { localStorage.setItem(VOICE_KEY, reading ? 'on' : 'off'); } catch { /* private mode */ }
      b.setAttribute('aria-pressed', reading);
      if (reading) read(); else speechSynthesis.cancel();
    }
  });
  if (CAN_TALK) $('[data-act=voice]', el).setAttribute('aria-pressed', reading);
  let finger = null;                                                // swipe left for next, right for back
  scene.addEventListener('touchstart', e => { finger = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  scene.addEventListener('touchend', e => { if (!finger) return; const t = e.changedTouches[0], dx = t.clientX - finger[0], dy = t.clientY - finger[1]; if (Math.abs(dx) > 70 && Math.abs(dy) < 50) turn(dx < 0 ? 1 : -1); finger = null; }, { passive: true });
  onKey = e => { if (e.key === 'ArrowRight') turn(1); else if (e.key === 'ArrowLeft') turn(-1); };
  redraw = () => { deck.show(s).forEach(([a, b, c], i) => { list[i] = { say: a, pic: b, sum: c }; }); if (list[at].pic) draw(undefined, true); };
  make(false);
  draw('');
}

/* one question with as many tries as it takes. The picture is there from the start, or when asked for, or after a wrong try */
function tryIt(el, k, tab, open) {
  el.innerHTML = `<div class="q-text">${keep(k.q)}</div>
    <div class="hint" ${open ? '' : 'hidden'}>${k.hint}</div>${open ? '' : `<p class="tools"><button data-act="hint">${T('Show a picture')}</button></p>`}
    <div class="answers n${k.opts.length}">${k.opts.map((o, i) => `<button data-i="${i}">${o}</button>`).join('')}</div>
    <p class="verdict" aria-live="polite"></p>`;
  const hint = $('.hint', el), said = $('.verdict', el), reveal = () => { hint.hidden = false; $('[data-act=hint]', el)?.parentNode.remove(); };
  el.onclick = e => {
    const b = e.target.closest('button');
    if (!b || !el.contains(b)) return;
    if (b.dataset.act === 'hint') { reveal(); return; }
    if (b.dataset.i === undefined) return;
    const right = k.opts[+b.dataset.i] === k.a;
    b.disabled = true;
    b.classList.add(right ? 'yes' : 'no');
    said.className = `verdict ${right ? 'yes' : 'no'}`;
    said.textContent = right ? T('Yes, that’s right.') : T('Not yet. Look at the picture and try again.');
    reveal();
    if (!right) return;
    $$('.answers button', el).forEach(x => { x.disabled = true; });
    const v = tab.view(k.s);
    hint.innerHTML = `<div class="eq small">${v.eq}</div>${v.ways[0].draw()}`;
    play(hint);
  };
}

/* ---------- play: move the numbers and choose a picture ---------- */
let wanted = null;                                                  // the kind of picture chosen last stays chosen
function learn(tab, id, el) {
  let s = level === 'easy' ? { ...tab.init } : randomState(tab, level), v;
  const lim = allLimits(tab, level), ctls = shown(tab, level);
  el.innerHTML = `
  <div class="lab">
    <div class="eq" aria-live="polite"></div>
    <div class="ctls c${ctls.length} ${ctls.length > 2 ? 'many' : ''}">${ctls.map(c => { const l = lim[c.key]; return l.opts
      ? `<fieldset class="ctl opts"><legend>${c.label}</legend>${l.opts.map(([x, t]) => `<button data-k="${c.key}" data-v="${x}">${t}</button>`).join('')}</fieldset>`
      : `<div class="ctl ${c.cls} ${(l.max - l.min) / l.step <= 12 ? 'small' : ''}"><label for="c-${c.key}">${c.label}</label><output for="c-${c.key}"></output><div><button data-k="${c.key}" data-by="-1" aria-label="${T`${c.label}: less`}">−</button><input id="c-${c.key}" data-k="${c.key}" type="range" min="${l.min}" max="${l.max}" step="${l.step}"><button data-k="${c.key}" data-by="1" aria-label="${T`${c.label}: more`}">+</button></div></div>`; }).join('')}</div>
    ${tab.note ? `<p class="note">${tab.note}</p>` : ''}
    <div class="ways" role="group" aria-label="${T('Kinds of picture')}"></div>
    <div class="pic"></div>
    <div class="tools"><button data-act="play">${T('Watch it happen')}</button>${CAN_TALK ? `<button data-act="speak">${T('Read it to me')}</button>` : ''}<button data-act="mix">${T('New numbers')}</button></div>
    <p class="hush" role="status"></p>
  </div>
  <section><h2>${T('How to work it out')}</h2><div class="work"></div></section>
  <section><h2>${T('Formulas to remember')}</h2>${ruleCards(tab.rules)}</section>
  <p class="next"><a class="btn" href="#/${id}/quiz">${T('Practise this')}</a></p>`;
  const pic = $('.pic', el), current = () => v.ways.find(w => w.id === wanted) || v.ways[0];
  let icons = '';
  const draw = () => {
    v = tab.view(s);
    const head = $('.eq', el), way = current(), list = v.ways.map(w => `<button data-way="${w.id}" aria-pressed="${w === way}">${icon(WAYS[w.id][1])}<span>${T(WAYS[w.id][0])}</span></button>`).join('');
    head.innerHTML = v.eq;
    if (head.offsetHeight > (parseFloat(head.style.minHeight) || 0)) head.style.minHeight = head.offsetHeight + 'px';   // never shrink, so sliders stay under the finger
    if (list !== icons) { $('.ways', el).innerHTML = icons = list; $('.ways', el).hidden = v.ways.length < 2; }
    pic.classList.remove('play');
    pic.innerHTML = way.draw();
    $('.work', el).innerHTML = stepList(v.steps);
    ctls.forEach(c => {
      if (c.opts) { $$(`[data-k=${c.key}]`, el).forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === s[c.key])); return; }
      const inp = $(`#c-${c.key}`, el);
      inp.value = s[c.key];
      inp.setAttribute('aria-valuetext', num(s[c.key]));
      inp.closest('.ctl').querySelector('output').textContent = num(s[c.key]);
    });
  };
  const set = (k, val) => {
    const l = lim[k], old = { ...s };
    s = { ...s, [k]: l.opts ? val : r6(Math.min(l.max, Math.max(l.min, val))) };
    if (tab.norm) tab.norm(s, k, old, level, lim);
    draw();
  };
  el.addEventListener('input', e => { if (e.target.type === 'range') set(e.target.dataset.k, +e.target.value); });
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.by) set(b.dataset.k, s[b.dataset.k] + lim[b.dataset.k].step * b.dataset.by);
    else if (b.dataset.v) set(b.dataset.k, +b.dataset.v);
    else if (b.dataset.way) { wanted = b.dataset.way; draw(); $(`[data-way=${wanted}]`, el).focus({ preventScroll: true }); play(pic); }
    else if (b.dataset.act === 'play') play(pic);
    else if (b.dataset.act === 'speak') speak(v.say, el);
    else if (b.dataset.act === 'mix') { newThing(); s = randomState(tab, level); draw(); play(pic); }
  });
  redraw = () => { $('.eq', el).style.minHeight = ''; draw(); };
  draw();
}

/* ---------- quiz ---------- */
function practise(tab, id, el) {
  let at, score, marks, k, seen;
  const track = () => `<div class="track" role="img" aria-label="${T`Question ${Math.min(at + 1, ROUND)} of ${ROUND}, ${score} right`}">${range(ROUND).map(i => `<span class="${marks[i] === undefined ? (i === at ? 'now' : '') : marks[i] ? 'yes' : 'no'}">${marks[i] === undefined ? '' : marks[i] ? '✓' : '✗'}</span>`).join('')}</div>`;
  const start = () => { at = 0; score = 0; marks = []; seen = new Set(); ask(); };
  const ask = () => {
    newThing();
    for (let i = 0; i < 25; i++) { k = makeQuestion(tab, level); if (!seen.has(k.q)) break; }   // avoid repeats when possible
    seen.add(k.q);
    const open = level === 'easy';
    el.innerHTML = `${track()}<div class="quiz"><div class="q-text">${keep(k.q)}</div>
      <div class="answers n${k.opts.length}">${k.opts.map((o, i) => `<button data-i="${i}">${o}</button>`).join('')}</div><div class="after" aria-live="polite"></div>
      <p class="tools">${open ? '' : `<button data-act="hint">${T('Show a picture')}</button>`}${CAN_TALK ? `<button data-act="speak">${T('Read it to me')}</button>` : ''}</p><p class="hush" role="status"></p>
      <div class="hint" ${open ? '' : 'hidden'}>${k.hint}</div></div>`;
  };
  const answer = btn => {
    if (marks[at] !== undefined) return;
    const right = k.opts[+btn.dataset.i] === k.a, v = tab.view(k.s);
    marks[at] = right;
    if (right) score++;
    $$('.answers button', el).forEach(b => { b.disabled = true; if (k.opts[+b.dataset.i] === k.a) b.classList.add('yes'); });
    if (!right) btn.classList.add('no');
    $('.track', el).outerHTML = track();
    $('.hint', el).remove();
    $('[data-act=hint]', el)?.remove();
    $('.after', el).innerHTML = `<p class="verdict ${right ? 'yes' : 'no'}">${right ? T('Yes, that’s right.') : k.fixed ? T('Not this time. The right answer is in green.') : T`Not this time. The answer is ${k.a}.`}</p>
      <button class="btn" data-act="next">${at + 1 < ROUND ? T('Next question') : T('See my score')}</button>
      <details ${right ? '' : 'open'}><summary>${T('See why')}</summary><div class="eq small">${v.eq}</div><div class="pic">${v.ways[0].draw()}</div>${stepList(v.steps)}</details>`;
    $('[data-act=next]', el).focus({ preventScroll: true });
  };
  const finish = () => {
    store.save(id, score);
    el.innerHTML = `${track()}<div class="quiz done"><h2 tabindex="-1">${T`You got ${score} out of ${ROUND}`}</h2>
      <p>${score === ROUND ? T('Every single one! Try bigger numbers or a new topic.') : score >= 8 ? T('You have mastered this. Ready for bigger numbers?') : score >= 5 ? T('Good work. Look at the pictures again, then have another go.') : T('This one is tricky. Watch the slideshow again, then have another go.')}</p>
      <p class="muted">${T`Best score: ${store.best(id)} out of ${ROUND}. Score 8 or more to master it.`}</p>
      <button class="btn" data-act="again">${T('Play again')}</button> <a class="btn quiet" href="#/${id}">${T('Back to the slideshow')}</a></div>`;
    $('h2', el).focus({ preventScroll: true });
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.i) answer(b);
    else if (b.dataset.act === 'next') { at++; if (at < ROUND) ask(); else finish(); }
    else if (b.dataset.act === 'again') start();
    else if (b.dataset.act === 'hint') { $('.hint', el).hidden = false; b.remove(); }
    else if (b.dataset.act === 'speak') speak(k.q, el);
  });
  start();
}

/* ---------- times tables ---------- */
function tables() {
  app.innerHTML = `<section class="lesson"><h1 tabindex="-1">${T('Times tables')}</h1><p class="intro">${T('Tap any square. The shaded rectangle has exactly that many squares in it.')}</p>
    <div class="eq" aria-live="polite"></div>
    <div class="wide"><table class="tt"><tr><th>×</th>${range(12).map(i => `<th scope="col">${i + 1}</th>`).join('')}</tr>${range(12).map(r => `<tr><th scope="row">${r + 1}</th>${range(12).map(c => `<td><button data-r="${r + 1}" data-c="${c + 1}" aria-label="${T`${r + 1} times ${c + 1}`}">${(r + 1) * (c + 1)}</button></td>`).join('')}</tr>`).join('')}</table></div>
    <p class="cap">${T('Look for twins: 3 × 7 and 7 × 3 are the same. That nearly halves what you need to learn.')}</p></section>`;
  const choose = (r, c) => {
    $('.eq').innerHTML = eq(r, '×', c, r * c);
    $$('.tt button').forEach(b => { const x = +b.dataset.r, y = +b.dataset.c; b.className = x === r && y === c ? 'hit' : x <= r && y <= c ? 'in' : x === c && y === r ? 'twin' : ''; });
  };
  $('.tt').addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(+b.dataset.r, +b.dataset.c); });
  choose(2, 3);
}

/* ---------- formula book ---------- */
function formulas() {
  app.innerHTML = `<section class="lesson book"><h1 tabindex="-1">${T('Formula book')}</h1><p class="intro">${T('Every formula from every lesson. Letters stand for any number.')}</p>
    <p class="noprint"><button class="btn" id="print">${T('Print it')}</button></p>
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
  redraw = onKey = null;
  if (CAN_TALK) speechSynthesis.cancel();
  const [t, b, m] = location.hash.replace(/^#\/?/, '').split('/'), topic = TOPICS.find(x => x.id === t);
  let stay = false, title = T('S.R.Maths: see how maths works');
  if (topic) {
    const tab = topic.tabs.find(x => x.id === b) || topic.tabs[0];
    stay = lesson(topic, tab, MODES.some(x => x[0] === m) ? m : '');
    title = `${topic.name}: ${tab.name} | S.R.Maths`;
  } else {
    lastTopic = lastLesson = null;
    if (t === 'tables') { tables(); title = `${T('Times tables')} | S.R.Maths`; }
    else if (t === 'formulas') { formulas(); title = `${T('Formula book')} | S.R.Maths`; }
    else home();
  }
  document.title = title;
  $$('.langs a').forEach(a => { a.href = `?lang=${a.lang}${location.hash}`; });
  $$('.top nav a[href^="#"]').forEach(a => {
    const h = a.getAttribute('href').slice(2);
    if (h === (t === 'tables' || t === 'formulas' ? t : '')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  if (!first && !stay) { scrollTo(0, 0); $('h1').focus({ preventScroll: true }); }
  if (!first && stay) $('.mode [aria-current], .tabs [aria-current]')?.focus({ preventScroll: true });
  first = false;
}
addEventListener('hashchange', route);
addEventListener('keydown', e => { if (onKey && !e.altKey && !e.ctrlKey && !e.metaKey && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) onKey(e); });
route();
