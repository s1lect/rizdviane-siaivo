{
const $ = i => document.getElementById(i), $$ = (q, r = document) => [...r.querySelectorAll(q)], esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const { S } = STORE;
const N = { lystivka: 'Листівка захисникові', palitra: 'Різдвяна палітра', dekor: 'Різдвяний декор', symvoly: 'Символи Різдва' };
const NC = { lystivka: '#ffd43b', palitra: '#6cc4ff', dekor: '#ff7a83', symvoly: '#4fd6a0' }, NB = { lystivka: 'blueb', palitra: 'skyb', dekor: 'redb', symvoly: 'ultrab' };
const A = { d: 'Дошкільнята', m: 'Молодша, 6–9 років', s: 'Середня, 10–13 років', t: 'Старша, 14–17 років', y: 'Молодь, 18–35 років', o: 'Особливе сяйво' };
const K = [['Відповідність темі та номінації', 'для листівки також зміст побажання'], ['Оригінальність задуму', 'українські різдвяні традиції та символи'], ['Художня виразність', 'композиція, колір'], ['Якість і акуратність', 'володіння технікою з урахуванням віку']];
const DIP = { 1: 'Диплом I ступеня', 2: 'Диплом II ступеня', 3: 'Диплом III ступеня', 0: 'Сертифікат учасника' }, ROM = ['', 'I', 'II', 'III'];
const AW = ['Надія конкурсу', 'Наймолодший учасник конкурсу', 'Вірність традиції', 'Приз молодіжного простору «Повір у себе»'], AWL = 'Найкраще побажання захисникам';
let O, W = [], by = {}, J = [], T = {}, cur = '', nom = 'all', view = '', opened = false;

/* ---------- Логіка підрахунку ---------- */
const D = i => S.d[i] || {}, nomOf = w => D(w.id).nom || w.nom, catOf = w => D(w.id).cat || w.cat;
const own = (j, w) => { const e = S.s[j]?.[w.id]; return e && !e.nil ? e : null; }, E = (j, w) => own(j, w) || (O.own[j]?.includes(w.name) ? { x: true, pre: true } : null);
const full = e => !!e && (e.x || (e.k?.length === 4 && e.k.every(v => v > 0))), sum = e => (e?.k || []).reduce((a, b) => a + (b || 0), 0);
const out = w => D(w.id).adm === 'no', unsolved = w => w.flags.some(f => f[0] === 'S') && !D(w.id).adm || !catOf(w);
const live = () => W.filter(w => !out(w)), doneBy = j => live().filter(w => full(E(j, w))).length;
const first = j => J.find(a => a[0] === j)?.[1] || '';
function avg(w) { const a = J.map(j => E(j[0], w)).filter(e => e && !e.x && full(e)); return { n: a.length, x: J.filter(j => E(j[0], w)?.x).length, v: a.length ? a.reduce((s, e) => s + sum(e), 0) / a.length : null, k: a.length ? K.map((_, i) => a.reduce((s, e) => s + e.k[i], 0) / a.length) : null }; }
const f2 = v => v == null ? '—' : v.toFixed(2).replace('.', ','), autoDip = (p, c) => p == null ? null : p < 4 ? p : c === 'o' ? 3 : 0;
function rank(n, c) {
  const L = live().filter(w => nomOf(w) === n && catOf(w) === c).map(w => ({ w, ...avg(w), pr: D(w.id).pr || 0 }));
  L.sort((a, b) => (b.v ?? -1) - (a.v ?? -1) || b.pr - a.pr || a.w.name.localeCompare(b.w.name, 'uk'));
  const same = (a, b) => a.v != null && b.v != null && Math.abs(a.v - b.v) < 1e-9;
  L.forEach((r, i) => { const p = L[i - 1]; r.p = r.v == null ? null : p && same(p, r) && p.pr === r.pr ? p.p : i + 1; r.tie = L.some(o => o !== r && same(o, r) && o.pr === r.pr); });
  L.forEach(r => { const o = D(r.w.id).dip; r.dip = o != null && o !== '' ? +o : autoDip(r.p, c); });
  return L;
}
const groups = () => Object.keys(N).flatMap(n => Object.keys(A).map(c => [n, c, rank(n, c)]).filter(g => g[2].length));
const list = () => W.filter(w => nom === 'all' || nomOf(w) === nom), th = w => `data:image/webp;base64,${T[w.id]}`;
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;

/* ---------- Повідомлення ---------- */
let tt; function toast(text, undo) {
  const t = $('toast'), host = $$('dialog[open]').pop() || document.body; if (t.parentNode !== host) host.append(t);
  t.innerHTML = `<span>${esc(text)}</span>`; if (undo) { const b = document.createElement('button'); b.textContent = 'Повернути'; b.onclick = () => { undo(); t.classList.remove('on'); }; t.append(b); }
  t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), undo ? 9000 : 4500);
}
// Повертає попередній запис з новим часом, щоб він переміг і на інших пристроях
function back(box, ids, was) { const t = Date.now(); for (const i of ids) box[i] = was[i] ? { ...was[i], t } : { nil: true, t }; STORE.save(); refresh(); draw(); }

// Село в шапці: на широких екранах кілька дзеркальних частин, щоб дахи не закривали напис
function village() {
  const b = document.querySelector('header .scene'), n = Math.ceil(innerWidth / 760); if (b.children.length === n) return; b.innerHTML = '';
  for (let i = 0; i < n; i++) { const d = document.createElement('div'); b.append(d); ART.scene(d); if (i) d.querySelector('g[transform^="translate(742"]')?.remove(); }
}

