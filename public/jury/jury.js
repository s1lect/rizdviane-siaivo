{
const $ = i => document.getElementById(i), $$ = (q, r = document) => [...r.querySelectorAll(q)], esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const { S } = STORE;
const N = { lystivka: 'Листівка захисникові', palitra: 'Різдвяна палітра', dekor: 'Різдвяний декор', symvoly: 'Символи Різдва' }, WALL = { lystivka: '#6b1f33', palitra: '#14483d', dekor: '#17355c', symvoly: '#46294f' };
const A = { d: 'Дошкільнята', m: 'Молодша, 6–9 років', s: 'Середня, 10–13 років', t: 'Старша, 14–17 років', y: 'Молодь, 18–35 років', o: 'Особливе сяйво' }, NOAGE = 'Вік ще не вказано';
const CR = [['Відповідність темі та номінації', 'для листівки також зміст побажання'], ['Оригінальність задуму', 'українські різдвяні традиції та символи'], ['Художня виразність', 'композиція, колір'], ['Якість і акуратність', 'володіння технікою з урахуванням віку']];
const DIP = { 1: 'Диплом I ступеня', 2: 'Диплом II ступеня', 3: 'Диплом III ступеня', 0: 'Сертифікат учасника' }, ROM = ['', 'I', 'II', 'III'];
const AW = ['Надія конкурсу', 'Наймолодший учасник конкурсу', 'Вірність традиції', 'Приз молодіжного простору «Повір у себе»'], AWL = 'Найкраще побажання захисникам';
let O, W = [], by = {}, J = [], T = {}, me, view = '', arg = '', peek = false, shot = 0, offline = false;

/* ---------- Права ---------- */
const isJ = () => me.role !== 'admin', isA = () => me.role === 'admin', rules = () => me.role !== 'jury';
const scores = j => isA() ? S.s[j] : j === me.id && !S.set.shown ? S.s[j] : S.set.shown ? S.r?.s?.[j] || {} : j === me.id ? S.s[j] : {};
const seeAll = () => isA() || (S.set.shown && S.r), locked = () => S.set.closed;

/* ---------- Підрахунок ---------- */
const D = i => S.d[i] || {}, nomOf = w => D(w.id).nom || w.nom, catOf = w => D(w.id).cat || w.cat;
const own = (j, w) => { const e = scores(j)?.[w.id]; return e && !e.nil ? e : null; }, E = (j, w) => own(j, w) || (O.own[j]?.includes(w.name) ? { x: true, pre: true } : null);
const full = e => !!e && (e.x || (e.k?.length === 4 && e.k.every(v => v > 0))), sum = e => (e?.k || []).reduce((a, b) => a + (b || 0), 0);
const out = w => D(w.id).adm === 'no', unsolved = w => w.flags.some(f => f[0] === 'S') && !D(w.id).adm || !catOf(w), live = () => W.filter(w => !out(w));
const inHall = n => W.filter(w => nomOf(w) === n), hall = n => [...Object.keys(A), undefined].flatMap(c => inHall(n).filter(w => (catOf(w) || undefined) === c));
const doneBy = (j, n) => live().filter(w => (!n || nomOf(w) === n) && full(E(j, w))).length, need = n => live().filter(w => !n || nomOf(w) === n).length;
const P = j => J.find(a => a.id === j) || { name: '' };
function avg(w) { const a = J.map(j => E(j.id, w)).filter(e => e && !e.x && full(e)); return { n: a.length, v: a.length ? a.reduce((s, e) => s + sum(e), 0) / a.length : null, k: a.length ? CR.map((_, i) => a.reduce((s, e) => s + e.k[i], 0) / a.length) : null }; }
const f2 = v => v == null ? '—' : v.toFixed(2).replace('.', ','), autoDip = (p, c) => p == null ? null : p < 4 ? p : c === 'o' ? 3 : 0;
function rank(n, c) {
  const L = live().filter(w => nomOf(w) === n && catOf(w) === c).map(w => ({ w, ...avg(w), pr: D(w.id).pr || 0 }));
  L.sort((a, b) => (b.v ?? -1) - (a.v ?? -1) || b.pr - a.pr || a.w.name.localeCompare(b.w.name, 'uk'));
  const same = (a, b) => a.v != null && b.v != null && Math.abs(a.v - b.v) < 1e-9;
  L.forEach((r, i) => { const p = L[i - 1]; r.p = r.v == null ? null : p && same(p, r) && p.pr === r.pr ? p.p : i + 1; r.tie = L.some(o => o !== r && same(o, r) && o.pr === r.pr); });
  L.forEach(r => { const o = D(r.w.id).dip; r.dip = o != null && o !== '' ? +o : autoDip(r.p, c); }); return L;
}
const groups = () => Object.keys(N).flatMap(n => Object.keys(A).map(c => [n, c, rank(n, c)]).filter(g => g[2].length));
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c, robit = n => `${n} ${plural(n, 'робота', 'роботи', 'робіт')}`;
const th = w => `data:image/webp;base64,${T[w.id]}`, dim = w => `width="${w.th[0]}" height="${w.th[1]}"`;

/* ---------- Повідомлення й вікна ---------- */
let tt; function toast(text, undo) {
  const t = $('toast'), host = $$('dialog[open]').pop() || document.body; if (t.parentNode !== host) host.append(t); t.innerHTML = `<span>${esc(text)}</span>`;
  if (undo) { const b = document.createElement('button'); b.textContent = 'Повернути'; b.onclick = () => { undo(); t.classList.remove('on'); }; t.append(b); }
  t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), undo ? 9000 : 5000);
}
function back(boxx, ids, was) { const t = Date.now(); for (const i of ids) boxx[i] = was[i] ? { ...was[i], t } : { nil: true, t }; STORE.save(); draw(); }
function win(html) { $('boxb').innerHTML = html; if (!$('box').open) $('box').showModal(); $('box').scrollTop = 0; }
const sure = (title, text, yes) => new Promise(ok => { win(`<h2 id="boxt">${title}</h2><p style="margin-top:12px">${text}</p><div class="bts"><button class="b main" id="yes">${yes}</button><button class="b" id="nope">Скасувати</button></div>`); let r = false; $('yes').onclick = () => { r = true; $('box').close(); }; $('nope').onclick = () => $('box').close(); $('box').addEventListener('close', () => ok(r), { once: true }); });
$$('dialog>.x').forEach(x => x.onclick = () => x.parentNode.close()); $('box').addEventListener('click', e => { if (e.target === $('box')) $('box').close(); });

