// Ключ, шифрування, збереження на пристрої та спільне збереження
const STORE = (() => {
  const LS = 'rs26-jury', te = new TextEncoder(), td = new TextDecoder();
  const S = { s: {}, d: {}, a: {}, me: '', code: '' };
  let key, tok, ids = [], on = () => { }, warned = false;

  const read = () => { try { return JSON.parse(localStorage.getItem(LS) || 'null') || {}; } catch { return {}; } };
  function keep() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch { if (!warned) { warned = true; on('nostore'); } } }
  const clean = c => (c.match(/[#&]?k=([\w-]+)/)?.[1] || c).toUpperCase().replace(/[^0-9A-Z]/g, '');

  async function unlock(code) {
    if (!self.crypto?.subtle) throw Error('old');
    code = clean(code); if (code.length !== 20) throw Error('code');
    const base = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('rizdviane-siaivo-jury-2026'), iterations: 200000 }, base, 512));
    key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    tok = [...bits.slice(32)].map(b => b.toString(16).padStart(2, '0')).join('');
    const d = JSON.parse(td.decode(await file('data')));
    S.code = code; return d;
  }
  const open = buf => crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12)).catch(() => { throw Error('code'); });

  // ---- файли: спершу кеш пристрою, потім мережа
  let ver = '';
  async function version() { try { ver = (await (await fetch('d/ver.json', { cache: 'no-cache' })).json()).ver; } catch { } }
  async function bytes(name) {
    const u = `d/${name}.bin?v=${ver}`; let c; try { c = await caches.open('rs26-data'); const h = await c.match(u, { ignoreSearch: !ver }); if (h) return h.arrayBuffer(); } catch { }
    for (let i = 0; ; i++) try { const r = await fetch(u); if (!r.ok) throw Error('net'); const copy = r.clone(); const b = await r.arrayBuffer(); try { await c?.put(u, copy); } catch { } return b; }
    catch { if (i > 1) throw Error('net'); await new Promise(r => setTimeout(r, 700 * (i + 1))); }
  }
  const file = async n => open(await bytes(n));
  const urls = {}; const photo = n => urls[n] ||= file('p' + n).then(b => URL.createObjectURL(new Blob([b], { type: 'image/webp' }))).catch(e => { delete urls[n]; throw e; });
  async function offline(n, tell) {
    if (!self.caches || navigator.connection?.saveData) return;
    try { const c = await caches.open('rs26-data'); for (const q of await c.keys()) if (ver && !q.url.endsWith('v=' + ver)) await c.delete(q); for (let i = 0; i < n; i++) if (!await c.match(`d/p${i}.bin?v=${ver}`)) await bytes('p' + i); tell(); } catch { }
  }

  // ---- злиття: перемагає новіший запис кожної роботи
  const mix = (to, from) => { let ch = false; for (const i in from || {}) if (!to[i] || (from[i].t || 0) > (to[i].t || 0)) { to[i] = structuredClone(from[i]); ch = true; } return ch; };
  const ahead = (me, r) => Object.keys(me).some(i => (me[i].t || 0) > (r?.[i]?.t || 0));
  const body = id => id === 'dec' ? { d: S.d, a: S.a } : { d: S.s[id] };
  function absorb(id, o) { const x = id === 'dec' ? mix(S.d, o.d) | mix(S.a, o.a) : mix(S.s[id], o.d); return !!x; }

  // ---- спільне збереження через сервер голосування
  const far = {}, vs = {}; let run = false, again = false, st = 'wait', timer;
  const b64 = a => { let s = ''; const u = new Uint8Array(a); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt()).buffer;
  const set = v => { if (st !== v) { st = v; } on('state'); };
  async function sync() {
    if (!tok || self.API == null) return set('no'); if (run) { again = true; return; } run = true;
    try {
      const h = { authorization: 'Bearer ' + tok }, r = await fetch(API + '/api/jury', { headers: h, cache: 'no-store' });
      if (r.status === 404 || r.status === 503) set('no'); else if (r.status === 401) set('key'); else if (!r.ok) set('off');
      else {
        const { docs } = await r.json(); let ch = false;
        for (const id of [...ids, 'dec']) { const x = docs[id]; if (x && x.v !== vs[id]) { far[id] = JSON.parse(td.decode(await open(un64(x.data)))); vs[id] = x.v; ch = absorb(id, far[id]) || ch; } }
        if (ch) { keep(); on('data'); }
        let ok = true;
        for (const id of [...ids, 'dec']) {
          const mine = body(id); if (!ahead(mine.d, far[id]?.d) && !(id === 'dec' && ahead(mine.a, far[id]?.a))) continue;
          const snap = structuredClone(mine), iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(snap)));
          const out = new Uint8Array(12 + ct.byteLength); out.set(iv); out.set(new Uint8Array(ct), 12);
          const p = await fetch(API + '/api/jury', { method: 'POST', headers: { ...h, 'content-type': 'application/json' }, body: JSON.stringify({ id, v: vs[id] || 0, data: b64(out) }) });
          if (p.status === 409) { again = true; ok = false; } else if (p.ok) { far[id] = snap; vs[id] = (await p.json()).v; } else ok = false;
        }
        set(ok ? 'yes' : 'off');
      }
    } catch { set('off'); }
    run = false; if (again) { again = false; setTimeout(sync, 300); }
  }
  function save() { keep(); if (st === 'yes') set('busy'); clearTimeout(timer); timer = setTimeout(sync, 700); }
  function start(list, cb) {
    ids = list; on = cb; const o = read(); for (const i of ids) S.s[i] = o.s?.[i] || {}; S.d = o.d || {}; S.a = o.a || {}; S.me ||= o.me || ''; keep();
    sync(); let n = 0; setInterval(() => { if (document.hidden) return; if (st === 'no' && ++n % 10) return; sync(); }, 12000);
    addEventListener('online', sync); addEventListener('offline', () => set('off')); document.addEventListener('visibilitychange', () => document.hidden || sync());
    // Сторінку відкрито у двох вкладках
    addEventListener('storage', e => { if (e.key !== LS || !e.newValue) return; const o = JSON.parse(e.newValue); let ch = false; for (const i of ids) ch = mix(S.s[i], o.s?.[i]) || ch; ch = mix(S.d, o.d) || ch; ch = mix(S.a, o.a) || ch; if (ch) on('data'); });
    navigator.storage?.persist?.().catch(() => { });
  }
  async function wipe() { try { localStorage.removeItem(LS); await caches.delete('rs26-data'); } catch { } }
  return { S, read, unlock, version, file, photo, offline, start, save, keep, wipe, sync, get state() { return st; } };
})();