/* ---------- Вхід ---------- */
async function boot() {
  ART.scene(document.querySelector('#gate .scene')); village(); addEventListener('resize', village); ART.star($('star'), ['a6a507ff', '2d80e1cb', 'aaef849f', '4dec54e7', '8950dcd1', '547714dd', 'e3cf416f', '9aed5e1f'], (i, n, s) => `../img/${i}-${n}${s ? 's' : ''}.webp`);
  $$('#gate .snow').forEach(ART.snow);
  navigator.serviceWorker?.register('sw.js').catch(() => { });
  const h = location.hash, link = h.match(/k=([\w-]+)/)?.[1], who = h.match(/[&#]j=([a-z]{3})/)?.[1], old = STORE.read();
  if (link) history.replaceState(null, '', location.pathname); // ключ не лишається в адресі
  await STORE.version();
  const code = link || old.code; if (!code) return ask('Це закрита сторінка. Відкрийте посилання, яке надіслав організатор, або введіть код доступу.');
  enter(code, who);
}
function ask(m) { $('gmsg').textContent = m; $('gform').hidden = false; }
async function enter(code, who) {
  $('gmsg').textContent = 'Відкриваємо роботи…'; $('gform').hidden = true;
  try {
    const d = await STORE.unlock(code); O = d.org; W = d.works; J = O.jury; by = Object.fromEntries(W.map(w => [w.id, w])); cur = W[0].id;
    T = JSON.parse(new TextDecoder().decode(await STORE.file('thumbs')));
    STORE.start(J.map(j => j[0]), event);
    if (J.some(j => j[0] === who)) S.me = who;
    STORE.offline(d.photos, () => { offline = true; status(); });
    if (S.me) into(); else names();
  } catch (e) { ask({ code: 'Код не підійшов. Перевірте, чи посилання скопійовано повністю.', net: 'Не вдалося завантажити роботи. Перевірте інтернет і натисніть «Відкрити» ще раз.', old: 'Цей браузер застарий для захищеної сторінки. Відкрийте її в новому Chrome або Safari.' }[e.message] || 'Сталася помилка. Оновіть сторінку.'); if (e.message === 'net') $('gcode').value = code; }
}
$('gform').onsubmit = e => { e.preventDefault(); enter($('gcode').value); };
function names() {
  $('gate').hidden = false; $('app').hidden = true; $('gmsg').textContent = `${W.length} ${plural(W.length, 'робота', 'роботи', 'робіт')} чекають на ваші бали. Оберіть себе, і почнемо.`; $('names').hidden = false;
  $('names').innerHTML = J.map((j, i) => { const n = doneBy(j[0]); return `<button data-j="${j[0]}" style="--c:${['#ffd43b', '#ff7a83', '#6cc4ff', '#4fd6a0', '#c81f33'][i]}"><i></i><span><b>${esc(j[1])}</b><small>${esc(j[2])}</small></span><em>${n ? n + ' з ' + live().length : ''}</em></button>`; }).join('');
}
$('names').onclick = e => { const b = e.target.closest('[data-j]'); if (b) { S.me = b.dataset.j; STORE.keep(); into(); } };
let snowed = false; function into() {
  $('gate').hidden = true; $('app').hidden = false; if (!snowed) { snowed = true; ART.snow(document.querySelector('header .snow')); }
  cur = (W.find(w => !out(w) && !full(E(S.me, w))) || W[0]).id; view = ''; route(); shots(); status();
}

/* ---------- Стан збереження ---------- */
let offline = false;
const ST = { wait: 'Перевіряю збереження…', busy: 'Зберігаю…', yes: 'Збережено для всього журі', no: 'Збережено на цьому пристрої', off: 'Немає зв’язку, збережено на пристрої', key: 'Збережено на цьому пристрої' };
function status() { $('status').textContent = ST[STORE.state]; $('me').textContent = first(S.me) || 'Оберіть себе'; }
function event(k) {
  if (k === 'nostore') return toast('Браузер не дозволяє зберігати дані. Вимкніть приватний режим, інакше оцінки зникнуть.');
  status(); if (k === 'data') { if ($('app').hidden) { if (O && !$('names').hidden) names(); } else { soft(); } }
  if ($('prof').open && k === 'state') { const p = $('pst'); if (p) p.textContent = tell(); }
}
function soft() { const a = document.activeElement; if (view === 'roboty') { if (a?.id === 'note') { strip(); prog(); } else refresh(); } else if (a?.tagName !== 'SELECT') draw(); count(); }

/* ---------- Роботи ---------- */
function chips() { const c = k => W.filter(w => !out(w) && (k === 'all' || nomOf(w) === k)).length; $('chips').innerHTML = [['all', 'Усі'], ...Object.entries(N)].map(([k, v]) => `<button data-n="${k}" aria-pressed="${nom === k}">${v} (${c(k)})</button>`).join(''); }
function strip(go) {
  const box = $('strip'), L = list();
  if (box.dataset.k !== L.map(w => w.id).join()) { box.dataset.k = L.map(w => w.id).join(); box.innerHTML = L.map(w => `<button data-w="${w.id}"><img src="${th(w)}" alt="${esc(w.name + (w.title ? ', ' + w.title : ''))}"></button>`).join(''); }
  L.forEach((w, i) => {
    const b = box.children[i], e = E(S.me, w), f = full(e); b.className = (f ? 'on ' : '') + (out(w) ? 'out' : ''); b.style.setProperty('--c', NC[nomOf(w)]); w.id === cur ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current');
    let m = b.querySelector('em'); const t = out(w) ? 'знято' : f ? e.x ? '—' : sum(e) : ''; if (t === '') m?.remove(); else { if (!m) b.append(m = document.createElement('em')); m.textContent = t; }
  });
  if (go) { const a = box.querySelector('[aria-current]'); if (a) box.scrollTo({ left: a.offsetLeft - box.clientWidth / 2 + a.offsetWidth / 2, behavior: go === 2 ? 'smooth' : 'auto' }); }
}
function prog() { const t = live().length, n = doneBy(S.me); $('prog').textContent = n === t ? 'Уся гірлянда світиться: ви оцінили всі роботи' : `Світиться ${n} з ${t}. Кожна оцінена робота запалює лампочку`; $('next').textContent = n === t ? 'Готово' : 'Далі'; }
function shots() {
  const w = by[cur], id = cur; $('desk').dataset.n = nomOf(w);
  $('shots').innerHTML = w.p.map((n, i) => `<button data-i="${i}" style="--a:${w.ph[i][0]}/${w.ph[i][1]}" aria-label="Збільшити фото ${i + 1}"><img alt="${esc(`${w.name}${w.title ? ', ' + w.title : ''}, фото ${i + 1}`)}" width="${w.ph[i][0]}" height="${w.ph[i][1]}"></button>`).join(''); $('shots').scrollLeft = 0;
  $('dots').innerHTML = w.p.length > 1 ? w.p.map((_, i) => `<button data-i="${i}" ${i ? '' : 'aria-current="true"'} aria-label="Фото ${i + 1}"></button>`).join('') : '';
  w.p.forEach((n, i) => STORE.photo(n).then(u => { if (id === cur) $('shots').children[i].firstElementChild.src = u; }).catch(() => { if (id === cur) $('shots').children[i].innerHTML = '<span class="err">Фото не завантажилося. Натисніть, щоб спробувати ще раз.</span>'; }));
  const L = list(), nx = L[L.indexOf(w) + 1]; if (nx) STORE.photo(nx.p[0]).catch(() => { });
}
const pol = (r, a) => [r * Math.sin(a * Math.PI / 180), -r * Math.cos(a * Math.PI / 180)].map(v => v.toFixed(1)).join();
function starSum(k, x) { let g = ''; for (let i = 0; i < 8; i++) { const c = i % 4, v = k[c] || 0, a = i * 45, ray = (R, f) => `<polygon points="0,0 ${pol(29, a - 22.5)} ${pol(R, a)} ${pol(29, a + 22.5)}" fill="${f}" stroke="#152457" stroke-width="2" stroke-linejoin="round"/>`; g += ray(66, '#e9f0fd') + (v ? ray(32 + v * 3.4, `var(--c${c})`) : ''); } return `<svg viewBox="-70 -70 140 140" role="img" aria-label="Разом ${sum({ k })} із 40">${g}<circle r="25" fill="#152457"/><text y="8" text-anchor="middle" fill="#fff" font-family="Dela Gothic One,Arial Black,sans-serif" font-size="22">${x ? '—' : sum({ k })}</text></svg>`; }
function panel() {
  const w = by[cur], e = E(S.me, w), x = e?.x, ks = e?.k || [], c = catOf(w), L = list(), i = L.indexOf(w), dis = x || out(w), any = ks.some(Boolean);
  const facts = [`${N[nomOf(w)]}, ${c ? A[c].toLowerCase() : 'вікову категорію не вказано'}`, w.school, w.teacher && 'Педагог: ' + w.teacher, w.tech].filter(Boolean).map(t => esc(t).replace(/\.$/, '')).join('. ');
  $('panel').innerHTML = `<h2>${esc(w.title || 'Без назви')}</h2><p class="who">${esc(w.name)}${w.age ? `, ${w.age} ${plural(w.age, 'рік', 'роки', 'років')}` : ''}</p><p class="facts">${facts}.</p><p class="see">${esc(w.see)}</p>
${out(w) ? '<p class="fl no"><b>Роботу знято з оцінювання.</b> Змінити можна в розділі «Питання».</p>' : ''}${w.flags.map(f => `<p class="fl ${f[0]}">${esc(f[2])}</p>`).join('')}
${x ? `<p class="fl"><b>Ви не оцінюєте цю роботу</b>${e.pre ? `: ${esc(O.ownWhy)} (п. 5.5).` : ' (п. 5.5: свої учні та родичі).'}</p>` : O.local.includes(S.me) && w.school.startsWith('Степанівськ') ? '<p class="fl">Якщо це ваш учень, учениця чи родич, натисніть «Не оцінюю» (п. 5.5).</p>' : ''}
<div class="${dis ? 'off' : ''}" ${dis ? 'inert' : ''}>${K.map((k, a) => `<fieldset class="g" style="--c:var(--c${a})"><legend>${k[0]}<span>${k[1]}</span></legend><div class="lamps">${Array.from({ length: 10 }, (_, b) => `<button data-k="${a}" data-v="${b + 1}" class="${b < (ks[a] || 0) ? 'on' : ''}" aria-pressed="${ks[a] === b + 1}" aria-label="${b + 1}"><span>${b + 1}</span></button>`).join('')}</div></fieldset>`).join('')}</div>
<div class="sum">${starSum(x ? [] : ks, x)}<div><p>${x ? 'Без оцінки' : full(e) ? 'Оцінено' : any ? `Ще ${ks.filter(v => !v).length} ${plural(ks.filter(v => !v).length, 'критерій', 'критерії', 'критеріїв')}` : 'Запаліть лампочки в кожному критерії'}</p><div class="bts"><button class="bt" id="abst" ${out(w) ? 'disabled' : ''}>${x ? 'Усе ж оцінити' : 'Не оцінюю'}</button>${any && !x ? '<button class="bt" id="clr">Стерти</button>' : ''}</div></div></div>
<label class="lab" for="note">Примітка<input type="text" id="note" maxlength="300" value="${esc(e?.n || '')}" placeholder="Наприклад: висунути на відзнаку"></label>
<div class="pn"><button class="bt" data-go="${i - 1}" ${i < 1 ? 'disabled' : ''}>Попередня</button><button class="bt" data-go="${i + 1}" ${i >= L.length - 1 ? 'disabled' : ''}>Наступна</button></div>`;
}
function put(p) { const o = E(S.me, by[cur]) || {}; S.s[S.me][cur] = { k: o.k || [0, 0, 0, 0], x: !!o.x, n: o.n || '', ...p, t: Date.now() }; STORE.save(); }
function refresh() { if (view !== 'roboty' || !S.me) return; const a = document.activeElement?.dataset, k = a?.k, v = a?.v; panel(); strip(); prog(); if (k) $('panel').querySelector(`[data-k="${k}"][data-v="${v}"]`)?.focus({ preventScroll: true }); }
function show(id, scroll) { cur = id; shots(); panel(); strip(2); if (scroll) { const y = $('strip').getBoundingClientRect(); if (y.top < 0 || y.bottom > innerHeight * .6) scrollTo({ top: scrollY + y.top - 8, behavior: 'smooth' }); } }
$('chips').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; nom = b.dataset.n; chips(); const L = list(); if (L.length && !L.includes(by[cur])) show(L[0].id); else { strip(1); panel(); } };
$('strip').onclick = e => { const b = e.target.closest('[data-w]'); if (b) show(b.dataset.w); };
$('dots').onclick = e => { const b = e.target.closest('[data-i]'); if (b) $('shots').scrollTo({ left: $('shots').clientWidth * b.dataset.i, behavior: 'smooth' }); };
$('shots').addEventListener('scroll', () => { const i = Math.round($('shots').scrollLeft / $('shots').clientWidth);[...$('dots').children].forEach((d, k) => k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')); }, { passive: true });
$('shots').onclick = e => { const b = e.target.closest('[data-i]'), im = b?.querySelector('img'); if (!b) return; if (!im) return shots(); if (im.src) { const z = $('zoom'); z.querySelector('div').className = ''; z.querySelector('img').src = im.src; z.showModal(); } };
$('zoom').querySelector('img').onclick = e => { const b = e.target.parentNode, r = e.target.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height; b.classList.toggle('z'); if (b.className) { b.scrollLeft = b.scrollWidth * fx - b.clientWidth / 2; b.scrollTop = b.scrollHeight * fy - b.clientHeight / 2; } };
$('panel').onclick = e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, w = by[cur], me = S.me, id = cur, was = { [id]: S.s[me][id] && structuredClone(S.s[me][id]) };
  if (d.k) { const k = [...(E(me, w)?.k || [0, 0, 0, 0])], had = full(E(me, w)); k[d.k] = k[d.k] == d.v ? 0 : +d.v; put({ k, x: false }); refresh(); if (!had && full(E(me, w))) { ART.burst($('panel').querySelector('.sum svg')); if (doneBy(me) === live().length) toast('Ви оцінили всі роботи. Дякуємо!'); } }
  else if (b.id === 'abst') { put({ x: !E(me, w)?.x }); refresh(); }
  else if (b.id === 'clr') { put({ k: [0, 0, 0, 0], x: false }); refresh(); toast('Бали стерто.', () => back(S.s[me], [id], was)); }
  else if (d.go) { const n = list()[+d.go]; n && show(n.id, true); }
};
$('panel').oninput = e => { if (e.target.id === 'note') put({ n: e.target.value }); };
$('next').onclick = () => {
  const go = () => { const L = list(), i = L.indexOf(by[cur]), f = w => !out(w) && !full(E(S.me, w)); let n = [...L.slice(i + 1), ...L.slice(0, i + 1)].find(f); if (!n && (n = W.find(f))) { nom = 'all'; chips(); } if (n) show(n.id, true); else { location.hash = 'pidsumky'; toast('Усі роботи оцінено.'); } };
  go();
};
addEventListener('keydown', e => {
  if ($('show').open) { if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft') step(-1); return; }
  if (view !== 'roboty' || $$('dialog[open]').length || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.target.id === 'shots' || e.ctrlKey || e.metaKey || e.altKey) return;
  const L = list(), n = L[L.indexOf(by[cur]) + ({ ArrowRight: 1, ArrowLeft: -1 }[e.key] || NaN)]; if (n) show(n.id);
});

/* ---------- Питання ---------- */
const GT = { form: 'Без анкети та вікової категорії', dup: 'Кілька робіт від однієї учасниці', nom: 'Номінація під питанням', card: 'Вимоги до листівки', size: 'Формат роботи', copy: 'Можливе копіювання' };
function count() { const n = W.filter(w => !out(w) && unsolved(w)).length; $('nq').textContent = n || ''; }
function dec(i, p) { S.d[i] = { ...D(i), ...p, t: Date.now() }; STORE.save(); count(); }
function pytannia() {
  const seen = new Set, n = W.filter(w => !out(w) && unsolved(w)).length;
  $('v-pytannia').innerHTML = `<div class="rise"></div><section class="band white"><h2>${n ? `${plural(n, 'Залишилася', 'Залишилося', 'Залишилося')} ${n} ${plural(n, 'робота', 'роботи', 'робіт')} з питаннями` : 'Усі питання вирішено'}</h2><p class="lead">${esc(O.lead)}</p><div class="gen">${O.general.map(g => `<div><h3>${esc(g[0])}</h3><p>${esc(g[1])}</p></div>`).join('')}</div></section>
<section class="band skyb" id="qs">${Object.entries(GT).map(([t, h]) => {
    const L = W.filter(w => !seen.has(w.id) && w.flags.some(f => f[0] === 'S' && f[1] === t)).sort((a, b) => a.name.localeCompare(b.name, 'uk')); L.forEach(w => seen.add(w.id)); if (!L.length) return '';
    return `<h3 class="qh">${h}</h3>${L.map(w => { const d = D(w.id), ex = w.flags.filter(f => f[0] === 'S' && f[1] !== 'form').map(f => f[2]); return `<div class="q"><button data-see="${w.id}" aria-label="Відкрити роботу: ${esc(w.name)}"><img src="${th(w)}" alt=""></button><div><b>${esc(w.name)}</b><p>${esc([w.title && `«${w.title}»`, N[nomOf(w)], catOf(w) && A[catOf(w)].toLowerCase()].filter(Boolean).join(', '))}</p>${ex.map(x => `<p>${esc(x)}</p>`).join('')}${w.id === 'afee2d08' ? '<p>У назві файлу вказано 9-Б клас.</p>' : ''}</div><div class="c"><div class="seg"><button data-adm="yes" data-id="${w.id}" aria-pressed="${d.adm === 'yes'}">Допустити</button><button class="n" data-adm="no" data-id="${w.id}" aria-pressed="${d.adm === 'no'}">Зняти</button></div>${w.cat ? '' : `<select data-f="cat" data-id="${w.id}" aria-label="Вікова категорія"><option value="">Вкажіть вікову категорію</option>${Object.entries(A).map(([k, v]) => `<option value="${k}" ${d.cat === k ? 'selected' : ''}>${v}</option>`).join('')}</select>`}${t === 'nom' ? `<select data-f="nom" data-id="${w.id}" aria-label="Номінація">${Object.entries(N).map(([k, v]) => `<option value="${k}" ${nomOf(w) === k ? 'selected' : ''}>${v}</option>`).join('')}</select>` : ''}</div></div>`; }).join('')}`;
  }).join('')}</section>`;
}
$('v-pytannia').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.see) { nom = 'all'; cur = d.see; location.hash = 'roboty'; shots(); }
  else if (d.adm) { const o = D(d.id).adm, was = { [d.id]: { ...D(d.id) } }; dec(d.id, { adm: o === d.adm ? '' : d.adm }); keepY(pytannia); $$(`[data-adm="${d.adm}"][data-id="${d.id}"]`)[0]?.focus({ preventScroll: true }); if (D(d.id).adm === 'no') toast(`${by[d.id].name}: роботу знято.`, () => back(S.d, [d.id], was)); }
};
$('v-pytannia').onchange = e => { const d = e.target.dataset; if (d.f) { dec(d.id, { [d.f]: e.target.value }); keepY(pytannia); $$(`[data-f="${d.f}"][data-id="${d.id}"]`)[0]?.focus({ preventScroll: true }); } };
const keepY = f => { const y = scrollY; f(); scrollTo(0, y); };

/* ---------- Підсумки ---------- */
const medal = p => `<span class="medal m${p}"><b>${p > 0 && p < 4 ? ROM[p] : p ?? '—'}</b></span>`;
function pidsumky() {
  const t = live().length, all = J.every(j => doneBy(j[0]) === t), G = groups(), un = live().filter(unsolved).length;
  let h = `<div class="rise"></div><section class="band white"><h2>${all ? 'Журі визначилося' : 'Збираємо оцінки'}</h2><div class="team">${J.map((j, i) => `<div style="--c:${['#ffd43b', '#ff7a83', '#6cc4ff', '#4fd6a0', '#c81f33'][i]}"><span>${esc(j[1])}</span><span class="wire"><i style="width:${doneBy(j[0]) / t * 100}%"></i></span><span>${doneBy(j[0])} з ${t}</span></div>`).join('')}</div>`;
  if (!all && !opened) h += `<div class="hold"><p class="lead">Щоб думки членів журі не впливали одна на одну, підсумки краще відкрити, коли всі закінчать.</p><button class="go" id="openr">Показати проміжні підсумки</button></div></section>`;
  else {
    h += `<div class="bts" style="margin-top:26px"><button class="go" id="cer">Оголосити переможців</button><button class="bt b" id="prot">Протокол журі</button><button class="bt" id="allsh">Оцінювальні листи всіх</button><button class="bt" id="cptxt">Копіювати підсумки</button></div>${un ? `<p class="note">Є ${un} ${plural(un, 'робота', 'роботи', 'робіт')} з невирішеними питаннями. Спершу закрийте їх у розділі «Питання».</p>` : ''}</section>`;
    for (const n in N) {
      h += `<section class="band ${NB[n]}"><h2>${N[n]}</h2>`;
      for (const [, c, L] of G.filter(g => g[0] === n)) {
        const tie = L.filter(r => r.tie && r.p <= 3), W1 = L.filter(r => r.dip === 1);
        h += `<div class="grp"><h3>${A[c]}</h3>${[...new Set(tie.map(r => f2(r.v)))].map(v => { const Z = tie.filter(r => f2(r.v) === v); return `<div class="tie">Однаковий бал ${v}. Вирішальний голос має голова журі (п. 5.8). Кого поставити вище?<div class="bts">${Z.map(r => `<button class="bt" data-pr="${r.w.id}">${esc(r.w.name)}${Z.some(o => o !== r && o.w.name === r.w.name) ? ', ' + esc(r.w.title) : ''}</button>`).join('')}</div></div>`; }).join('')}<div class="gg">${W1[0] ? `<div class="win">${medal(1)}<img data-ph="${W1[0].w.p[0]}" alt=""><b>${esc(W1[0].w.name)}</b><p>${esc([W1[0].w.title && `«${W1[0].w.title}»`, W1[0].w.school].filter(Boolean).join(', '))}</p></div>` : '<div class="win"><p style="margin:0">Оцінок ще немає. Переможець з’явиться тут.</p></div>'}
<ol class="rows">${L.map(r => `<li>${medal(r.p)}<img src="${th(r.w)}" alt=""><span class="t"><b>${esc(r.w.name)}</b><small>${esc([r.w.title && `«${r.w.title}»`, r.k && 'критерії ' + r.k.map(v => v.toFixed(1).replace('.', ',')).join(' / '), `оцінили ${r.n}`, D(r.w.id).pr && 'місце за голосом голови', unsolved(r.w) && 'є питання'].filter(Boolean).join(', '))}</small></span><span class="v">${f2(r.v)}</span><select data-dip="${r.w.id}" aria-label="Відзнака: ${esc(r.w.name)}"><option value="">${r.p == null ? 'Ще без оцінок' : DIP[autoDip(r.p, c)]}</option>${[1, 2, 3, 0].map(k => `<option value="${k}" ${String(D(r.w.id).dip ?? '') === String(k) ? 'selected' : ''}>${DIP[k]} (вручну)</option>`).join('')}</select></li>`).join('')}</ol></div></div>`;
      }
      const nc = live().filter(w => nomOf(w) === n && !catOf(w)); if (nc.length) h += `<p class="note">Поза рейтингом, бо не вказано вікову категорію: ${nc.map(w => esc(w.name)).join(', ')}. Її можна вибрати в розділі «Питання».</p>`;
      const V = W.filter(w => w.nom === n).sort((a, b) => b.votes - a.votes).slice(0, 3);
      h += `<div class="grp"><h3>Глядацькі симпатії</h3><div class="vt">${V.map(w => `<div><span>${esc(w.name)}</span><span class="wire"><i style="width:${w.votes / V[0].votes * 100}%"></i></span><span>${w.votes}</span></div>`).join('')}</div>${out(V[0]) ? '<p class="note">Лідера глядацького голосування знято з конкурсу. Вирішіть, чи переходить приз до наступної роботи.</p>' : ''}</div>
<div class="grp"><h3>Заохочувальні відзнаки</h3><div class="pr">${[...AW, ...(n === 'lystivka' ? [AWL] : [])].map((a, i) => `<label>${a}<select data-aw="${n + i}"><option value="">Не присуджувати</option>${live().filter(w => nomOf(w) === n).map(w => `<option value="${w.id}" ${S.a[n + i]?.w === w.id ? 'selected' : ''}>${esc(w.name + (w.title ? ', ' + w.title : '') + (w.age ? `, ${w.age} р.` : ''))}</option>`).join('')}</select></label>`).join('')}</div></div></section>`;
    }
  }
  $('v-pidsumky').innerHTML = h; $$('[data-ph]', $('v-pidsumky')).forEach(i => STORE.photo(+i.dataset.ph).then(u => i.src = u).catch(() => { }));
}
$('v-pidsumky').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'openr') { opened = true; pidsumky(); } else if (b.dataset.pr) { const i = b.dataset.pr, was = { [i]: { ...D(i) } }; dec(i, { pr: (D(i).pr || 0) + 1 }); keepY(pidsumky); toast(`Вище місце: ${by[i].name}.`, () => back(S.d, [i], was)); }
  else if (b.id === 'cer') ceremony(); else if (b.id === 'prot') word('Протокол журі', protocol); else if (b.id === 'allsh') word('Оцінювальні листи журі', X => sheets(X, J.map(j => j[0]))); else if (b.id === 'cptxt') copy(text(), 'Підсумки скопійовано.');
};
$('v-pidsumky').onchange = e => { const d = e.target.dataset; if (d.dip) dec(d.dip, { dip: e.target.value }); if (d.aw) { S.a[d.aw] = { w: e.target.value, t: Date.now() }; STORE.save(); } keepY(pidsumky); };
function text() { let t = 'Підсумки журі «Різдвяне сяйво України — 2026»\n'; for (const [n, c, L] of groups()) t += `\n${N[n]}. ${A[c]}\n` + L.map(r => `${r.p ?? '—'}. ${r.w.name}${r.w.title ? ` («${r.w.title}»)` : ''}: ${f2(r.v)}${r.dip != null ? ', ' + DIP[r.dip].toLowerCase() : ''}`).join('\n') + '\n'; return t; }

