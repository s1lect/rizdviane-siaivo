{
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const DEMO = document.documentElement.hasAttribute('data-preview'), API = DEMO ? null : window.API;
const OPENS = Date.parse(window.OPENS_AT), CLOSES = Date.parse(window.CLOSES_AT);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
// У версії для перегляду фото вшито в pack-файли (window.IMG)
const src = (id, n, small) => { const k = `${id}-${n}`, I = window.IMG; return I ? (!small && I[k]) || I[k + 's'] : `img/${k}${small ? 's' : ''}.webp`; };
const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a > 1 && a < 5 && (b < 12 || b > 14) ? few : many; };
const votesText = n => `${n} ${plural(n, 'голос', 'голоси', 'голосів')}`;

const RAYS = ['a6a507ff', '2d80e1cb', 'aaef849f', '9e1546bf', '8950dcd1', '547714dd', 'e3cf416f', '9aed5e1f'];
ART.star($('star'), RAYS, src); ART.scene($('scene')); ART.tree($('fir')); ART.snow($('snow'));

/* ---------- Стан ---------- */
let data = { nominations: [], works: [] }, state = { phase: 'loading', votes: {}, tally: {} }, skew = 0, busy = false, shown = null, tab = null;
const byId = new Map(), order = [], ranks = new Map();
const canVote = () => state.phase === 'open' || state.phase === 'demo';
const clock = () => { const n = Date.now(); return n < OPENS ? 'soon' : n < CLOSES ? 'offline' : 'closed'; };

// Однакова кількість голосів означає однакове місце
function rank() {
  ranks.clear();
  for (const n of data.nominations) {
    const list = data.works.filter(w => w.nom === n.id && state.tally[w.id] > 0).sort((a, b) => state.tally[b.id] - state.tally[a.id] || (a.id < b.id ? -1 : 1));
    list.forEach((w, i) => { w.place = i && state.tally[list[i - 1].id] === state.tally[w.id] ? list[i - 1].place : i + 1; });
    ranks.set(n.id, list);
  }
}
const placeOf = w => ranks.get(w.nom)?.includes(w) ? w.place : 0;

let toastTimer;
function toast(text, link) {
  const t = $('toast'), host = $('view').open ? $('view') : document.body;
  if (t.parentNode !== host) host.append(t);
  t.replaceChildren(text); if (link && !$('view').open) t.append(' ', el('a', { href: '#reitynh', textContent: 'Дивитися ялинку' }));
  t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 5000);
}

// Ознаки пристрою однакові у звичайній та анонімній вкладці
function device() {
  let gpu = '';
  try { const gl = document.createElement('canvas').getContext('webgl'), x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER); } catch {}
  const s = [screen.width, screen.height].sort((a, b) => a - b);
  return [...s, screen.colorDepth, navigator.maxTouchPoints, navigator.hardwareConcurrency, navigator.platform, Intl.DateTimeFormat().resolvedOptions().timeZone, gpu].join('|');
}

async function loadState(first) {
  if (DEMO) return;
  if (API == null) { state.phase = clock(); return; }
  const vid = first && store.get('vid');
  const r = await fetch(API + '/api/state', { cache: 'no-store', headers: vid ? { 'x-vid': vid } : {} });
  if (!r.ok) throw new Error(r.status);
  const b = await r.json(); state = { ...state, ...b }; skew = b.now - Date.now();
}