/* ---------- Вхід ---------- */
const HANG = ['8950dcd1', 'a6a507ff', '2d80e1cb', 'aaef849f', '547714dd', '4dec54e7'];
async function boot() {
  navigator.serviceWorker?.register('sw.js').catch(() => { });
  if (location.hash.includes('k=')) history.replaceState(null, '', location.pathname);
  await STORE.version(); me = await STORE.resume(); if (me) { try { return await enter(); } catch { STORE.logout(); } } door();
}
function door(msg) {
  $('login').hidden = false; $('app').hidden = true; $('lm').textContent = msg || '';
  if (!$('hangl').children.length) for (const [i, id] of HANG.entries()) $(i % 2 ? 'hangr' : 'hangl').insertAdjacentHTML('beforeend', `<div class="frame tilt" style="--i:${i}"><img src="../img/${id}-1s.webp" alt=""></div>`);
  $('login').classList.remove('opened'); $('login').classList.toggle('first', !msg && !document.hidden); setTimeout(() => $('login').classList.remove('first'), 3200); dust(true);
}
let dusty = null; const dust = on => { if (on && !dusty) dusty = FX.field($('dust'), 'dust'); if (!on && dusty) { dusty.stop(); dusty = null; } };
$('eye').onclick = () => { const p = $('pw'), s = p.type === 'password'; p.type = s ? 'text' : 'password'; $('eye').textContent = s ? 'Сховати' : 'Показати'; $('eye').setAttribute('aria-pressed', s); };
$('lf').onsubmit = async e => {
  e.preventDefault(); const b = $('lb'); b.disabled = true; b.textContent = 'Відчиняємо…'; $('lm').textContent = '';
  try { me = await STORE.login($('lg').value, $('pw').value, $('stay').checked); $('login').classList.remove('first'); $('login').classList.add('opened'); await Promise.all([enter(true), FX.wait(850)]); await FX.go('gate', unveil); $('pw').value = ''; }
  catch (x) { const L = $('login').classList; L.remove('opened', 'first', 'nope'); void $('login').offsetWidth; L.add('nope'); $('lm').textContent = { bad: 'Логін або пароль не підійшов. Перевірте, чи ввімкнено англійську розкладку, і спробуйте ще раз.', slow: 'Забагато спроб. Зачекайте десять хвилин і спробуйте знову.', net: 'Немає зв’язку. Перевірте інтернет і спробуйте ще раз.', old: 'Цей браузер застарий. Відкрийте сторінку в новому Chrome або Safari.' }[x.message] || 'Не вдалося увійти. Оновіть сторінку й спробуйте ще раз.'; }
  b.disabled = false; b.textContent = 'Увійти';
};
const unveil = () => { $('login').hidden = true; $('app').hidden = false; view = ''; route(true); status(); };
async function enter(wait) {
  const [d, t] = await Promise.all([STORE.json('data'), STORE.json('thumbs')]); O = d.org; W = d.works; T = t; J = O.jury; by = Object.fromEntries(W.map(w => [w.id, w]));
  await STORE.start(J.map(j => j.id), O.chair, event); STORE.offline(d.photos, () => { offline = true; });
  if (!wait) unveil();
}
const LINES = { wait: 'Перевіряю…', busy: 'Зберігаю…', yes: 'Збережено', no: 'Лише на пристрої', off: 'Без зв’язку', late: 'Оцінювання закрито' };
function status() { $('men').textContent = isA() ? 'Адміністратор' : P(me.id).name; $('st').textContent = LINES[STORE.st] || ''; }
function event(k) {
  if (k === 'nostore') return toast('Браузер не дозволяє зберігати дані. Вимкніть приватний режим, інакше оцінки зникнуть.');
  if (STORE.st === 'out') { STORE.logout(); setTimeout(() => location.reload(), 3500); return toast('Ваш пароль змінено. Увійдіть з новим.'); }
  if ($('app').hidden) return; status();
  if (k === 'data' || (view === 'admin' && !$('box').open)) { const a = document.activeElement; if (a?.id === 'note' || (a?.tagName === 'SELECT' && a !== document.body)) return nav(); draw(); }
}

/* ---------- Навігація ---------- */
const MENU = () => [...(isA() ? [['admin', 'Адмінка']] : []), ['zaly', 'Зали'], ...(rules() ? [['pytannia', 'Питання']] : []), ['pidsumky', 'Підсумки']];
function nav() { const n = live().filter(unsolved).length, on = { zala: 'zaly', robota: 'zaly' }[view] || view; $('nav').innerHTML = MENU().map(([k, v]) => `<a href="#${k}" ${k === on ? 'aria-current="page"' : ''}>${v}${k === 'pytannia' && n ? `<b>${n}</b>` : ''}</a>`).join(''); }
let last = '', lastScroll = 0;
function route(plain) {
  if (!O || $('app').hidden) return; let [v, ...r] = location.hash.slice(1).split('-'); const home = isA() ? 'admin' : 'zaly'; r = r.join('-');
  if (!['zaly', 'zala', 'robota', 'pytannia', 'pidsumky', 'admin'].includes(v) || (v === 'admin' && !isA()) || (v === 'pytannia' && !rules()) || (v === 'zala' && !N[r]) || (v === 'robota' && !by[r])) [v, r] = [home, ''];
  if (v === view && r === arg) return draw();
  const ov = view, oa = arg, V = $('view'), room = ov === 'robota' && v === 'robota', L = room ? hall(nomOf(by[r])) : [], fwd = !room || L.indexOf(by[r]) > L.indexOf(by[oa]) || nomOf(by[r]) !== nomOf(by[oa]);
  const type = ov === 'zaly' && v === 'zala' ? 'enter' : ov === 'zala' && v === 'zaly' ? 'leave' : ov === 'zala' && v === 'robota' ? 'open' : ov === 'robota' && v === 'zala' && nomOf(by[oa]) === r ? 'close' : room ? fwd ? 'next' : 'prev' : 'fade';
  if (ov === 'zala') lastScroll = scrollY;
  const tile = i => V.querySelector(`.pc[href="#robota-${i}"] .frame`), arch = n => V.querySelector(`.doors a[href="#zala-${n}"] .ar`), seen = e => { if (!e) return null; const b = e.getBoundingClientRect(); return b.bottom > 60 && b.top < innerHeight ? e : null; };
  const change = () => {
    view = v; arg = r; shot = 0; V.classList.remove('back'); clearTimeout(route.t); V.classList.add('arrive'); if (type === 'close') V.classList.add('back'); draw(); route.t = setTimeout(() => V.classList.remove('arrive'), 2600);
    if (type === 'close') { scrollTo(0, lastScroll); const t = tile(oa); if (t && !seen(t)) t.scrollIntoView({ block: 'center' }); } else scrollTo(0, 0);
    V.focus({ preventScroll: true }); dust(v === 'robota' || v === 'zala');
  };
  if (plain === true) return change();
  FX.go(type, change, () => {
    if (type === 'enter') FX.portal(arch(r)); if (type === 'open') FX.name(tile(r), 'art'); if (type === 'close') FX.name(seen(V.querySelector('.pic .frame')), 'art');
    if (room) FX.name(seen(V.querySelector('.pic')), 'piA'); if (ov === 'robota') FX.name(seen(V.querySelector('.plate')), 'plA');
  }, () => {
    if (type === 'leave') FX.portal(arch(oa)); if (type === 'open') FX.name(V.querySelector('.pic .frame'), 'art'); if (type === 'close') FX.name(seen(tile(oa)), 'art');
    if (room) FX.name(V.querySelector('.pic'), 'piB'); if (v === 'robota') FX.name(seen(V.querySelector('.plate')), 'plB');
  });
}
addEventListener('hashchange', () => route());
const PAGE = { zaly, zala, robota, pytannia, pidsumky, admin };
function draw() { if (!O || $('app').hidden) return; const y = scrollY, a = document.activeElement, q = a && $('view').contains(a) && ['data-k', 'data-v', 'data-adm', 'data-id', 'data-f', 'data-dip', 'data-aw'].filter(x => a.hasAttribute(x)).map(x => `[${x}="${a.getAttribute(x)}"]`).join(''); nav(); PAGE[view](); scrollTo(0, y); if (q) $('view').querySelector(q)?.focus({ preventScroll: true }); }