/* ---------- Оголошення переможців ---------- */
let deck = [], at = 0, dressed = false;
function ceremony() {
  deck = [{ h: 'Різдвяне сяйво України', p: 'Оголошуємо переможців конкурсу 2026 року' }];
  for (const n in N) {
    const G = groups().filter(g => g[0] === n); if (!G.some(g => g[2].some(r => r.dip > 0))) continue; deck.push({ h: N[n] });
    for (const [, c, L] of G) for (const r of L.filter(r => r.dip > 0).sort((a, b) => b.dip - a.dip || a.v - b.v)) deck.push({ w: r.w, m: r.dip, n: `${N[n]}. ${A[c]}` });
    for (const [i, a] of [...AW, AWL].entries()) { const w = by[S.a[n + i]?.w]; if (w && !out(w)) deck.push({ w, n: `${N[n]}. ${a}`, m: 0 }); }
    const v = W.filter(w => w.nom === n && !out(w)).sort((a, b) => b.votes - a.votes)[0]; if (v) deck.push({ w: v, n: `${N[n]}. Приз глядацьких симпатій`, m: 0 });
  }
  if (deck.length < 3) return toast('Оголошувати ще нічого: немає жодної оцінки.');
  deck.push({ h: 'Дякуємо кожному учаснику!', p: 'Ваші листівки поїдуть до захисників і захисниць України. Щасливого Різдва!' });
  at = 0; $('show').showModal(); if (!dressed) { dressed = true; ART.scene($('show').querySelector('.scene')); ART.snow($('show').querySelector('.snow')); }
  $('show').requestFullscreen?.().catch(() => { }); slide();
}
function slide() {
  const s = deck[at], b = $('slide'); $('scount').textContent = `${at + 1} з ${deck.length}`; $('sprev').disabled = !at; $('snext').disabled = at === deck.length - 1; b.scrollTop = 0;
  if (s.h) { b.className = 't'; b.innerHTML = `<div><h2>${esc(s.h)}</h2>${s.p ? `<p>${esc(s.p)}</p>` : ''}</div>`; return; }
  b.className = s.m === 1 ? 'w1' : ''; b.innerHTML = `<figure><img alt=""></figure><div>${s.m ? medal(s.m) : ''}<p class="n">${esc(s.n)}</p><h2>${esc(s.w.name)}</h2><p>${esc([s.w.title && `«${s.w.title}»`, s.w.school].filter(Boolean).join('. '))}${s.w.teacher ? '<br>Педагог: ' + esc(s.w.teacher) : ''}</p></div>`;
  const now = at; STORE.photo(s.w.p[0]).then(u => { if (now === at && $('show').open) { const i = b.querySelector('img'); i.src = u; if (s.m === 1) setTimeout(() => now === at && $('show').open && ART.burst(i), 500); } }).catch(() => { });
  const nx = deck[at + 1]; if (nx?.w) STORE.photo(nx.w.p[0]).catch(() => { });
}
const step = d => { const n = at + d; if (n >= 0 && n < deck.length) { at = n; slide(); } };
$('sprev').onclick = () => step(-1); $('snext').onclick = () => step(1);
let sx = null; $('slide').addEventListener('pointerdown', e => sx = e.clientX); $('slide').addEventListener('pointerup', e => { if (sx != null && Math.abs(e.clientX - sx) > 60) step(e.clientX < sx ? 1 : -1); sx = null; });
$('show').addEventListener('close', () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && $('show').open && matchMedia('(hover:hover)').matches) $('show').close(); });