const ERR = {
  device: 'З цього пристрою вже проголосували в цій номінації.',
  network: 'З вашої мережі вже надійшло забагато голосів у цій номінації. Спробуйте через мобільний інтернет.',
  soon: 'Голосування ще не почалося.', closed: 'Голосування вже завершено.'
};
async function vote(id, btn) {
  const w = byId.get(id);
  if (busy || !canVote() || state.votes[w.nom] === id) return;
  busy = true;
  try {
    const old = state.votes[w.nom];
    if (DEMO) { state.votes[w.nom] = id; if (old) state.tally[old]--; state.tally[id] = (state.tally[id] || 0) + 1; }
    else {
      const r = await fetch(API + '/api/vote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ work: id, device: device(), vid: store.get('vid') }) });
      const b = await r.json();
      if (!r.ok) { toast(ERR[b.error] || 'Голос не зараховано. Оновіть сторінку і спробуйте ще раз.'); if (b.error === 'soon' || b.error === 'closed') await loadState(); return; }
      store.set('vid', b.vid); state.votes = b.votes; state.tally = b.tally;
    }
    tab = w.nom; rank(); ART.burst(btn);
    const left = data.nominations.length - Object.keys(state.votes).length;
    toast(`${old ? 'Голос змінено' : 'Голос зараховано'}: ${w.name}, ${placeOf(w)} місце. ` + (left ? `Ще ${left} ${plural(left, 'номінація', 'номінації', 'номінацій')}.` : 'Дякуємо, ви проголосували в усіх номінаціях!'), true);
  } catch { toast('Немає зв’язку. Перевірте інтернет і спробуйте ще раз.'); }
  finally { busy = false; paint(); }
}

/* ---------- Малювання ---------- */
function paintButton(b, id) {
  const mine = state.votes[byId.get(id).nom] === id;
  b.hidden = !canVote() && !mine;
  if (b.dataset.for === id && b.getAttribute('aria-pressed') === String(mine)) return;
  b.dataset.for = id; b.setAttribute('aria-pressed', mine);
  b.innerHTML = mine ? ART.icon + 'Ваш голос' : 'Голосувати';
  b.setAttribute('aria-label', (mine ? 'Ваш голос: ' : 'Голосувати: ') + byId.get(id).name);
}
function paint() {
  rank();
  for (const c of document.querySelectorAll('.card')) {
    const w = byId.get(c.dataset.id), n = state.tally[w.id] || 0, p = placeOf(w), m = c.querySelector('.medal'), g = c.querySelector('.got');
    paintButton(c.querySelector('.vote'), w.id); c.classList.toggle('mine', state.votes[w.nom] === w.id);
    m.hidden = !p || p > 3; m.dataset.p = p; m.firstChild.textContent = p; m.setAttribute('aria-label', `${p} місце`);
    g.hidden = !n; g.textContent = `${votesText(n)}, ${p} місце`;
  }
  for (const s of document.querySelectorAll('#wall section')) s.classList.toggle('voted', !!state.votes[s.id]);
  for (const a of $('bar').querySelectorAll('a[data-nom]')) { const lit = !!state.votes[a.dataset.nom]; a.classList.toggle('lit', lit); a.setAttribute('aria-label', a.dataset.name + (lit ? ', ви проголосували' : '')); }
  $('count').textContent = `${Object.keys(state.votes).length} з ${data.nominations.length}`;
  if (shown) { paintButton($('vvote'), shown); info(); }
  rating(); tick();
}

// Місця на ялинці: [x, y, розмір] у відсотках
const SLOTS = [[50, 9, 27], [38, 32, 16], [62, 33.5, 16], [29, 51, 15], [50, 50.500, 15], [71, 52, 15], [19, 71, 14], [40, 70.500, 14], [61, 71, 14], [82, 71.500, 14]];
const toys = new Map(); let toysTab = null, lastTally = {};
function rating() {
  for (const b of $('tabs').children) b.setAttribute('aria-selected', b.dataset.nom === tab);
  const list = ranks.get(tab) || [], top = Math.max(1, state.tally[list[0]?.id] || 0);
  $('empty').hidden = !!list.length;
  $('empty').textContent = { soon: 'Ялинка чекає на перші голоси. Голосування відкриється 23 грудня о 18:00.', offline: 'Рейтинг з’явиться, щойно запрацює сервер голосування.', closed: 'У цій номінації голосів немає.' }[state.phase] || 'У цій номінації ще немає голосів. Ваш може стати першим і підняти роботу на верхівку.';

  if (toysTab !== tab) { $('toys').replaceChildren(); toys.clear(); $('list').replaceChildren(); toysTab = tab; }
  const live = new Set(list.slice(0, SLOTS.length).map(w => w.id));
  for (const [id, t] of toys) if (!live.has(id)) { t.classList.add('off'); toys.delete(id); setTimeout(() => t.remove(), 500); }
  list.slice(0, SLOTS.length).forEach((w, i) => {
    let t = toys.get(w.id); const [x, y, d] = SLOTS[i];
    if (!t) {
      t = el('button', { className: 'toy off', onclick: () => open(w.id) }, el('span', { className: 'in' }, el('img', { src: src(w.id, 1, true), alt: '' })), el('small'));
      t.style.setProperty('--x', x); t.style.setProperty('--y', Math.min(100, y + 14)); t.style.setProperty('--d', d);
      $('toys').append(t); toys.set(w.id, t); t.getBoundingClientRect(); // щоб іграшка плавно піднялася знизу
    }
    t.classList.remove('off'); t.classList.toggle('top', !i);
    t.style.setProperty('--x', x); t.style.setProperty('--y', y); t.style.setProperty('--d', d);
    t.lastChild.textContent = state.tally[w.id]; t.setAttribute('aria-label', `${w.name}, ${w.place} місце, ${votesText(state.tally[w.id])}`);
  });

  const ol = $('list'), rows = new Map([...ol.children].map(li => [li.dataset.id, li])), was = new Map([...rows].map(([id, li]) => [id, li.offsetTop]));
  const next = list.map(w => {
    let li = rows.get(w.id);
    if (!li) { li = el('li', { onclick: () => open(w.id) }, el('span', { className: 'n' }), el('img', { src: src(w.id, 1, true), alt: '', loading: 'lazy' }), el('div', {}, el('button', { textContent: w.name + (w.title ? `, «${w.title}»` : '') }), el('i')), el('span', { className: 'c' })); li.dataset.id = w.id; }
    li.children[0].textContent = w.place; li.children[3].textContent = votesText(state.tally[w.id]);
    li.querySelector('i').style.width = 100 * state.tally[w.id] / top + '%'; li.classList.toggle('mine', state.votes[w.nom] === w.id);
    if (rows.has(w.id) && state.tally[w.id] > (lastTally[w.id] || 0)) { li.classList.remove('up'); li.offsetWidth; li.classList.add('up'); }
    return li;
  });
  if (next.length !== ol.children.length || next.some((li, i) => ol.children[i] !== li)) {
    const f = document.activeElement; ol.replaceChildren(...next); if (ol.contains(f)) f.focus({ preventScroll: true });
  }
  if (!calm) for (const li of next) { const d = was.has(li.dataset.id) ? was.get(li.dataset.id) - li.offsetTop : 0; if (d) li.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.3,1.2,.4,1)' }); }
  lastTally = { ...state.tally };
}

let asked = 0;
function tick() {
  const w = $('when'), now = Date.now() + skew;
  if (state.phase === 'demo') { w.textContent = 'Демонстрація: голоси в рейтингу вигадані.'; return; }
  if (state.phase === 'loading') return;
  if (state.phase === 'offline') { w.textContent = 'Сервер голосування ще не підключено.'; return; }
  const until = (state.phase === 'soon' ? OPENS : CLOSES) - now, m = Math.max(1, Math.ceil(until / 6e4));
  const left = m >= 60 ? `${Math.floor(m / 60)} год ${m % 60} хв` : `${m} хв`;
  w.textContent = state.phase === 'soon' ? `Голосування відкриється 23 грудня о 18:00, через ${left}.` : state.phase === 'open' ? `Голосування триває. До завершення ${left}.` : 'Голосування завершено. Результати оголосимо 25 грудня.';
  if (state.phase !== 'closed' && until <= 0 && Date.now() - asked > 5000) { asked = Date.now(); loadState().then(paint, () => {}); }
}

// Порядок робіт у галереї в кожного відвідувача свій, щоб перші в списку не мали переваги
function shuffled(list) {
  let seed = +store.get('order') || 0;
  if (!seed) { seed = 1 + Math.floor(Math.random() * 2147483000); store.set('order', seed); }
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function card(w) {
  const [pw, ph] = w.photos[0];
  const pic = el('button', { className: 'pic', onclick: () => open(w.id) }, el('img', { src: src(w.id, 1, true), alt: `Робота: ${w.name}${w.title ? `, «${w.title}»` : ''}`, loading: 'lazy', decoding: 'async', width: pw, height: ph }));
  if (w.photos.length > 1) pic.append(el('span', { textContent: `${w.photos.length} фото` }));
  const c = el('article', { className: 'card' }, el('div', { className: 'medal', hidden: true, role: 'img' }, el('b')), pic, el('h3', { textContent: w.name }));
  if (w.title) c.append(el('p', { textContent: `«${w.title}»` }));
  c.append(el('p', { className: 'got', hidden: true }), el('div', { className: 'sp' }), el('button', { className: 'vote', onclick: e => vote(w.id, e.currentTarget) }));
  c.dataset.id = w.id; c.style.setProperty('--a', (pw / ph).toFixed(4));
  return c;
}
const SHORT = { lystivka: 'Листівка', palitra: 'Палітра', dekor: 'Декор', symvoly: 'Символи', litsei: 'Ліцей' };
const FIR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l5 7h-3l5 6h-3.500l5 6H14v3h-4v-3H3.500l5-6H5l5-6H7z"/></svg>';
function build() {
  $('wall').replaceChildren(...data.nominations.map(n => {
    const list = shuffled(data.works.filter(w => w.nom === n.id)); order.push(...list.map(w => w.id));
    return el('section', { id: n.id }, el('div', { className: 'garland' }), el('h2', { textContent: n.name }), el('p', { className: 'hint', textContent: `${list.length} ${plural(list.length, 'робота', 'роботи', 'робіт')}, один голос` }), el('div', { className: 'row' }, ...list.map(card)));
  }));
  const rate = el('a', { href: '#reitynh', className: 'rate', title: 'Ялинка рейтингу', innerHTML: FIR }); rate.append(el('span', { textContent: 'Рейтинг' })); rate.setAttribute('aria-label', 'Ялинка рейтингу');
  $('bar').replaceChildren(...data.nominations.map(n => { const a = el('a', { href: '#' + n.id, title: n.name, innerHTML: ART.icon }); a.dataset.nom = n.id; a.dataset.name = n.name; a.append(el('span', { textContent: SHORT[n.id] || n.name })); return a; }), el('b', { id: 'count' }), rate);
  $('tabs').replaceChildren(...data.nominations.map(n => { const b = el('button', { textContent: n.name, onclick: () => { tab = n.id; rating(); } }); b.dataset.nom = n.id; b.setAttribute('role', 'tab'); return b; }));
  tab = data.nominations[1]?.id || data.nominations[0].id;
}

/* ---------- Перегляд на весь екран ---------- */
const view = $('view'), shots = $('vshots');
let at = 0, settle;
function open(id) {
  const w = byId.get(id); shown = id;
  shots.replaceChildren(...w.photos.map(([a, b], i) => el('img', { src: src(id, i + 1), width: a, height: b, alt: `${w.name}, фото ${i + 1} з ${w.photos.length}`, loading: i ? 'lazy' : 'eager' })));
  shots.scrollLeft = at = 0;
  $('vname').textContent = w.name; info(); paintButton($('vvote'), id);
  if (!view.open) view.showModal();
}
function info() {
  const w = byId.get(shown), i = Math.round(shots.scrollLeft / (shots.clientWidth || 1)) + 1, n = state.tally[shown] || 0;
  $('vinfo').textContent = [w.title && `«${w.title}»`, data.nominations.find(n => n.id === w.nom).name, n && `${votesText(n)}, ${placeOf(w)} місце`, w.photos.length > 1 && `фото ${i} з ${w.photos.length}`].filter(Boolean).join(', ');
}
// Спершу гортаємо фото роботи, потім переходимо до сусідньої
function step(d) {
  const i = at + d;
  if (i >= 0 && i < shots.children.length) shots.scrollTo({ left: (at = i) * shots.clientWidth, behavior: calm ? 'auto' : 'smooth' });
  else open(order[(order.indexOf(shown) + d + order.length) % order.length]);
}
shots.addEventListener('scroll', () => {
  if (!shown) return;
  info(); clearTimeout(settle);
  settle = setTimeout(() => { at = Math.round(shots.scrollLeft / shots.clientWidth); }, 200); // після свайпу
}, { passive: true });
$('vprev').onclick = () => step(-1); $('vnext').onclick = () => step(1); $('vvote').onclick = e => vote(shown, e.currentTarget); $('vclose').onclick = () => view.close();
view.addEventListener('close', () => { document.querySelector(`.card[data-id="${shown}"] .pic`)?.focus({ preventScroll: true }); shown = null; });
view.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); step(d); } });
$('star').addEventListener('click', e => { const id = e.target.closest('.ray')?.dataset.id; if (byId.has(id)) open(id); });

