(async () => {
  'use strict';
  const $ = s => document.querySelector(s), el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const API = (location.hostname.endsWith('github.io') ? 'https://rizdviane-siaivo.rizdviane-siaivo.workers.dev' : '') + '/api/dyvo';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, M = $('#m'), BALY = ['3 бали', '2 бали', '1 бал'];
  const mem = { get(k) { try { return localStorage.getItem('dyvo-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('dyvo-' + k, v); } catch {} } };
  const pl = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
  let tm; const say = (t, bad) => { const s = $('#spov'); s.textContent = t; s.className = 'on' + (bad ? ' zle' : ''); clearTimeout(tm); tm = setTimeout(() => s.className = bad ? 'zle' : '', 4200); };
  const lyst = (h, ...p) => { M.innerHTML = ''; const d = el('div', 'lyst'); d.append(el('h2', '', h), ...p.map(x => el('p', '', x))); M.append(d); };
  snih();

  // ---- ключі з посилання. Після решітки вони не потрапляють на сервер
  const h = new URLSearchParams(location.hash.slice(1)), key = h.get('k') || mem.get('k'), ak = h.get('a') || '';
  if (!key) { $('#lead').textContent = 'Тут учасники простору обирають переможців фотоконкурсу.'; return lyst('Потрібне запрошення', 'Відкрий сторінку за посиланням, яке координатор надіслав у чат учасників простору.'); }
  mem.set('k', key);
  const sha = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), hex = async s => [...await sha(s)].map(b => b.toString(16).padStart(2, '0')).join('');
  const aes = async s => crypto.subtle.importKey('raw', await sha(s), 'AES-GCM', false, ['decrypt']);
  const fk = await aes('foto|' + key), token = ak ? await hex('admin|' + ak) : await hex('vote|' + key);
  const open = async (f, k = fk) => { const get = async n => { const r = await fetch('a/' + f + (n ? '?r=' + Date.now() : ''), { cache: n || f === 'list.bin' || f === 'who.bin' ? 'no-cache' : 'default' }).catch(() => ({ ok: false })); if (r.ok || n > 2) return r; await new Promise(q => setTimeout(q, 700 + 1200 * n)); return get(n + 1); }; const r = await get(0); if (!r.ok) throw new Error('404'); const b = await r.arrayBuffer(); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)); };
  const json = async (f, k) => JSON.parse(new TextDecoder().decode(await open(f, k)));
  const U = {}, foto = f => U[f] ||= open(f + '.bin').then(b => URL.createObjectURL(new Blob([b], { type: 'image/webp' })), e => { delete U[f]; throw e; });
  const kad = (id, sfx, alt, wh) => { const i = el('img'); i.alt = alt; if (wh) { i.width = wh[0]; i.height = wh[1]; } foto(`${id}-${sfx}`).then(u => { i.onload = () => i.classList.add('je'); i.src = u; }).catch(() => i.alt = 'Фото не завантажилося'); return i; };
  const kulia = n => { const k = el('span', 'k k' + (n + 1)), i = el('img'); i.src = `m${n + 1}.webp`; i.alt = ''; i.draggable = false; i.width = 260; i.height = 290; k.append(i, el('b', '', 3 - n)); return k; };

  let W, who = {};
  try { W = await json('list.bin'); if (ak) who = await json('who.bin', await aes('who|' + ak)); }
  catch (e) { return lyst(e.message === '404' ? 'Роботи ще готуються' : 'Посилання не підійшло', e.message === '404' ? 'Команда простору додає фотографії. Зазирни трохи згодом за тим самим посиланням.' : 'Скопіюй його з чату повністю й відкрий ще раз.'); }
  const by = Object.fromEntries(W.map(w => [w.id, w]));
  // у кожного свій порядок, щоб перші роботи не мали переваги
  const seed = mem.get('s') || String(Math.random()); mem.set('s', seed); const rnd = s => { let x = 0; for (const c of seed + s) x = Math.imul(x ^ c.charCodeAt(0), 2654435761) >>> 0; return x; };
  W.sort((a, b) => rnd(a.id) - rnd(b.id));

  const vid = mem.get('v') || (crypto.randomUUID ? crypto.randomUUID() : null); if (vid) mem.set('v', vid);
  const call = async b => { let r; try { r = await fetch(API, { method: b ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', 'x-vid': vid || '' }, body: b && JSON.stringify({ ...b, vid }) }); } catch { throw new Error('net'); } const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || r.status); return j; };
  let st = null, picks = [null, null, null], sent = false;
  try { const p = JSON.parse(mem.get('p') || '[]'); picks = [0, 1, 2].map(i => by[p[i]] ? p[i] : null); } catch {}
  const zmina = () => { mem.set('p', JSON.stringify(picks)); sent = !!st?.mine && picks.every((x, i) => x === st.mine.picks[i]); maliui(); };
  const povisyty = (n, id) => { const was = picks.indexOf(id); if (was === n) { picks[n] = null; } else { if (was >= 0) picks[was] = null; picks[n] = id; if (navigator.vibrate) navigator.vibrate(18); } zmina(); };

  // ---- стіна робіт
  const R = {}, stina = el('div', 'stina');
  const io = new IntersectionObserver(L => L.forEach(x => { if (!x.isIntersecting) return; io.unobserve(x.target); const w = by[x.target.dataset.id], k = x.target.querySelector('.kad'); k.append(kad(w.id, 'ts', 'Ялинка, робота № ' + w.n)); }), { rootMargin: '500px' });
  W.forEach((w, i) => {
    const r = R[w.id] = el('article', 'r'), b = el('button', 'f'), k = el('span', 'kad'), t = el('span'); r.dataset.id = w.id; r.style.setProperty('--k', [-1.6, 1.2, -.7, 1.8, -1.1][i % 5] + 'deg'); const wh = w.c || w.t; k.style.aspectRatio = wh ? Math.max(.6, Math.min(1.6, wh[0] / wh[1])) : 1;
    t.append(el('span', '', '№ ' + w.n), el('small', '', w.w ? 'Є побажання' : '')); b.append(k, t); b.setAttribute('aria-label', `Робота № ${w.n}: відкрити`); b.onclick = () => perehliad(W.indexOf(w)); r.append(b); stina.append(r); io.observe(r);
  });
  function maliui() {
    W.forEach(w => { const n = picks.indexOf(w.id), r = R[w.id], z = r.querySelector('.kulia'); if (z?.dataset.n === String(n)) return; z?.remove(); if (n >= 0) { const k = kulia(n); k.classList.add('kulia'); k.dataset.n = n; r.append(k); } });
    panel(); vkul();
  }

  // ---- панель
  function panel() {
    const P = $('#kuli'); P.hidden = !!ak || !st?.open || st.shown; if (P.hidden) return;
    if (!P.firstChild) {
      const sl = el('div', 'sl'), f = el('form'), l = el('label', '', 'Твоє ім’я та прізвище'), i = el('input'), b = el('button', 'btn'); i.name = 'name'; i.autocomplete = 'name'; i.maxLength = 40; i.required = true; i.value = st.mine?.name || mem.get('n') || ''; i.oninput = () => { mem.set('n', i.value); panel(); };
      [0, 1, 2].forEach(n => { const s = el('button'); s.type = 'button'; s.dataset.n = n; sl.append(s); tiahny(s, n); });
      l.append(i); f.append(l, b); f.onsubmit = nadislaty; P.append(sl, f);
    }
    P.querySelectorAll('.sl button').forEach((s, n) => { s.innerHTML = ''; s.classList.toggle('vys', !!picks[n]); s.append(kulia(n)); if (picks[n]) { const m = kad(picks[n], 'ts', ''); m.className = 'mini'; s.append(m); } s.append(el('small', '', picks[n] ? '№ ' + by[picks[n]].n : BALY[n])); s.setAttribute('aria-label', picks[n] ? `${BALY[n]}: робота № ${by[picks[n]].n}. Відкрити` : `${BALY[n]}: перетягни кулю на роботу`); });
    const b = P.querySelector('.btn'), left = picks.filter(x => !x).length; b.disabled = !!left || sent && P.querySelector('input').value.trim() === st.mine?.name;
    b.textContent = left ? `Ще ${left} ${pl(left, 'куля', 'кулі', 'куль')}` : sent ? 'Зараховано' : st.mine ? 'Змінити вибір' : 'Віддати голос';
  }
  // кулю можна перетягнути просто на фото
  function tiahny(s, n) {
    let d = null, x0, y0, tgt;
    s.ondragstart = e => e.preventDefault(); s.onpointerdown = e => { x0 = e.clientX; y0 = e.clientY; s.setPointerCapture(e.pointerId); d = 0; };
    s.onpointermove = e => {
      if (d === null) return; if (!d && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) { d = kulia(n); d.classList.add('nese'); document.body.append(d); }
      if (!d) return; d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; const r = document.elementsFromPoint(e.clientX, e.clientY).find(q => q.closest('.kuli')) ? null : document.elementFromPoint(e.clientX, e.clientY)?.closest('.r'); if (r !== tgt) { tgt?.classList.remove('cil'); r?.classList.add('cil'); tgt = r; }
      if (e.clientY < 90) scrollBy(0, -14); else if (e.clientY > innerHeight - 190 && e.clientY < innerHeight - 110) scrollBy(0, 14);
    };
    s.onpointerup = s.onpointercancel = e => { const q = d; d = null; if (q) { q.remove(); tgt?.classList.remove('cil'); if (tgt && e.type === 'pointerup' && picks[n] !== tgt.dataset.id) povisyty(n, tgt.dataset.id); tgt = null; s.dataset.t = 1; setTimeout(() => delete s.dataset.t, 50); } };
    s.onclick = () => { if (s.dataset.t) return; picks[n] ? perehliad(W.indexOf(by[picks[n]])) : say('Відкрий роботу й вибери кулю або перетягни кулю просто на фото'); };
  }
  const POM = { round: 'Додалася нова робота. Онови сторінку й проголосуй ще раз', device: 'З цього пристрою вже голосували', network: 'Із цієї мережі вже забагато голосів. Спробуй через мобільний інтернет', closed: 'Голосування вже завершено', net: 'Немає зв’язку. Спробуй ще раз', bad_request: 'Перевір ім’я та три кулі' };
  async function nadislaty(e) {
    e.preventDefault(); const b = $('#kuli .btn'), name = $('#kuli input').value.trim(); if (name.length < 3) return say('Напиши ім’я та прізвище', 1); b.disabled = true;
    try { const again = !!st.mine; st = await call({ act: 'vote', round: st.round, name, picks, device: [navigator.userAgent, screen.width, screen.height, devicePixelRatio, navigator.language].join('|') }); sent = true; stan(); maliui(); say(again ? 'Вибір змінено' : 'Дякуємо! Твій голос зараховано'); sviato(); }
    catch (x) { say(POM[x.message] || 'Не вдалося надіслати. Спробуй ще раз', 1); if (x.message === 'closed') onovy(); else panel(); }
  }

  // ---- перегляд
  const D = $('#vik'); let cur = 0;
  function perehliad(i) {
    cur = (i + W.length) % W.length; const w = W[cur], v = el('div', 'v'), hd = el('div', 'v-h'), nav = el('div'), dva = el('div', 'dva' + (w.u ? ' try' : w.t && w.w ? '' : ' odna'));
    [['‹', 'Попередня', () => perehliad(cur - 1)], ['›', 'Наступна', () => perehliad(cur + 1)], ['×', 'Закрити', () => D.close()]].forEach(([t, l, f]) => { const b = el('button', 'kr', t); b.setAttribute('aria-label', l); b.onclick = f; nav.append(b); });
    hd.append(el('h2', '', 'Робота № ' + w.n + (who[w.id] ? `, ${who[w.id].name}` : '')), nav);
    [['t', 'Ялинка'], ['u', 'Ялинка, друге фото'], ['w', 'Побажання']].forEach(([s, l]) => { if (!w[s]) return; const f = el('figure'), q = el('div', 'kad'); q.style.background = 'none'; q.append(kad(w.id, s, `${l}, робота № ${w.n}`, w[s])); f.append(q, el('figcaption', '', l)); dva.append(f); });
    v.append(hd, dva); if (!ak && st?.open && !st.shown) v.append(el('div', 'v-k')); D.innerHTML = ''; D.append(v); vkul(); if (!D.open) D.showModal();
    [1, -1].forEach(q => foto(W[(cur + q + W.length) % W.length].id + '-t').catch(() => {}));
  }
  function vkul() { const q = D.querySelector('.v-k'); if (!q) return; const id = W[cur].id; q.innerHTML = ''; [0, 1, 2].forEach(n => { const b = el('button'), t = el('span', '', BALY[n]); b.setAttribute('aria-pressed', picks[n] === id); if (picks[n] && picks[n] !== id) t.append(el('small', '', 'зараз на № ' + by[picks[n]].n)); if (picks[n] === id) t.append(el('small', '', 'висить тут')); b.append(kulia(n), t); b.onclick = () => povisyty(n, id); q.append(b); }); }
  D.onclick = e => { if (e.target === D) D.close(); }; document.onkeydown = e => { if (!D.open) return; if (e.key === 'ArrowLeft') perehliad(cur - 1); if (e.key === 'ArrowRight') perehliad(cur + 1); };
  let tx = null; D.addEventListener('touchstart', e => tx = e.target.closest('.dva') ? null : e.touches[0].clientX, { passive: true }); D.addEventListener('touchend', e => { if (tx === null) return; const q = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(q) > 70) perehliad(cur + (q < 0 ? 1 : -1)); });

  // ---- стан
  const koly = t => new Date(t).toLocaleString('uk-UA', { timeZone: 'Europe/Kyiv', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  function stan() {
    const s = $('#stan'); s.innerHTML = ''; if (!st) return s.append('Немає зв’язку із сервером. Роботи можна дивитися, а голоси приймемо згодом');
    const n = el('span'); n.append(el('b', '', st.voters), ' ' + pl(st.voters, 'голос', 'голоси', 'голосів') + ' уже є'); s.append(st.shown ? 'Переможців визначено' : st.open ? `Голосуємо до ${koly(st.closesAt)}` : 'Голосування завершено. Чекаємо на оголошення', n);
  }
  function peremozhtsi(T) { const p = el('div', 'pod'); [1, 0, 2].forEach(i => { const t = T[i], w = t && by[t.id]; const a = el('article'); if (w) { const b = el('button', 'f'), k = el('span', 'kad'), q = el('span'), c = kulia(0); k.append(kad(w.id, 't', 'Ялинка, робота № ' + w.n)); q.append(el('span', '', `${i + 1} місце`), el('small', '', `№ ${w.n}, ${t.s} ${pl(t.s, 'бал', 'бали', 'балів')}`)); b.append(k, q); b.onclick = () => perehliad(W.indexOf(w)); c.className = 'k kulia r-' + i; c.querySelector('img').src = `m${i + 1}.webp`; c.querySelector('b').textContent = i + 1; a.className = 'r'; a.append(b, c); } p.append(a); }); return p; }
  let vyhliad = '';
  function ekran() {
    stan(); const v = [st?.shown, st?.open].join(); if (v !== vyhliad || ak) {
      vyhliad = v; M.innerHTML = ''; if (ak && st) M.append(admin()); if (st?.shown && st.totals?.length) { M.append(el('h2', '', 'Переможці'), peremozhtsi(st.totals)); if (!ak) setTimeout(sviato, calm ? 0 : 2200); }
      M.append(el('h2', '', st?.shown ? 'Усі роботи' : `${W.length} ${pl(W.length, 'робота', 'роботи', 'робіт')}`), stina);
    } zmina();
  }
  async function onovy() { try { st = await call(); const tur = st.round || '1'; if ((mem.get('r') || '1') !== tur) { if (picks.some(x => x)) say('Додалася нова робота, тож голосуємо заново. Повісь три кулі ще раз'); picks = [null, null, null]; mem.set('p', '[]'); mem.set('r', tur); } if (st.mine && !mem.get('p')) picks = st.mine.picks.map(x => by[x] ? x : null); } catch (e) { if (e.message === 'wrong') return lyst('Посилання не підійшло', 'Скопіюй його з чату повністю й відкрий ще раз.'); if (!st) st = null; } ekran(); }

  // ---- організатор
  function admin() {
    const A = el('div', 'adm'), s1 = el('section'), s2 = el('section'), kn = el('div', 'kn'), act = (b, t) => async () => { try { st = await call(b()); ekran(); if (t) say(t); } catch (e) { say(POM[e.message] || 'Не вдалося. Спробуй ще раз', 1); } };
    const cp = el('button', 'btn', 'Копіювати запрошення'); cp.onclick = () => navigator.clipboard.writeText(location.origin + location.pathname + '#k=' + key).then(() => say('Посилання для учасників скопійовано'), () => say('Не вдалося скопіювати', 1));
    const sh = el('button', 'btn l', st.shown ? 'Сховати переможців' : 'Показати переможців усім'); sh.onclick = () => { if (!st.shown && !sh.dataset.t) { sh.dataset.t = 1; sh.textContent = 'Точно показати?'; return; } act(() => ({ act: 'set', shown: !st.shown, ...(st.open && !st.shown && { closesAt: Date.now() }) }))(); };
    const tl = el('label', '', 'Голосуємо до '), ti = el('input'); ti.type = 'datetime-local'; ti.value = new Date(st.closesAt + 72e5).toISOString().slice(0, 16); ti.onchange = () => ti.value && act(() => ({ act: 'set', closesAt: Date.parse(ti.value + ':00+02:00') }), 'Час змінено')(); tl.append(ti); kn.append(cp, sh, tl);
    const ol = el('ol'), T = st.totals || []; T.forEach((t, i) => { const w = by[t.id]; if (!w) return; const li = el('li'), m = el('span'), x = who[t.id]; m.append(el('b', '', x ? x.name : '№ ' + w.n), el('small', '', `№ ${w.n}${x?.klas ? `, ${x.klas}` : ''}. Перших місць ${t.n[0]}, других ${t.n[1]}, третіх ${t.n[2]}`)); li.append(el('span', 'b', i + 1), kad(t.id, 'ts', ''), m, el('span', 'b', t.s)); ol.append(li); });
    s1.append(el('h2', '', 'Рейтинг'), kn, T.length ? ol : el('p', '', 'Голосів ще немає.'));
    const ul = el('ul'); (st.list || []).forEach(v => { const li = el('li', v.off ? 'off' : ''), m = el('span'), b = el('button', 'btn p', v.off ? 'Повернути' : 'Не рахувати'); m.append(el('b', '', v.name), el('small', '', `${koly(v.at)}: ` + [v.p1, v.p2, v.p3].map(x => '№ ' + (by[x]?.n ?? '?')).join(', '))); b.onclick = act(() => ({ act: 'off', id: v.vid, off: !v.off })); li.append(m, b); ul.append(li); });
    s2.append(el('h2', '', `Хто голосував: ${st.voters}`), st.list?.length ? ul : el('p', '', 'Тут з’являться імена учасників.')); A.append(s1, s2); return A;
  }

  await onovy(); setInterval(() => { if (!document.hidden && !D.open && !document.querySelector('.nese') && document.activeElement?.tagName !== 'INPUT') onovy(); }, 30000);

  // ---- сніг і свято
  function snih() {
    const c = $('#snih'), x = c.getContext('2d'); let w, h, P = [], F = [], t0 = 0; if (calm) return void (window.sviatoF = () => {});
    const rs = () => { const d = Math.min(2, devicePixelRatio); w = innerWidth; h = innerHeight; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); P = Array.from({ length: Math.min(70, w / 16) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: .8 + Math.random() * 2.4, v: 12 + Math.random() * 26, f: Math.random() * 6 })); }; rs(); addEventListener('resize', rs);
    window.sviatoF = () => { for (let i = 0; i < 150; i++) { const a = Math.random() * 6.3, v = 180 + Math.random() * 620; F.push({ x: w / 2, y: h * .55, a: Math.cos(a) * v, b: Math.sin(a) * v - 320, c: ['#DBF667', '#FD8972', '#FEF8E8', '#6F86FF'][i % 4], s: 5 + Math.random() * 8, r: a, l: 2.6 }); } };
    requestAnimationFrame(function go(t) { const d = Math.min(.05, (t - t0) / 1000); t0 = t; x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.62)'; for (const p of P) { p.y += p.v * d; p.x += Math.sin(t / 1500 + p.f) * 10 * d; if (p.y > h + 5) { p.y = -5; p.x = Math.random() * w; } x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.3); x.fill(); }
      F = F.filter(p => (p.l -= d) > 0); for (const p of F) { p.b += 760 * d; p.a *= .985; p.x += p.a * d; p.y += p.b * d; p.r += d * 5; x.save(); x.globalAlpha = Math.min(1, p.l); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); } requestAnimationFrame(go); });
  }
  function sviato() { window.sviatoF(); }
})();