/* ---------- Профіль, передача оцінок, запрошення ---------- */
function tell() { return { yes: 'Усі пристрої журі бачать оцінки одразу. Код нижче — лише запасний шлях.', busy: 'Зберігаю…', wait: 'Перевіряю збереження…', no: 'Спільне збереження ще не ввімкнено, тому оцінки лежать лише на цьому пристрої. Коли закінчите, надішліть свій код секретарю журі.', off: 'Зараз немає зв’язку. Оцінки в безпеці на цьому пристрої й надішлються самі, коли зв’язок з’явиться.', key: 'Сервер налаштовано на інший ключ. Поки що передавайте оцінки кодом.' }[STORE.state] + (offline ? ' Усі роботи вже завантажено, тож оцінювати можна й без інтернету.' : ''); }
const link = j => `${location.origin}${location.pathname}#k=${S.code}${j ? '&j=' + j : ''}`;
function prof() {
  $('profb').innerHTML = `<h2 id="proft">${esc(first(S.me))}</h2><div class="bts" style="margin-top:14px"><button class="bt" id="chg">Змінити члена журі</button><button class="bt b" id="mysh">Мій оцінювальний лист</button></div>
<h3>Збереження оцінок</h3><p id="pst">${esc(tell())}</p><div class="bts"><button class="bt y" id="mk">Надіслати код оцінок</button><button class="bt" id="inc">Прийняти чужий код</button></div><textarea id="code" hidden aria-label="Код оцінок"></textarea><div class="bts"><button class="bt b" id="cgo" hidden style="margin-top:12px">Додати оцінки з коду</button></div>
<h3>Запросити журі</h3><p>Особисте посилання одразу відкриває сторінку під потрібним ім’ям. Надсилайте його лише самій людині: хто має посилання, той бачить роботи й дані дітей.</p>${J.map(j => `<div class="inv"><span>${esc(j[1])}</span><button class="bt" data-inv="${j[0]}">Надіслати</button></div>`).join('')}
<h3>Чужий пристрій</h3><p>Якщо ви оцінювали не зі свого телефона чи комп’ютера, після роботи вийдіть і зітріть дані.</p><div class="bts"><button class="bt" id="bye">Вийти та стерти дані</button></div>`; if (!$('prof').open) $('prof').showModal(); $('prof').scrollTop = 0;
}
$('me').onclick = prof;
const copy = async (t, m) => { try { await navigator.clipboard.writeText(t); toast(m); return true; } catch { return false; } };
async function share(title, body, m) { if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title, text: body }); return; } catch (e) { if (e.name === 'AbortError') return; } } if (!await copy(body, m)) { $('code').hidden = false; $('code').value = body; $('code').select(); toast('Скопіюйте текст із поля вручну.'); } }
$('profb').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return; const j = b.dataset.inv;
  if (j) return share('Журі різдвяного сяйва', `${first(j)}, це ваше посилання для оцінювання конкурсних робіт: ${link(j)}`, `Посилання для ${first(j)} скопійовано.`);
  if (b.id === 'chg') { $('prof').close(); names(); scrollTo(0, 0); }
  if (b.id === 'mysh') word('Оцінювальний лист ' + first(S.me).split(' ')[1], X => sheets(X, [S.me]));
  if (b.id === 'mk') { const n = doneBy(S.me); share('Код оцінок', enc(S.me), `Код скопійовано (оцінено ${n} з ${live().length}). Надішліть його секретарю.`); }
  if (b.id === 'inc') { $('code').hidden = $('cgo').hidden = false; $('code').value = ''; $('code').placeholder = 'Вставте код, що починається з RS26'; $('code').focus(); }
  if (b.id === 'cgo') { const r = decode($('code').value); if (!r) return toast('Код неповний або пошкоджений. Попросіть надіслати його ще раз одним повідомленням.'); $('code').value = ''; toast(`${first(r.j)}: додано ${r.ids.length} ${plural(r.ids.length, 'оцінку', 'оцінки', 'оцінок')}.`, () => back(S.s[r.j], r.ids, r.was)); refresh(); draw(); }
  if (b.id === 'bye') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = STORE.state === 'yes' ? 'Натисніть ще раз, щоб стерти' : 'Оцінки ще не передано! Усе одно стерти?'; return; } await STORE.wipe(); location.replace(location.pathname); }
};
$$('dialog>.x').forEach(x => x.onclick = () => x.parentNode.close()); $('prof').addEventListener('click', e => { if (e.target === $('prof')) $('prof').close(); });
const chk = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt()) % 9973, 7);
function enc(j) { const s = W.map(w => { const e = E(j, w); return !e ? '0000' : e.x ? 'XXXX' : (e.k || [0, 0, 0, 0]).map(v => v === 10 ? 'A' : v || 0).join(''); }).join(''); return `RS26-${j}-${s}-${chk(j + s)}`; }
function decode(t) {
  const m = t.replace(/\s+/g, '').match(/RS26-([a-z]{3})-([0-9AX]+)-(\d+)/i); if (!m) return null; const j = m[1].toLowerCase(), s = m[2].toUpperCase(); if (!S.s[j] || s.length !== W.length * 4 || chk(j + s) != m[3]) return null;
  const was = structuredClone(S.s[j]), ids = []; W.forEach((w, i) => { const c = s.slice(i * 4, i * 4 + 4); if (c === '0000') return; ids.push(w.id); S.s[j][w.id] = { k: c === 'XXXX' ? [0, 0, 0, 0] : [...c].map(v => v === 'A' ? 10 : +v || 0), x: c === 'XXXX', n: S.s[j][w.id]?.n || '', t: Date.now() }; }); STORE.save(); return { j, ids, was };
}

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
const up = j => { const [a, b] = first(j).split(' '); return `${a} ${b.toUpperCase()}`; };
function kit(X) {
  const P = (t, o = {}) => new X.Paragraph({ alignment: o.c ? X.AlignmentType.CENTER : undefined, spacing: { before: o.b0 || 0, after: o.a ?? 80 }, keepNext: o.kn, pageBreakBefore: o.pb, indent: o.ind ? { firstLine: 709 } : undefined, children: [new X.TextRun({ text: t, bold: o.b, size: o.s || 24 })] });
  const Tb = (head, rows, wd) => new X.Table({ width: { size: wd.reduce((a, b) => a + b), type: X.WidthType.DXA }, columnWidths: wd, rows: [head, ...rows].map((r, i) => new X.TableRow({ tableHeader: !i, cantSplit: true, children: r.map((c, k) => new X.TableCell({ width: { size: wd[k], type: X.WidthType.DXA }, margins: { left: 70, right: 70, top: 30, bottom: 30 }, children: [new X.Paragraph({ children: [new X.TextRun({ text: String(c), bold: !i, size: 20 })] })] })) })) });
  const doc = ch => new X.Document({ styles: { default: { document: { run: { font: 'Times New Roman', size: 24, language: { value: 'uk-UA' } } } } }, sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1701, right: 850 } } }, children: ch }] });
  return { P, T: Tb, doc };
}
function sheets(X, js) {
  const { P, T, doc } = kit(X), ch = [];
  for (const j of js) for (const n in N) for (const c of [...Object.keys(A), null]) {
    const L = live().filter(w => nomOf(w) === n && (catOf(w) || null) === c); if (!L.length) continue; const pb = ch.length > 0;
    ch.push(P('ОЦІНЮВАЛЬНИЙ ЛИСТ', { c: 1, b: 1, a: 0, pb }), P('члена журі територіального онлайн-конкурсу образотворчого та декоративно-ужиткового мистецтва', { c: 1, a: 0 }), P('«Різдвяне сяйво України — 2026»', { c: 1, a: 200 }), P(`Номінація: «${N[n]}»`), P('Вікова категорія: ' + (c ? A[c] : 'не вказана в поданих матеріалах')), P(`Член журі: ${up(j)}, ${J.find(a => a[0] === j)[2]}`, { a: 160 }),
      T(['№', 'Прізвище, ім’я учасника', 'Заклад освіти', 'К1', 'К2', 'К3', 'К4', 'Разом', 'Примітка'], L.map((w, i) => { const e = E(j, w), v = full(e) && !e.x; return [i + 1, w.name + (w.title ? ` («${w.title}»)` : ''), w.school, ...K.map((_, k) => v ? e.k[k] : ''), v ? sum(e) : '', e?.x ? 'Не оцінюю' : e?.n || '']; }), [450, 2300, 1900, 520, 520, 520, 520, 800, 1825]),
      P('К1–К4 — критерії згідно з підпунктами 5.4.1–5.4.4 Положення (від 1 до 10 балів кожен).', { b0: 120, s: 20 }), P('Оцінювання здійснено мною особисто, незалежно та неупереджено.', { b0: 120, a: 240 }), P(`____________________   ${up(j)}`), P('«____» ____________ 2026 року'));
  }
  return doc(ch);
}
function protocol(X) {
  const { P, T, doc } = kit(X), G = groups(), id = J.map(j => j[0]);
  const ch = [P('ПРОТОКОЛ', { c: 1, b: 1, a: 0 }), P('засідання журі територіального онлайн-конкурсу образотворчого та декоративно-ужиткового мистецтва «Різдвяне сяйво України — 2026»', { c: 1, b: 1, a: 200 }), P('«____» грудня 2026 року          сел. Степанівка          № ____', { a: 200 }), P(`Голова журі: ${up(id[0])}.`), P(`Секретар журі: ${up(id[1])}.`), P(`Члени журі: ${id.slice(2).map(up).join(', ')}.`, { a: 160 }),
  P(`Журі розглянуло ${W.length} робіт, до оцінювання допущено ${live().length}. Роботи оцінено за критеріями пункту 5.4 Положення. Місця визначено за середнім арифметичним оцінок членів журі (пункт 5.6).`, { ind: 1, a: 160 }), P('ВИРІШИЛИ:', { b: 1 }), P('1. Визнати переможцями та дипломантами конкурсу:', { ind: 1 })];
  for (const n in N) { const g = G.filter(a => a[0] === n); if (!g.length) continue; ch.push(P(`Номінація «${N[n]}»`, { b: 1, b0: 200, kn: 1 })); for (const [, c, L] of g) { const R = L.filter(r => r.dip > 0).sort((a, b) => a.dip - b.dip || b.v - a.v); ch.push(P(A[c], { b0: 100, kn: 1 }), R.length ? T(['Диплом', 'Прізвище, ім’я', 'Назва роботи', 'Заклад освіти', 'Педагог', 'Бал'], R.map(r => [ROM[r.dip] + ' ступеня', r.w.name, r.w.title || '—', r.w.school, r.w.teacher || '—', f2(r.v)]), [1150, 1800, 1900, 1900, 1800, 805]) : P('Оцінок ще немає.')); } }
  let k = 2; const aw = Object.entries(S.a).filter(([, v]) => v.w && by[v.w] && !out(by[v.w]));
  if (aw.length) { ch.push(P(`${k++}. Присудити заохочувальні відзнаки:`, { ind: 1, b0: 200 })); for (const [q, v] of aw) { const n = Object.keys(N).find(a => q.startsWith(a)), w = by[v.w]; ch.push(P(`— «${[...AW, AWL][+q.slice(n.length)]}» («${N[n]}»): ${w.name}${w.title ? `, «${w.title}»` : ''};`, { ind: 1 })); } }
  ch.push(P(`${k++}. Взяти до відома результати глядацького голосування, проведеного з 18:00 23 грудня до 18:00 24 грудня 2026 року:`, { ind: 1, b0: 200 }));
  for (const n in N) { const v = W.filter(w => w.nom === n && !out(w)).sort((a, b) => b.votes - a.votes)[0]; if (v) ch.push(P(`— «${N[n]}»: ${v.name}, голосів: ${v.votes};`, { ind: 1 })); }
  const no = W.filter(out); if (no.length) { ch.push(P(`${k++}. Не допустити до оцінювання (пункти 4.6, 4.9 Положення):`, { ind: 1, b0: 200 })); for (const w of no) ch.push(P(`— ${w.name}${w.title ? `, «${w.title}»` : ''} («${N[w.nom]}»);`, { ind: 1 })); }
  const pr = live().filter(w => D(w.id).pr); if (pr.length) ch.push(P(`${k++}. За однакової кількості балів місце визначено вирішальним голосом голови журі (пункт 5.8): ${pr.map(w => w.name).join(', ')}.`, { ind: 1, b0: 200 }));
  const un = live().filter(unsolved), miss = J.filter(j => doneBy(j[0]) < live().length); if (un.length || miss.length) ch.push(P(`Чернетка.${un.length ? ` Не вирішено питання щодо робіт: ${un.map(w => w.name).join(', ')}.` : ''}${miss.length ? ` Не завершили оцінювання: ${miss.map(j => j[1]).join(', ')}.` : ''} Видаліть цей абзац перед підписанням.`, { b: 1, b0: 200 }));
  id.forEach((j, i) => ch.push(P(`${['Голова журі', 'Секретар журі', 'Член журі'][Math.min(i, 2)]}     ____________________     ${up(j)}`, { b0: i ? 120 : 360 }))); return doc(ch);
}

/* ---------- Розділи ---------- */
function draw() { if (view === 'pytannia') keepY(pytannia); if (view === 'pidsumky') keepY(pidsumky); }
function route() {
  if (location.hash.includes('k=')) return location.reload(); if (!O || $('app').hidden) return;
  const h = location.hash.slice(1), v = ['roboty', 'pytannia', 'pidsumky'].includes(h) ? h : 'roboty', ch = v !== view; view = v;
  for (const k of ['roboty', 'pytannia', 'pidsumky']) $('v-' + k).hidden = k !== v; $$('#bar a').forEach(a => a.getAttribute('href') === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (v === 'roboty') { chips(); panel(); strip(1); prog(); } else draw(); count(); prog(); $('next').hidden = v !== 'roboty'; if (ch) scrollTo(0, 0);
}
addEventListener('hashchange', route);
boot();
}