/* ---------- Зали ---------- */
function zaly() {
  const t = need(), n = isJ() ? doneBy(me.id) : 0, left = t - n, h = new Date().getHours(), hi = h < 5 ? 'Доброї ночі' : h < 11 ? 'Доброго ранку' : h < 18 ? 'Добрий день' : 'Добрий вечір';
  $('view').innerHTML = `<div class="lobby"><div class="st"><img src="a/lobby.webp" alt=""><i class="tw a" style="background-image:url(a/lobby-a.webp)"></i><i class="tw b" style="background-image:url(a/lobby-b.webp)"></i><div class="greet"><h1>${FX.letters(isJ() ? `${hi}, ${P(me.id).voc}!` : 'Зали виставки', esc)}</h1><p>${isA() ? `Тут ${robit(W.length)} у чотирьох залах. Бали ставлять члени журі зі своїх акаунтів.` : S.set.shown ? 'Оцінювання завершено. Підсумки вже відкрито.' : locked() ? 'Оцінювання закрито. Підсумки з’являться, щойно їх відкриє адміністратор.' : !left ? 'Ви оцінили всі роботи. Дякуємо! До закриття оцінювання бали ще можна змінити.' : n ? `Ви оцінили ${n} з ${t}. Залишилося ${left}, продовжуйте з <span style="white-space:nowrap">будь-якої</span> зали.` : `На вас чекають ${robit(t)} у чотирьох залах. Почніть з <span style="white-space:nowrap">будь-якої</span>: над кожною оціненою роботою загоряється лампа.`}</p></div>
<div class="doors">${Object.entries(N).map(([k, v], i) => { const d = isJ() ? doneBy(me.id, k) : 0, a = need(k); return `<a href="#zala-${k}" class="${isJ() && d === a ? 'done' : ''}" style="--bx:${[2.7, 34.2, 65.8, 97.3][i]}%"><span class="ar"><b>${v}</b><span class="s">${isA() ? robit(a) : d === a ? 'Усе оцінено' : `Оцінено ${d} з ${a}`}</span>${isJ() ? `<i class="meter"><i style="width:${d / a * 100}%"></i></i>` : ''}</span></a>`; }).join('')}</div></div></div>`;
}
// Мініатюри маленькі, тому роботи у видимій частині зали по черзі замінюються чіткішими копіями з уже збережених фото
const HD = {}; let hdRun = 0;
async function sharpen() {
  const my = ++hdRun; await FX.wait(1400); if (navigator.connection?.saveData) return;
  for (const im of $$('.pc img', $('view'))) {
    const id = im.dataset.w, w = by[id]; if (HD[id]) continue; if (my !== hdRun || view !== 'zala') return;
    try { const u = await STORE.photo(w.p[0]), b = new Image; b.src = u; await b.decode(); const h = Math.min(b.naturalHeight, 540), c = document.createElement('canvas'); c.height = h; c.width = Math.round(b.naturalWidth * h / b.naturalHeight); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, h); const B = await new Promise(r => c.toBlob(r, 'image/webp', .86)); HD[id] = URL.createObjectURL(B); const n = $('view').querySelector(`.pc img[data-w="${id}"]`); if (n) n.src = HD[id]; } catch { }
    await new Promise(r => setTimeout(r, 30));
  }
}
// Рівні ряди: звужуємо стіну, доки кількість рядів не зміниться, щоб остання робота не висіла сама
function balance() {
  for (const w of $$('.wall', $('view'))) {
    const rows = () => new Set([...w.children].map(c => c.offsetTop)).size; w.style.maxWidth = ''; const n = rows(); if (n < 2) continue; let lo = 0, hi = w.clientWidth;
    while (hi - lo > 8) { const m = (lo + hi) / 2; w.style.maxWidth = m + 'px'; rows() > n ? lo = m : hi = m; } w.style.maxWidth = Math.ceil(hi) + 'px';
  }
}
let bw = innerWidth; addEventListener('resize', () => { if (view === 'zala' && innerWidth !== bw) balance(); bw = innerWidth; });
function zala() {
  const L = hall(arg), d = isJ() ? doneBy(me.id, arg) : 0, a = need(arg), nx = isJ() && !locked() && L.find(w => !out(w) && !full(E(me.id, w)));
  const go = nx ? `<a class="b gold" href="#robota-${nx.id}">${d ? 'Продовжити оцінювання' : 'Почати оцінювання'}</a>` : '', ph = L.length < 7 ? 'min(270px,13.4vw)' : L.length < 14 ? '220px' : L.length < 20 ? '200px' : '196px';
  $('view').innerHTML = `<div class="hall" style="--w:${WALL[arg]};--ph:${ph}"><div class="hero"><div class="st"><img src="a/hall-${arg}.webp" alt=""><i class="tw a" style="background-image:url(a/hall-${arg}-a.webp)"></i><i class="tw b" style="background-image:url(a/hall-${arg}-b.webp)"></i><div class="hh"><h1>${FX.letters(N[arg])}</h1><p>${isJ() ? `Оцінено ${d} з ${a}` : robit(a)}</p>${isJ() ? `<i class="meter"><i style="width:${d / a * 100}%"></i></i>` : ''}${go}</div></div></div><div class="cornice"></div>${go ? `<div class="cta">${go}</div>` : ''}<div class="in"><div class="bays">
${[...Object.keys(A), undefined].map(c => { const G = L.filter(w => (catOf(w) || undefined) === c); return G.length ? `<section class="bay" style="--c:${G.length}"><h2 class="age">${c ? A[c] : NOAGE}</h2><div class="wall">${G.map(w => { const e = isJ() && E(me.id, w), f = full(e); return `<a class="pc ${f && !e.x || isA() ? 'on' : ''} ${out(w) ? 'out' : ''}" href="#robota-${w.id}"><i class="cone"></i><i class="lamp"></i><span class="frame tilt"><img src="${HD[w.id] || th(w)}" data-w="${w.id}" ${dim(w)} alt=""></span><span class="tag"><b>${esc(w.name)}</b>${esc(w.title || '')}${out(w) ? '<i style="color:var(--wine)">Знято</i>' : f ? `<i>${e.x ? 'Не оцінюю' : sum(e) + ' із 40'}</i>` : ''}</span></a>`; }).join('')}</div></section>` : ''; }).join('')}</div></div><div class="dado"></div><div class="floor"></div></div>`;
  $$('.pc', $('view')).forEach((p, i) => { p.style.setProperty('--i', i); p.style.setProperty('--sw', (i % 2 ? -2.5 : 2.5) + 'deg'); }); balance(); sharpen();
}

