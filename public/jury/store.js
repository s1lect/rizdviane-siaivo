// Вхід, шифрування, збереження на пристрої та спільне збереження.
// Пароль ніде не зберігається: з нього виводиться ключ до особистої в'язки ключів.
const STORE = (() => {
  const te = new TextEncoder(), td = new TextDecoder(), ME = 'rs26-me';
  const S = { s: {}, d: {}, a: {}, r: null, set: { closed: false, shown: false }, seen: {}, own: [], vault: { pw: {} } };
  let me = null, K = {}, ids = [], on = () => { }, warned = false;

  // ---- шифрування
  const b64 = a => { let s = ''; const u = new Uint8Array(a); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt()), hex = a => [...new Uint8Array(a)].map(b => b.toString(16).padStart(2, '0')).join('');
  const sha = async s => hex(await crypto.subtle.digest('SHA-256', te.encode(s)));
  const aes = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  const open = async (k, b) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12));
  async function seal(k, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, te.encode(JSON.stringify(obj)))), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return b64(o); }
  const read = async (k, s) => JSON.parse(td.decode(await open(k, typeof s === 'string' ? un64(s) : s)));
  // Згенерований пароль можна вводити з дефісами, пробілами чи великими літерами
  const norm = p => { const q = p.toLowerCase().replace(/[\s\-–—]/g, ''); return /^[a-z0-9]{12}$/.test(q) ? q : p.trim().normalize('NFKC'); };
  async function derive(id, p) {
    const base = await crypto.subtle.importKey('raw', te.encode(norm(p)), 'PBKDF2', false, ['deriveBits']);
    const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('rs26|' + id), iterations: 600000 }, base, 512));
    return { key: await aes(b.slice(0, 32)), tok: hex(b.slice(32)) };
  }
  async function unpack(o) { K = { d: await aes(un64(o.keys.d)), s: {} }; for (const i in o.keys.s) K.s[i] = await aes(un64(o.keys.s[i])); if (o.keys.v) K.v = await aes(un64(o.keys.v)); }

  // ---- вхід
  const api = (tok, body) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 15000); return fetch(self.API + '/api/jury', { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tok, ...(body && { 'content-type': 'application/json' }) }, body: body && JSON.stringify(body), cache: 'no-store', signal: c.signal }).finally(() => clearTimeout(t)); };
  async function login(name, pass, stay) {
    if (!self.crypto?.subtle) throw Error('old');
    let users; try { users = await (await fetch('d/users.json', { cache: 'no-cache' })).json(); } catch { throw Error('net'); }
    const u = users[(await sha('rs26|' + name.trim().toLowerCase())).slice(0, 24)]; if (!u) throw Error('bad');
    const { key, tok } = await derive(u.id, pass), full = u.id + '.' + tok; let k = u.k;
    if (self.API != null) { let r; try { r = await api(full); } catch { } if (r?.status === 401) throw Error('bad'); if (r?.status === 429) throw Error('slow'); if (r?.ok) k = (await r.json()).k || k; }
    let o; try { o = await read(key, k); } catch { throw Error('bad'); }
    me = { id: u.id, role: o.role, tok: full, keys: o.keys }; await unpack(o);
    try { (stay ? localStorage : sessionStorage).setItem(ME, JSON.stringify(me)); } catch { }
    return me;
  }
  async function resume() { for (const st of [() => localStorage, () => sessionStorage]) try { const o = JSON.parse(st().getItem(ME) || 'null'); if (o?.keys) { me = o; await unpack(o); return me; } } catch { } return null; }
  function logout() { try { localStorage.removeItem(ME); sessionStorage.removeItem(ME); } catch { } }
  async function wipe() { logout(); try { localStorage.removeItem('rs26-u-' + me.id); if (!Object.keys(localStorage).some(k => k.startsWith('rs26-u-'))) await caches.delete('rs26-data'); } catch { } }

  // Новий пароль: для себе або (адміністратор) для члена журі
  const ABC = 'abcdefghkmnpqrstuvwxyz23456789';
  const make = () => { let k = ''; while (k.length < 12) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 240) k += ABC[b % 30]; } return k.match(/.{4}/g).join('-'); };
  async function setPass(id, p) {
    const { key, tok } = await derive(id, p), mine = id === me.id, o = mine ? { role: me.role, keys: me.keys } : { role: id === S.chair ? 'chair' : 'jury', keys: { d: me.keys.d, s: { [id]: me.keys.s[id] } } };
    const r = await api(me.tok, { act: 'pass', id, hash: await sha(tok), k: await seal(key, o) }); if (!r.ok) throw Error('net');
    if (mine) { const was = localStorage.getItem(ME) ? localStorage : sessionStorage; me.tok = id + '.' + tok; was.setItem(ME, JSON.stringify(me)); }
    else { S.vault.pw[id] = { p, t: Date.now() }; S.own = S.own.filter(i => i !== id); save(); }
  }

  // ---- файли: спершу кеш пристрою, потім мережа
  let ver = '';
  async function version() { try { ver = (await (await fetch('d/ver.json', { cache: 'no-cache' })).json()).ver; } catch { } }
  async function bytes(name) {
    const u = `d/${name}.bin?v=${ver}`; let c; try { c = await caches.open('rs26-data'); const h = await c.match(u, { ignoreSearch: !ver }); if (h) return new Uint8Array(await h.arrayBuffer()); } catch { }
    for (let i = 0; ; i++) try { const r = await fetch(u); if (!r.ok) throw Error('net'); const copy = r.clone(), b = new Uint8Array(await r.arrayBuffer()); try { await c?.put(u, copy); } catch { } return b; }
    catch { if (i > 1) throw Error('net'); await new Promise(r => setTimeout(r, 700 * (i + 1))); }
  }
  const json = async n => read(K.d, await bytes(n)), urls = {};
  const photo = n => urls[n] ||= bytes('p' + n).then(b => open(K.d, b)).then(b => URL.createObjectURL(new Blob([b], { type: 'image/webp' }))).catch(e => { delete urls[n]; throw e; });
  async function offline(n, tell) {
    if (!self.caches || navigator.connection?.saveData) return;
    try { const c = await caches.open('rs26-data'); for (const q of await c.keys()) if (ver && !q.url.endsWith('v=' + ver)) await c.delete(q); for (let i = 0; i < n; i++) if (!await c.match(`d/p${i}.bin?v=${ver}`)) await bytes('p' + i); tell(); } catch { }
  }

  // ---- документи: оцінки кожного члена журі, рішення (dec), відкриті підсумки (res), паролі для адміністратора (vlt)
  const adm = () => me.role === 'admin', LS = () => 'rs26-u-' + me.id;
  const keyOf = i => i === 'dec' || i === 'res' ? K.d : i === 'vlt' ? K.v : K.s[i];
  const body = i => i === 'dec' ? { d: S.d, a: S.a } : i === 'vlt' ? S.vault : { d: S.s[i] };
  const mix = (to, from) => { let ch = false; for (const i in from || {}) if (!to[i] || (from[i].t || 0) > (to[i].t || 0)) { to[i] = structuredClone(from[i]); ch = true; } return ch; };
  const ahead = (a, b) => Object.keys(a).some(i => (a[i].t || 0) > (b?.[i]?.t || 0));
  const newer = (i, r) => i === 'dec' ? ahead(S.d, r?.d) || ahead(S.a, r?.a) : i === 'vlt' ? ahead(S.vault.pw, r?.pw) : ahead(S.s[i], r?.d);
  function absorb(i, o) { if (i === 'res') { if (!S.r || o.t > S.r.t) { S.r = o; return true; } return false; } if (i === 'vlt') return mix(S.vault.pw, o.pw); if (i === 'dec') { const x = mix(S.d, o.d), y = mix(S.a, o.a); return x || y; } return mix(S.s[i], o.d); }
  function keep() { try { localStorage.setItem(LS(), JSON.stringify({ s: S.s, d: S.d, a: S.a, r: S.r, set: S.set })); } catch { if (!warned) { warned = true; on('nostore'); } } }

  const far = {}, vs = {}; let run = false, again = false, st = 'wait', timer, stop = false;
  const put = v => { st = v; on('state'); };
  async function sync() {
    if (!me || stop) return; if (self.API == null) return put('no'); if (run) { again = true; return; } run = true;
    try {
      const r = await api(me.tok);
      if (r.status === 404 || r.status === 503) put('no'); else if (r.status === 401) { stop = true; put('out'); } else if (!r.ok) put('off');
      else {
        const o = await r.json(); let ch = JSON.stringify(o.set) !== JSON.stringify(S.set); S.set = o.set; if (o.seen) { S.seen = o.seen; S.own = o.own; }
        for (const i in o.docs) if (keyOf(i) && o.docs[i].v !== vs[i]) { far[i] = await read(keyOf(i), o.docs[i].data); vs[i] = o.docs[i].v; ch = absorb(i, far[i]) || ch; }
        if (ch) { keep(); on('data'); }
        const mine = [...(adm() ? ['vlt'] : S.set.closed ? [] : [me.id]), ...(me.role === 'jury' ? [] : ['dec'])]; let ok = true;
        for (const i of mine) { if (!newer(i, far[i])) continue; const snap = structuredClone(body(i)), p = await api(me.tok, { act: 'doc', id: i, v: vs[i] || 0, data: await seal(keyOf(i), snap) }); if (p.status === 409) { again = true; ok = false; } else if (p.ok) { far[i] = snap; vs[i] = (await p.json()).v; } else ok = false; }
        put(ok ? S.set.closed && !adm() && newer(me.id, far[me.id]) ? 'late' : 'yes' : 'off');
      }
    } catch { put('off'); }
    run = false; if (again) { again = false; setTimeout(sync, 300); }
  }
  function save() { keep(); if (st === 'yes') put('busy'); clearTimeout(timer); timer = setTimeout(sync, 700); }
  // Адміністратор закриває оцінювання й відкриває підсумки для всіх
  async function state(set, publish) {
    let r = await api(me.tok, { act: 'set', ...set }); if (!r.ok) throw Error('net'); S.set = (await r.json()).set;
    if (publish) { await sync(); while (run) await new Promise(r => setTimeout(r, 100)); const o = { s: S.s, t: Date.now() }; r = await api(me.tok, { act: 'doc', id: 'res', v: vs.res || 0, data: await seal(K.d, o) }); if (!r.ok) throw Error('net'); vs.res = (await r.json()).v; S.r = o; }
    keep(); on('data');
  }
  async function start(list, chair, cb) {
    ids = list; on = cb; S.chair = chair; let o = {}; try { o = JSON.parse(localStorage.getItem(LS()) || '{}'); } catch { }
    for (const i of ids) S.s[i] = o.s?.[i] || {}; S.d = o.d || {}; S.a = o.a || {}; S.r = o.r || null; S.set = o.set || S.set; keep();
    if (adm()) try { mix(S.vault.pw, (await read(K.v, await bytes('vault'))).pw); } catch { }
    sync(); let n = 0; setInterval(() => { if (document.hidden) return; if (st === 'no' && ++n % 10) return; sync(); }, 12000);
    addEventListener('online', sync); addEventListener('offline', () => put('off')); document.addEventListener('visibilitychange', () => document.hidden || sync());
    addEventListener('storage', e => { if (e.key !== LS() || !e.newValue) return; const o = JSON.parse(e.newValue); let ch = false; for (const i of ids) ch = mix(S.s[i], o.s?.[i]) || ch; ch = mix(S.d, o.d) || ch; ch = mix(S.a, o.a) || ch; if (ch) on('data'); });
    navigator.storage?.persist?.().catch(() => { });
  }
  return { S, login, resume, logout, wipe, make, setPass, version, json, photo, offline, start, save, sync, state, get me() { return me; }, get st() { return st; } };
})();