/* ---------- Старт ---------- */
let active = Date.now();
for (const e of ['pointerdown', 'scroll', 'keydown']) addEventListener(e, () => { active = Date.now(); }, { passive: true });
(async () => {
  try {
    data = await (await fetch('works.json')).json();
    data.works.forEach(w => byId.set(w.id, w)); build();
  } catch { $('wall').firstElementChild.textContent = 'Роботи не завантажилися. Оновіть сторінку.'; return; }
  if (DEMO) {
    state.phase = 'demo'; data.works.forEach((w, i) => { state.tally[w.id] = i % 5 === 4 ? 0 : 3 + (i * 7) % 23; });
    setInterval(() => { const l = data.works.filter(w => w.nom === tab), w = l[Math.floor(Math.random() * l.length)]; state.tally[w.id] += 1 + Math.floor(Math.random() * 5); if (!document.hidden) paint(); }, 2500);
  } else {
    try { await loadState(true); } catch { state.phase = clock(); toast('Не вдалося з’єднатися із сервером голосування. Оновіть сторінку.'); }
    // Рейтинг оновлюємо, лише поки сторінку справді дивляться
    setInterval(() => { if (API != null && state.phase === 'open' && !document.hidden && !busy && Date.now() - active < 18e4) loadState().then(paint, () => {}); }, 15000);
  }
  paint(); setInterval(tick, 15000);
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();
}