/* ---------- Робота ---------- */
function robota() {
  const w = by[arg], n = nomOf(w), L = hall(n), i = L.indexOf(w), e = isJ() ? E(me.id, w) : null, x = e?.x, ks = e?.k || [], c = catOf(w), any = ks.some(Boolean), no = x || out(w) || locked(), miss = 4 - ks.filter(Boolean).length;
  const facts = [w.school, w.teacher && 'Педагог: ' + w.teacher, w.tech].filter(Boolean).map(t => esc(t).replace(/\.$/, '')).join('. ');
  const old = $('view').querySelector('.pic'), keepPic = old?.dataset.id === w.id;
  $('view').innerHTML = `<div class="room" style="--w:${WALL[n]};--n:${x || isA() ? 4 : ks.filter(Boolean).length}"><i class="beam"></i><div class="cornice"></div><div class="in"><p class="crumb"><a href="#zala-${n}">До зали<span class="nm">«${N[n]}»</span></a><span class="meta">${c ? A[c] : NOAGE}. Робота ${i + 1} з ${L.length}</span></p>
<div class="pic" data-id="${w.id}"><i class="lamp"></i><div class="frame tilt"><button class="mat" id="mat" aria-label="Збільшити фото"><img id="im" alt="${esc(`${w.name}${w.title ? ', ' + w.title : ''}`)}" width="${w.ph[shot][0]}" height="${w.ph[shot][1]}"></button><span class="seal ${full(e) && !x ? 'on' : ''}" aria-hidden="true">${sum(e)}</span></div>${w.p.length > 1 ? `<div class="shots">${w.p.map((p, k) => `<button data-shot="${k}" ${k === shot ? 'aria-current="true"' : ''} aria-label="Фото ${k + 1}"><img alt="" data-ph="${p}"></button>`).join('')}</div>` : ''}</div>
<article class="plate"><h1>${esc(w.title || 'Без назви')}</h1><p class="who">${esc(w.name)}${w.age ? `, ${w.age} ${plural(w.age, 'рік', 'роки', 'років')}` : ''}</p><p class="facts">${facts}.</p><p class="see">${esc(w.see)}</p>
${out(w) ? '<p class="fl no"><b>Роботу знято з оцінювання.</b></p>' : ''}${w.flags.map(f => `<p class="fl ${f[0]}">${esc(f[2])}</p>`).join('')}
${isA() ? '<p class="fl">Адміністратор бачить роботи, але балів не ставить. Щоб оцінювати, увійдіть під своїм логіном члена журі.</p>' : `
${x ? `<p class="fl"><b>Ви не оцінюєте цю роботу</b>${e.pre ? `: ${esc(O.ownWhy)} (п. 5.5).` : ' (п. 5.5: свої учні та родичі).'}</p>` : O.local.includes(me.id) && w.school.startsWith('Степанівськ') && !locked() ? '<p class="fl">Якщо це ваш учень, учениця чи родич, натисніть «Не оцінюю» (п. 5.5).</p>' : ''}
<div class="${no ? 'off' : ''}" ${no ? 'inert' : ''}>${CR.map((k, a) => `<fieldset class="cr"><legend>${k[0]}<small>${k[1]}</small></legend><div class="rule" data-v="${ks[a] || 0}" style="--v:${ks[a] || 0}"><i class="fill"></i><i class="knob"></i>${Array.from({ length: 10 }, (_, b) => `<button data-k="${a}" data-v="${b + 1}" class="${b < (ks[a] || 0) ? 'on' : ''}" aria-pressed="${ks[a] === b + 1}">${b + 1}</button>`).join('')}</div></fieldset>`).join('')}</div>
<div class="sum"><strong>${x ? '—' : `<span id="tot" data-v="${sum(e)}">${sum(e)}</span>`}<small> із 40</small></strong><p id="say">${locked() ? 'Оцінювання закрито' : x ? 'Без оцінки' : full(e) ? 'Оцінено' : any ? `Ще ${miss} ${plural(miss, 'критерій', 'критерії', 'критеріїв')}` : 'Поставте бал за кожним критерієм'}</p>${out(w) || locked() ? '' : `<div class="bts"><button class="b" id="abst">${x ? 'Усе ж оцінити' : 'Не оцінюю'}</button>${x ? '' : `<button class="b" id="clr" ${any ? '' : 'hidden'}>Стерти</button>`}</div>`}</div>
<label class="lab" for="note">Примітка<input type="text" id="note" maxlength="300" ${locked() ? 'disabled' : ''} value="${esc(e?.n || '')}" placeholder="Наприклад: висунути на відзнаку"></label>`}
<div class="go">${isJ() && !locked() ? `<button class="b main ${full(e) && !x ? 'ready' : ''}" id="next">${full(e) || out(w) ? 'Наступна неоцінена' : 'Пропустити, наступна неоцінена'}</button>` : ''}<button class="b" data-to="${L[i - 1]?.id || ''}" ${i ? '' : 'disabled'}>Попередня</button><button class="b" data-to="${L[i + 1]?.id || ''}" ${L[i + 1] ? '' : 'disabled'}>Наступна</button></div></article></div><div class="dado"></div><div class="floor"></div></div>`;
  if (keepPic) { const s = old.querySelector('.seal'); s.className = `seal ${full(e) && !x ? 'on' : ''}`; s.textContent = sum(e); $('view').querySelector('.pic').replaceWith(old); } else pics(w);
}
// Бал змінюється на місці, без перемальовування, щоб планка й світло рухалися плавно
function score(had) {
  const w = by[arg], e = E(me.id, w), ks = e.k, f = full(e), V = $('view'), miss = 4 - ks.filter(Boolean).length, any = ks.some(Boolean); if (e.x || !$('tot') || !$('clr')) draw(); $('clr').hidden = !any;
  $$('.rule', V).forEach((r, a) => { r.dataset.v = ks[a] || 0; r.style.setProperty('--v', ks[a] || 0); $$('button', r).forEach((b, i) => { b.className = i < ks[a] ? 'on' : ''; b.setAttribute('aria-pressed', ks[a] === i + 1); }); });
  FX.count($('tot'), sum(e)); $('say').textContent = f ? 'Оцінено' : any ? `Ще ${miss} ${plural(miss, 'критерій', 'критерії', 'критеріїв')}` : 'Поставте бал за кожним критерієм';
  const R = V.querySelector('.room'), s = V.querySelector('.seal'), n = $('next'); R.style.setProperty('--n', ks.filter(Boolean).length); s.textContent = sum(e); s.classList.toggle('on', f); n.classList.toggle('ready', f); n.textContent = f ? 'Наступна неоцінена' : 'Пропустити, наступна неоцінена';
  if (f && !had) { R.classList.remove('flare'); void R.offsetWidth; R.classList.add('flare'); navigator.vibrate?.(18); }
}
function pics(w) {
  const id = w.id, im = $('im'); im.width = w.ph[shot][0]; im.height = w.ph[shot][1]; $$('.shots button').forEach((b, k) => k === shot ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  if (!im.src) im.src = shot ? '' : th(w); const s = shot;
  STORE.photo(w.p[s]).then(u => { if (arg === id && s === shot && $('im')) $('im').src = u; }).catch(() => { if (arg === id) toast('Фото не завантажилося. Перевірте інтернет.'); });
  $$('.shots img').forEach(m => STORE.photo(+m.dataset.ph).then(u => m.src = u).catch(() => { }));
  const L = hall(nomOf(w)), nx = L[L.indexOf(w) + 1]; if (nx) STORE.photo(nx.p[0]).catch(() => { });
}
function put(p) { const w = by[arg], o = E(me.id, w) || {}; S.s[me.id][w.id] = { k: o.k || [0, 0, 0, 0], x: !!o.x, n: o.n || '', ...p, t: Date.now() }; STORE.save(); }
function nextUn() {
  const f = w => !out(w) && !full(E(me.id, w)), n0 = nomOf(by[arg]), L = hall(n0), i = L.indexOf(by[arg]); let n = [...L.slice(i + 1), ...L.slice(0, i)].find(f);
  if (!n) { const o = Object.keys(N), k = o.indexOf(n0); for (const h of [...o.slice(k + 1), ...o.slice(0, k)]) if (n = hall(h).find(f)) { toast(`Залу «${N[n0]}» оцінено. Переходимо до зали «${N[h]}».`); break; } }
  if (n) location.hash = 'robota-' + n.id; else if (f(by[arg])) toast('Залишилася тільки ця робота.'); else { location.hash = 'zaly'; toast('Ви оцінили всі роботи. Дякуємо!'); }
}
$('zoom').querySelector('img').onclick = e => { const b = e.target.parentNode, r = e.target.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height; b.classList.toggle('z'); if (b.className) { b.scrollLeft = b.scrollWidth * fx - b.clientWidth / 2; b.scrollTop = b.scrollHeight * fy - b.clientHeight / 2; } };

/* ---------- Питання ---------- */
const GT = { form: 'Без анкети та вікової категорії', dup: 'Кілька робіт від однієї учасниці', nom: 'Номінація під питанням', card: 'Вимоги до листівки', size: 'Формат роботи', copy: 'Можливе копіювання' };
function dec(i, p) { S.d[i] = { ...D(i), ...p, t: Date.now() }; STORE.save(); }
function pytannia() {
  const seen = new Set, n = live().filter(unsolved).length;
  $('view').innerHTML = `<div class="sheet"><div class="in"><h1>${n ? `${plural(n, 'Залишилася', 'Залишилося', 'Залишилося')} ${robit(n)} з питаннями` : 'Усі питання вирішено'}</h1><p class="lead">Рішення тут приймають голова журі та адміністратор. Вони одразу змінюють перелік робіт і підсумки для всіх.</p>
${Object.entries(GT).map(([t, h]) => { const L = W.filter(w => !seen.has(w.id) && w.flags.some(f => f[0] === 'S' && f[1] === t)).sort((a, b) => a.name.localeCompare(b.name, 'uk')); L.forEach(w => seen.add(w.id)); return L.length ? `<h2>${h}</h2><div style="margin-top:14px">${L.map(w => { const d = D(w.id), ex = w.flags.filter(f => f[0] === 'S' && f[1] !== 'form').map(f => f[2]); return `<div class="q"><a class="im" href="#robota-${w.id}" aria-label="Відкрити роботу: ${esc(w.name)}"><img src="${th(w)}" ${dim(w)} alt="" style="height:auto;width:auto"></a><div><b>${esc(w.name)}</b><p>${esc([w.title && `«${w.title}»`, N[nomOf(w)], catOf(w) && A[catOf(w)].toLowerCase()].filter(Boolean).join(', '))}</p>${ex.map(x => `<p>${esc(x)}</p>`).join('')}${w.id === 'afee2d08' ? '<p>У назві файлу вказано 9-Б клас.</p>' : ''}</div><div class="ctl"><div class="seg"><button data-adm="yes" data-id="${w.id}" aria-pressed="${d.adm === 'yes'}">Допустити</button><button class="n" data-adm="no" data-id="${w.id}" aria-pressed="${d.adm === 'no'}">Зняти</button></div>${w.cat ? '' : `<select data-f="cat" data-id="${w.id}" aria-label="Вікова категорія"><option value="">Вкажіть вікову категорію</option>${Object.entries(A).map(([k, v]) => `<option value="${k}" ${d.cat === k ? 'selected' : ''}>${v}</option>`).join('')}</select>`}${t === 'nom' ? `<select data-f="nom" data-id="${w.id}" aria-label="Номінація">${Object.entries(N).map(([k, v]) => `<option value="${k}" ${nomOf(w) === k ? 'selected' : ''}>${v}</option>`).join('')}</select>` : ''}</div></div>`; }).join('')}</div>` : ''; }).join('')}
<h2>Загальні питання</h2><div class="two">${O.general.map(g => `<div><h3>${esc(g[0])}</h3><p>${esc(g[1])}</p></div>`).join('')}</div></div></div>`;
}

/* ---------- Підсумки ---------- */
function pidsumky() {
  const t = need(), all = J.every(j => doneBy(j.id) === t), ed = rules();
  if (!seeAll() || (isA() && !S.set.shown && !all && !peek)) {
    $('view').innerHTML = `<div class="sheet"><div class="in"><h1>Підсумки ще закрито</h1><p class="lead">${isA() ? 'Не всі члени журі завершили. Ви теж член журі, тож краще не дивитися на чужі бали, доки не закінчите оцінювати сами.' : STORE.st === 'no' ? 'Спільне збереження ще не ввімкнено. Підсумки покаже адміністратор зі свого екрана.' : 'Щоб думки членів журі не впливали одна на одну, підсумки з’являться тут, коли всі завершать і адміністратор їх відкриє.'}</p>${isA() ? '<div class="bts" style="margin-top:22px"><button class="b" id="peek">Усе одно показати проміжні</button></div>' : ''}</div></div>`; return;
  }
  const G = groups(), un = live().filter(unsolved).length;
  let h = `<div class="sheet"><div class="in"><h1>Підсумки журі</h1><p class="lead">${all ? 'Усі оцінки зібрано.' : 'Це проміжні підсумки: оцінено ще не все.'} Місця визначено за середнім балом (п. 5.6 Положення).</p><div class="bts" style="margin-top:22px"><button class="b main" id="cer">Оголосити переможців</button><button class="b gold" id="prot">Протокол журі (Word)</button><button class="b" id="cptxt">Копіювати підсумки</button></div>${un ? `<p class="warn">Є ${robit(un)} з невирішеними питаннями.${ed ? ' Закрийте їх у розділі «Питання».' : ''}</p>` : ''}`;
  for (const n in N) {
    h += `<h2>${N[n]}</h2>`;
    for (const [, c, L] of G.filter(g => g[0] === n)) {
      const tie = L.filter(r => r.tie && r.p <= 3);
      h += `<div class="grp"><h3>${A[c]}</h3>${[...new Set(tie.map(r => f2(r.v)))].map(v => { const Z = tie.filter(r => f2(r.v) === v); return `<div class="warn" style="margin-bottom:10px">Однаковий бал ${v}: ${ed ? 'кого голова журі ставить вище (п. 5.8)?' : 'місце визначить голова журі (п. 5.8).'}${ed ? `<div class="bts">${Z.map(r => `<button class="b" data-pr="${r.w.id}">${esc(r.w.name)}${Z.some(o => o !== r && o.w.name === r.w.name) ? ', ' + esc(r.w.title) : ''}</button>`).join('')}</div>` : ''}</div>`; }).join('')}
<ol class="rk">${L.map(r => `<li class="${r.dip === 1 ? 'i' : ''}"><span class="p">${r.p == null ? '—' : r.p}</span><a class="im" href="#robota-${r.w.id}" tabindex="-1"><img src="${th(r.w)}" ${dim(r.w)} alt="" style="width:auto;height:auto"></a><span><b>${esc(r.w.name)}</b><small>${esc([r.w.title && `«${r.w.title}»`, r.w.school].filter(Boolean).join(', '))}</small>${r.k ? `<small>${r.k.map(v => v.toFixed(1).replace('.', ',')).join(' + ')}, оцінили ${r.n}${D(r.w.id).pr ? ', місце за голосом голови' : ''}</small>` : ''}</span><span class="v">${f2(r.v)}</span>${ed ? `<select class="ctlx" data-dip="${r.w.id}" aria-label="Відзнака: ${esc(r.w.name)}"><option value="">${r.p == null ? 'Ще без оцінок' : DIP[autoDip(r.p, c)]}</option>${[1, 2, 3, 0].map(k => `<option value="${k}" ${String(D(r.w.id).dip ?? '') === String(k) ? 'selected' : ''}>${DIP[k]} (вручну)</option>`).join('')}</select>` : `<span class="ctlx">${r.dip == null ? '' : DIP[r.dip]}</span>`}</li>`).join('')}</ol></div>`;
    }
    const nc = live().filter(w => nomOf(w) === n && !catOf(w)); if (nc.length) h += `<p class="warn">Поза рейтингом, бо не вказано вікову категорію: ${nc.map(w => esc(w.name)).join(', ')}.</p>`;
    const V = W.filter(w => w.nom === n).sort((a, b) => b.votes - a.votes).slice(0, 3);
    h += `<div class="grp"><h3>Глядацькі симпатії</h3><div class="vt">${V.map(w => `<div><span>${esc(w.name)}</span><b>${w.votes}</b></div>`).join('')}</div>${out(V[0]) ? '<p class="warn">Лідера глядацького голосування знято з конкурсу. Вирішіть, чи переходить приз до наступної роботи.</p>' : ''}</div>`;
    const Q = [...AW, ...(n === 'lystivka' ? [AWL] : [])];
    if (ed) h += `<div class="grp"><h3>Заохочувальні відзнаки</h3><div class="aw">${Q.map((a, i) => `<label>${a}<select data-aw="${n + i}"><option value="">Не присуджувати</option>${live().filter(w => nomOf(w) === n).map(w => `<option value="${w.id}" ${S.a[n + i]?.w === w.id ? 'selected' : ''}>${esc(w.name + (w.title ? ', ' + w.title : '') + (w.age ? `, ${w.age} р.` : ''))}</option>`).join('')}</select></label>`).join('')}</div></div>`;
    else { const X = Q.map((a, i) => [a, by[S.a[n + i]?.w]]).filter(a => a[1]); if (X.length) h += `<div class="grp"><h3>Заохочувальні відзнаки</h3><div class="vt">${X.map(a => `<div><span>${a[0]}</span><b>${esc(a[1].name)}</b></div>`).join('')}</div></div>`; }
  }
  $('view').innerHTML = h + '</div></div>';
}
function text() { let t = 'Підсумки журі «Різдвяне сяйво України — 2026»\n'; for (const [n, c, L] of groups()) t += `\n${N[n]}. ${A[c]}\n` + L.map(r => `${r.p ?? '—'}. ${r.w.name}${r.w.title ? ` («${r.w.title}»)` : ''}: ${f2(r.v)}${r.dip != null ? ', ' + DIP[r.dip].toLowerCase() : ''}`).join('\n') + '\n'; return t; }

/* ---------- Адмінка ---------- */
const eyeOn = new Set, URL0 = location.origin + location.pathname;
const ago = t => { if (!t) return 'ще не заходили'; const m = Math.round((Date.now() - t) / 60000); return m < 2 ? 'зараз на сайті' : m < 60 ? `${m} хв тому` : new Date(t).toLocaleString('uk', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); };
const invite = j => `${j.voc}, добрий день!\n\nЦе ваш особистий вхід для оцінювання робіт конкурсу «Різдвяне сяйво України».\n\nСторінка: ${URL0}\nЛогін: ${j.login}\nПароль: ${S.vault.pw[j.id]?.p}\n\nПароль лише для вас, будь ласка, нікому його не передавайте. Відкрити можна з телефона або комп’ютера.`;
function admin() {
  const t = need(), un = live().filter(unsolved).length, srv = !['no', 'wait'].includes(STORE.st), inn = J.filter(j => S.seen[j.id]).length, all = J.filter(j => doneBy(j.id) === t).length;
  $('view').innerHTML = `<div class="sheet"><div class="in"><h1>Адмінка</h1><p class="lead">Керуйте доступом, стежте за перебігом і відкрийте підсумки, коли всі завершать. Чужі бали змінити звідси не можна.</p>
<ul class="chk"><li class="${srv ? 'y' : ''}"><span><b>Спільний сервер ${srv ? 'працює' : 'ще не оновлено'}</b>${srv ? '' : '<br>Без нього оцінки лишаються на пристроях журі. На комп’ютері, звідки запускали голосування, двічі клацніть <code>onovyty-server.cmd</code> у папці проєкту.'}</span></li><li class="${un ? '' : 'y'}"><span><b>${un ? `Невирішені питання: ${un}` : 'Усі питання щодо робіт вирішено'}</b>${un ? '<br><a href="#pytannia">Перейти до питань</a>' : ''}</span></li>${srv ? `<li class="${inn === 5 ? 'y' : ''}"><b>Увійшли ${inn} з ${J.length} членів журі</b></li><li class="${all === 5 ? 'y' : ''}"><b>Завершили оцінювання ${all} з ${J.length}</b></li>` : ''}</ul>
<h2>Перебіг</h2><table class="tb"><thead><tr><th>Член журі</th>${Object.values(N).map(v => `<th class="num">${v}</th>`).join('')}<th class="num">Разом</th></tr></thead><tbody>${J.map(j => `<tr><td><b>${esc(j.name)}</b><small>${srv ? ago(S.seen[j.id]) : 'стане видно після оновлення сервера'}</small></td>${Object.keys(N).map(k => { const d = doneBy(j.id, k), a = need(k); return `<td class="num ${d === a ? 'full' : ''}" data-l="${N[k].split(' ').pop()}">${d} з ${a}<span class="pg"><i style="width:${a ? d / a * 100 : 0}%"></i></span></td>`; }).join('')}<td class="num ${doneBy(j.id) === t ? 'full' : ''}" data-l="Разом">${doneBy(j.id)} з ${t}</td></tr>`).join('')}</tbody></table>
<h2>Оцінювання й підсумки</h2><p class="lead">${S.set.shown ? 'Оцінювання закрито, підсумки бачать усі члени журі.' : S.set.closed ? 'Оцінювання закрито. Підсумки бачите лише ви.' : 'Оцінювання відкрито. Бали одне одного члени журі не бачать.'}</p><div class="bts" style="margin-top:16px">${S.set.shown || S.set.closed ? '<button class="b" id="reopen">Продовжити оцінювання</button>' : ''}${S.set.shown ? '' : `<button class="b main" id="reveal" ${srv ? '' : 'disabled'}>Закрити оцінювання й показати підсумки журі</button>`}<a class="b" href="#pidsumky">Переглянути підсумки</a></div>
<h2>Входи журі</h2><p class="lead">Паролі бачите лише ви. Надсилайте запрошення кожному особисто, не в спільний чат.</p><div class="acc">${J.map(j => { const p = S.vault.pw[j.id], self = S.own.includes(j.id); return `<div><h3>${esc(j.name)}</h3><p class="m s">${esc(j.post)}</p><dl><dt>Логін</dt><dd>${esc(j.login)}</dd><dt>Пароль</dt><dd>${self ? 'власний, його знає лише член журі' : p ? eyeOn.has(j.id) ? `${esc(p.p)} <button data-eye="${j.id}">сховати</button>` : `•••••••••••• <button data-eye="${j.id}">показати</button>` : ''}</dd></dl><div class="bts"><button class="b gold" data-inv="${j.id}" ${self ? 'disabled' : ''}>Копіювати запрошення</button><button class="b" data-new="${j.id}" ${srv ? '' : 'disabled'}>Новий пароль</button></div></div>`; }).join('')}</div>
<h2>Документи</h2><div class="bts" style="margin-top:16px"><button class="b gold" id="prot">Протокол журі (Word)</button><button class="b" id="allsh">Оцінювальні листи всіх (Word)</button>${srv ? '' : '<button class="b" id="incode">Прийняти код оцінок</button>'}</div></div></div>`;
}

/* ---------- Дії на сторінці ---------- */
$('view').onclick = async e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, w = by[arg];
  if (d.k) { const id = me.id, had = full(E(id, w)), k = [...(E(id, w)?.k || [0, 0, 0, 0])]; k[d.k] = k[d.k] == d.v ? 0 : +d.v; put({ k, x: false }); score(had); if (!had && full(E(id, w)) && doneBy(id) === need()) toast('Ви оцінили всі роботи. Дякуємо!'); }
  else if (b.id === 'abst') { put({ x: !E(me.id, w)?.x }); draw(); }
  else if (b.id === 'clr') { const was = { [w.id]: structuredClone(S.s[me.id][w.id]) }; put({ k: [0, 0, 0, 0], x: false }); draw(); toast('Бали стерто.', () => back(S.s[me.id], [w.id], was)); }
  else if (b.id === 'next') nextUn(); else if (d.to) location.hash = 'robota-' + d.to;
  else if (d.shot) { shot = +d.shot; pics(w); } else if (b.id === 'mat') { const z = $('zoom'); z.querySelector('div').className = ''; z.querySelector('img').src = $('im').src; z.showModal(); }
  else if (d.adm) { const o = D(d.id).adm, was = { [d.id]: { ...D(d.id) } }; dec(d.id, { adm: o === d.adm ? '' : d.adm }); draw(); if (D(d.id).adm === 'no') toast(`${by[d.id].name}: роботу знято.`, () => back(S.d, [d.id], was)); }
  else if (d.pr) { const was = { [d.pr]: { ...D(d.pr) } }; dec(d.pr, { pr: (D(d.pr).pr || 0) + 1 }); draw(); toast(`Вище місце: ${by[d.pr].name}.`, () => back(S.d, [d.pr], was)); }
  else if (b.id === 'peek') { peek = true; draw(); } else if (b.id === 'cer') ceremony(); else if (b.id === 'prot') word('Протокол журі', protocol); else if (b.id === 'allsh') word('Оцінювальні листи журі', X => sheets(X, J.map(j => j.id))); else if (b.id === 'cptxt') copy(text(), 'Підсумки скопійовано.');
  else if (d.eye) { eyeOn.has(d.eye) ? eyeOn.delete(d.eye) : eyeOn.add(d.eye); draw(); }
  else if (d.inv) copy(invite(P(d.inv)), `Запрошення скопійовано. Надішліть його особисто: ${P(d.inv).name}.`);
  else if (d.new) { const j = P(d.new); if (!await sure('Новий пароль', `Старий пароль одразу перестане діяти, і ${esc(j.name)} входитиме з новим. Оцінки збережуться.`, 'Створити')) return; try { await STORE.setPass(j.id, STORE.make()); eyeOn.add(j.id); draw(); toast('Новий пароль створено. Надішліть запрошення ще раз.'); } catch { toast('Не вдалося змінити пароль. Перевірте інтернет.'); } }
  else if (b.id === 'reveal') { const m = J.filter(j => doneBy(j.id) < need()); if (!await sure('Показати підсумки?', `${m.length ? `Ще не завершили: ${m.map(j => esc(j.name)).join(', ')}. ` : 'Усі завершили оцінювання. '}Бали більше не можна буде змінити, а середні оцінки побачать усі члени журі. За потреби оцінювання можна відновити.`, 'Закрити й показати')) return; act({ closed: true, shown: true }, true, 'Підсумки відкрито для всього журі.'); }
  else if (b.id === 'reopen') act({ closed: false, shown: false }, false, 'Оцінювання знову відкрито, підсумки сховано.');
  else if (b.id === 'incode') { win('<h2 id="boxt">Код оцінок</h2><p style="margin-top:10px">Вставте код, який надіслав член журі.</p><textarea id="code" aria-label="Код оцінок" placeholder="RS26-…"></textarea><div class="bts"><button class="b main" id="cgo">Додати оцінки</button></div>'); $('cgo').onclick = () => { const r = decode($('code').value); if (!r) return toast('Код неповний або пошкоджений. Попросіть надіслати його ще раз одним повідомленням.'); $('box').close(); draw(); toast(`${P(r.j).name}: додано оцінок ${r.n}.`); }; }
};
const act = async (set, pub, msg) => { toast('Зберігаю…'); try { await STORE.state(set, pub); draw(); toast(msg); } catch { toast('Не вдалося. Перевірте інтернет і спробуйте ще раз.'); } };
$('view').onchange = e => { const d = e.target.dataset; if (d.f) { dec(d.id, { [d.f]: e.target.value }); draw(); } if (d.dip) { dec(d.dip, { dip: e.target.value }); draw(); } if (d.aw) { S.a[d.aw] = { w: e.target.value, t: Date.now() }; STORE.save(); draw(); } };
$('view').oninput = e => { if (e.target.id === 'note') put({ n: e.target.value }); };
addEventListener('keydown', e => {
  if ($('show').open) { if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft') step(-1); return; }
  if (view !== 'robota' || $$('dialog[open]').length || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const L = hall(nomOf(by[arg])), n = L[L.indexOf(by[arg]) + d]; if (n) location.hash = 'robota-' + n.id;
});

/* ---------- Мій акаунт ---------- */
const TELL = () => ({ yes: 'Оцінки збережено на спільному сервері. Їх бачите лише ви та адміністратор, доки не відкрито підсумки.', busy: 'Зберігаю…', wait: 'Перевіряю…', no: 'Спільний сервер ще не ввімкнено, тому оцінки лежать на цьому пристрої. Коли закінчите, надішліть код адміністратору.', off: 'Немає зв’язку. Оцінки в безпеці на цьому пристрої й надішлються самі, щойно зв’язок з’явиться.', late: 'Оцінювання закрито, а останні ваші зміни не встигли надіслатися. Попросіть адміністратора продовжити оцінювання.' }[STORE.st] || '') + (offline ? ' Усі роботи завантажено, оцінювати можна й без інтернету.' : '');
$('me').onclick = () => {
  win(`<h2 id="boxt">${isA() ? 'Адміністратор' : esc(P(me.id).name)}</h2>${isJ() ? `<p style="margin-top:8px">Оцінено ${doneBy(me.id)} з ${need()}</p>` : ''}<h3>Збереження</h3><p>${isA() && STORE.st === 'yes' ? 'Зв’язок зі спільним сервером є.' : esc(TELL())}</p>${isJ() ? `<div class="bts"><button class="b gold" id="mysh">Мій оцінювальний лист (Word)</button>${['no', 'off'].includes(STORE.st) ? '<button class="b" id="mk">Надіслати код оцінок</button>' : ''}</div>` : ''}
<h3>Змінити пароль</h3>${STORE.st === 'yes' ? '<form id="pf"><input type="text" name="username" autocomplete="username" hidden value="' + esc(isA() ? 'admin' : P(me.id).login) + '"><label>Новий пароль, щонайменше 10 символів<input type="password" id="p1" autocomplete="new-password" minlength="10" required></label><label>Ще раз<input type="password" id="p2" autocomplete="new-password" required></label><div class="bts"><button class="b">Змінити пароль</button></div></form>' : '<p>Стане доступно, коли з’явиться зв’язок зі спільним сервером.</p>'}
<h3>Вихід</h3><p>На чужому пристрої обов’язково вийдіть після роботи.</p><div class="bts"><button class="b main" id="bye">Вийти</button></div>`);
  if ($('mysh')) $('mysh').onclick = () => word('Оцінювальний лист ' + P(me.id).name.split(' ')[1], X => sheets(X, [me.id]));
  if ($('mk')) $('mk').onclick = async () => { const c = enc(me.id); if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { return await navigator.share({ text: c }); } catch (e) { if (e.name === 'AbortError') return; } } copy(c, 'Код скопійовано. Надішліть його адміністратору.'); };
  if ($('pf')) $('pf').onsubmit = async e => { e.preventDefault(); if ($('p1').value !== $('p2').value) return toast('Паролі не збігаються.'); const b = e.submitter || $('pf').querySelector('button'); b.disabled = true; try { await STORE.setPass(me.id, $('p1').value); $('box').close(); toast('Пароль змінено.'); } catch { b.disabled = false; toast('Не вдалося змінити пароль. Перевірте інтернет.'); } };
  $('bye').onclick = async () => { const b = $('bye'); if (isJ() && ['no', 'off', 'late', 'busy'].includes(STORE.st) && doneBy(me.id) && !b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Оцінки ще не передано. Усе одно вийти?'; return; } STORE.st === 'yes' ? await STORE.wipe() : STORE.logout(); location.replace(location.pathname); };
};
const copy = async (t, m) => { try { await navigator.clipboard.writeText(t); toast(m); } catch { win(`<h2 id="boxt">Скопіюйте вручну</h2><textarea id="code" style="min-height:240px">${esc(t)}</textarea>`); $('code').select(); } };
const chk = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt()) % 9973, 7);
function enc(j) { const s = W.map(w => { const e = E(j, w); return !e ? '0000' : e.x ? 'XXXX' : (e.k || [0, 0, 0, 0]).map(v => v === 10 ? 'A' : v || 0).join(''); }).join(''); return `RS26-${j}-${s}-${chk(j + s)}`; }
function decode(t) {
  const m = t.replace(/\s+/g, '').match(/RS26-([a-z]{3})-([0-9AX]+)-(\d+)/i); if (!m) return null; const j = m[1].toLowerCase(), s = m[2].toUpperCase(); if (!S.s[j] || s.length !== W.length * 4 || chk(j + s) != m[3]) return null;
  let n = 0; W.forEach((w, i) => { const c = s.slice(i * 4, i * 4 + 4); if (c === '0000') return; n++; S.s[j][w.id] = { k: c === 'XXXX' ? [0, 0, 0, 0] : [...c].map(v => v === 'A' ? 10 : +v || 0), x: c === 'XXXX', n: S.s[j][w.id]?.n || '', t: 1 }; }); STORE.save(); return { j, n };
}

/* ---------- Оголошення переможців ---------- */
let deck = [], at = 0;
function ceremony() {
  deck = [{ h: 'Різдвяне сяйво України', p: 'Оголошуємо переможців конкурсу 2026 року' }];
  for (const n in N) {
    const G = groups().filter(g => g[0] === n); if (!G.some(g => g[2].some(r => r.dip > 0))) continue; deck.push({ h: N[n] });
    for (const [, c, L] of G) for (const r of L.filter(r => r.dip > 0).sort((a, b) => b.dip - a.dip || a.v - b.v)) deck.push({ w: r.w, d: DIP[r.dip], n: `${N[n]}. ${A[c]}` });
    for (const [i, a] of [...AW, AWL].entries()) { const w = by[S.a[n + i]?.w]; if (w && !out(w)) deck.push({ w, d: a, n: N[n] }); }
    const v = W.filter(w => w.nom === n && !out(w)).sort((a, b) => b.votes - a.votes)[0]; if (v) deck.push({ w: v, d: 'Приз глядацьких симпатій', n: N[n] });
  }
  if (deck.length < 3) return toast('Оголошувати ще нічого: немає жодної оцінки.'); deck.push({ h: 'Дякуємо кожному учаснику!', p: 'Ваші листівки поїдуть до захисників і захисниць України. Щасливого Різдва!' });
  at = 0; $('show').className = ''; $('show').showModal(); $('show').requestFullscreen?.().catch(() => { }); paint(); setTimeout(() => $('show').classList.add('open'), 600);
}
let gold = null, turn = 0;
async function slide() { const my = ++turn; gold?.stop(); $('show').classList.remove('seek'); $('slide').classList.add('dim'); await FX.wait(260); if (my === turn && $('show').open) paint(my); }
async function paint(my = ++turn) {
  const s = deck[at], b = $('slide'); $('scount').textContent = `${at + 1} з ${deck.length}`; $('sprev').disabled = !at; $('snext').disabled = at === deck.length - 1; b.scrollTop = 0;
  if (s.h) { b.className = 't'; if (at && at === deck.length - 1) gold = FX.field($('gold'), 'gold'); b.innerHTML = `<div><h2>${FX.letters(s.h, esc)}</h2>${s.p ? `<p>${esc(s.p)}</p>` : ''}</div>`; return; }
  b.className = ''; b.innerHTML = `<div class="ph rv hid"><i class="lamp"></i><div class="frame"><img alt="" src="${th(s.w)}" width="${s.w.ph[0][0]}" height="${s.w.ph[0][1]}" style="width:auto;height:auto"></div></div><div class="tx"><p class="d">${esc(s.d)}</p><h2 class="hid">${FX.letters(s.w.name, esc)}</h2><p class="hid">${esc([s.w.title && `«${s.w.title}»`, s.w.school].filter(Boolean).join('. '))}${s.w.teacher ? '<br>Педагог: ' + esc(s.w.teacher) : ''}</p><p class="n" style="margin-top:16px">${esc(s.n)}</p></div>`;
  const now = at, top = s.d === DIP[1]; if (top && !FX.calm.matches) { $('show').classList.add('seek'); FX.wait(2100).then(() => { if (my !== turn || !$('show').open) return; $('show').classList.remove('seek'); $$('.hid', b).forEach(e => { e.classList.remove('hid'); const c = e.cloneNode(true); e.replaceWith(c); }); gold = FX.field($('gold'), 'gold'); }); }
  STORE.photo(s.w.p[0]).then(u => { if (now === at) b.querySelector('.ph img').src = u; }).catch(() => { }); const nx = deck[at + 1]; if (nx?.w) STORE.photo(nx.w.p[0]).catch(() => { });
}
const step = d => { const n = at + d; if (n >= 0 && n < deck.length) { at = n; slide(); } }; $('sprev').onclick = () => step(-1); $('snext').onclick = () => step(1);
let sx = null; $('slide').addEventListener('pointerdown', e => sx = e.clientX); $('slide').addEventListener('pointerup', e => { if (sx != null && Math.abs(e.clientX - sx) > 60) step(e.clientX < sx ? 1 : -1); sx = null; });
$('show').addEventListener('close', () => { turn++; gold?.stop(); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); }); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && $('show').open && matchMedia('(hover:hover)').matches) $('show').close(); });

/* ---------- Word ---------- */
let lib; const load = () => lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/docx.js'; s.onload = () => ok(window.docx); s.onerror = () => { lib = null; no(Error()); }; document.head.append(s); });
async function word(name, make) {
  toast('Готую файл…');
  try {
    const X = await load(), b = await X.Packer.toBlob(make(X)), f = new File([b], name + '.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return toast('Готово.'); } catch (e) { if (e.name === 'AbortError') return toast('Скасовано.'); } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    toast('Файл завантажено. Якщо його немає, відкрийте сторінку в Chrome або Safari, а не всередині месенджера.');
  } catch { toast('Не вдалося зробити файл. Перевірте інтернет і спробуйте ще раз.'); }
}
const up = j => { const [a, b] = P(j).name.split(' '); return `${a} ${b.toUpperCase()}`; };
function kit(X) {
  const Pg = (t, o = {}) => new X.Paragraph({ alignment: o.c ? X.AlignmentType.CENTER : undefined, spacing: { before: o.b0 || 0, after: o.a ?? 80 }, keepNext: o.kn, pageBreakBefore: o.pb, indent: o.ind ? { firstLine: 709 } : undefined, children: [new X.TextRun({ text: t, bold: o.b, size: o.s || 24 })] });
  const Tb = (head, rows, wd) => new X.Table({ width: { size: wd.reduce((a, b) => a + b), type: X.WidthType.DXA }, columnWidths: wd, rows: [head, ...rows].map((r, i) => new X.TableRow({ tableHeader: !i, cantSplit: true, children: r.map((c, k) => new X.TableCell({ width: { size: wd[k], type: X.WidthType.DXA }, margins: { left: 70, right: 70, top: 30, bottom: 30 }, children: [new X.Paragraph({ children: [new X.TextRun({ text: String(c), bold: !i, size: 20 })] })] })) })) });
  const doc = ch => new X.Document({ styles: { default: { document: { run: { font: 'Times New Roman', size: 24, language: { value: 'uk-UA' } } } } }, sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1701, right: 850 } } }, children: ch }] });
  return { G: Pg, T: Tb, doc };
}
function sheets(X, js) {
  const { G: Q, T, doc } = kit(X), ch = [];
  for (const j of js) for (const n in N) for (const c of [...Object.keys(A), null]) {
    const L = live().filter(w => nomOf(w) === n && (catOf(w) || null) === c); if (!L.length) continue; const pb = ch.length > 0;
    ch.push(Q('ОЦІНЮВАЛЬНИЙ ЛИСТ', { c: 1, b: 1, a: 0, pb }), Q('члена журі територіального онлайн-конкурсу образотворчого та декоративно-ужиткового мистецтва', { c: 1, a: 0 }), Q('«Різдвяне сяйво України — 2026»', { c: 1, a: 200 }), Q(`Номінація: «${N[n]}»`), Q('Вікова категорія: ' + (c ? A[c] : 'не вказана в поданих матеріалах')), Q(`Член журі: ${up(j)}, ${P(j).post}`, { a: 160 }),
      T(['№', 'Прізвище, ім’я учасника', 'Заклад освіти', 'К1', 'К2', 'К3', 'К4', 'Разом', 'Примітка'], L.map((w, i) => { const e = E(j, w), v = full(e) && !e.x; return [i + 1, w.name + (w.title ? ` («${w.title}»)` : ''), w.school, ...CR.map((_, k) => v ? e.k[k] : ''), v ? sum(e) : '', e?.x ? 'Не оцінюю' : e?.n || '']; }), [450, 2300, 1900, 520, 520, 520, 520, 800, 1825]),
      Q('К1–К4 — критерії згідно з підпунктами 5.4.1–5.4.4 Положення (від 1 до 10 балів кожен).', { b0: 120, s: 20 }), Q('Оцінювання здійснено мною особисто, незалежно та неупереджено.', { b0: 120, a: 240 }), Q(`____________________   ${up(j)}`), Q('«____» ____________ 2026 року'));
  }
  return doc(ch);
}
function protocol(X) {
  const { G: Q, T, doc } = kit(X), G = groups(), id = J.map(j => j.id);
  const ch = [Q('ПРОТОКОЛ', { c: 1, b: 1, a: 0 }), Q('засідання журі територіального онлайн-конкурсу образотворчого та декоративно-ужиткового мистецтва «Різдвяне сяйво України — 2026»', { c: 1, b: 1, a: 200 }), Q('«____» грудня 2026 року          сел. Степанівка          № ____', { a: 200 }), Q(`Голова журі: ${up(id[0])}.`), Q(`Секретар журі: ${up(id[1])}.`), Q(`Члени журі: ${id.slice(2).map(up).join(', ')}.`, { a: 160 }),
  Q(`Журі розглянуло ${W.length} робіт, до оцінювання допущено ${live().length}. Роботи оцінено за критеріями пункту 5.4 Положення. Місця визначено за середнім арифметичним оцінок членів журі (пункт 5.6).`, { ind: 1, a: 160 }), Q('ВИРІШИЛИ:', { b: 1 }), Q('1. Визнати переможцями та дипломантами конкурсу:', { ind: 1 })];
  for (const n in N) { const g = G.filter(a => a[0] === n); if (!g.length) continue; ch.push(Q(`Номінація «${N[n]}»`, { b: 1, b0: 200, kn: 1 })); for (const [, c, L] of g) { const R = L.filter(r => r.dip > 0).sort((a, b) => a.dip - b.dip || b.v - a.v); ch.push(Q(A[c], { b0: 100, kn: 1 }), R.length ? T(['Диплом', 'Прізвище, ім’я', 'Назва роботи', 'Заклад освіти', 'Педагог', 'Бал'], R.map(r => [ROM[r.dip] + ' ступеня', r.w.name, r.w.title || '—', r.w.school, r.w.teacher || '—', f2(r.v)]), [1150, 1800, 1900, 1900, 1800, 805]) : Q('Оцінок ще немає.')); } }
  let k = 2; const aw = Object.entries(S.a).filter(([, v]) => v.w && by[v.w] && !out(by[v.w]));
  if (aw.length) { ch.push(Q(`${k++}. Присудити заохочувальні відзнаки:`, { ind: 1, b0: 200 })); for (const [q, v] of aw) { const n = Object.keys(N).find(a => q.startsWith(a)), w = by[v.w]; ch.push(Q(`— «${[...AW, AWL][+q.slice(n.length)]}» («${N[n]}»): ${w.name}${w.title ? `, «${w.title}»` : ''};`, { ind: 1 })); } }
  ch.push(Q(`${k++}. Взяти до відома результати глядацького голосування, проведеного з 18:00 23 грудня до 18:00 24 грудня 2026 року:`, { ind: 1, b0: 200 }));
  for (const n in N) { const v = W.filter(w => w.nom === n && !out(w)).sort((a, b) => b.votes - a.votes)[0]; if (v) ch.push(Q(`— «${N[n]}»: ${v.name}, голосів: ${v.votes};`, { ind: 1 })); }
  const no = W.filter(out); if (no.length) { ch.push(Q(`${k++}. Не допустити до оцінювання (пункти 4.6, 4.9 Положення):`, { ind: 1, b0: 200 })); for (const w of no) ch.push(Q(`— ${w.name}${w.title ? `, «${w.title}»` : ''} («${N[w.nom]}»);`, { ind: 1 })); }
  const pr = live().filter(w => D(w.id).pr); if (pr.length) ch.push(Q(`${k++}. За однакової кількості балів місце визначено вирішальним голосом голови журі (пункт 5.8): ${pr.map(w => w.name).join(', ')}.`, { ind: 1, b0: 200 }));
  const un = live().filter(unsolved), miss = J.filter(j => doneBy(j.id) < need()); if (un.length || miss.length) ch.push(Q(`Чернетка.${un.length ? ` Не вирішено питання щодо робіт: ${un.map(w => w.name).join(', ')}.` : ''}${miss.length ? ` Не завершили оцінювання: ${miss.map(j => j.name).join(', ')}.` : ''} Видаліть цей абзац перед підписанням.`, { b: 1, b0: 200 }));
  id.forEach((j, i) => ch.push(Q(`${['Голова журі', 'Секретар журі', 'Член журі'][Math.min(i, 2)]}     ____________________     ${up(j)}`, { b0: i ? 120 : 360 }))); return doc(ch);
}


boot();
}
