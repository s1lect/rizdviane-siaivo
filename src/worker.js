import { DurableObject } from 'cloudflare:workers';
import DATA from '../public/works.json';

const NOM_OF = new Map(DATA.works.map(w => [w.id, w.nom]));
// Об'єднані роботи: записи в базі лишаються як були, але рахуються за спільну картку
const MERGED = DATA.merged || {}, canon = id => MERGED[id] || id;
const WORK = Object.keys(MERGED).length ? `CASE work ${Object.entries(MERGED).map(([a, b]) => `WHEN '${a}' THEN '${b}'`).join(' ')} ELSE work END` : 'work';
const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });

function phase(env, now = Date.now()) {
  if (now < Date.parse(env.OPENS_AT)) return 'soon';
  return now < Date.parse(env.CLOSES_AT) ? 'open' : 'closed';
}

// IPv6: провайдер дає абоненту цілу підмережу /64, тому рахуємо її як одну адресу
function network(ip) {
  if (!ip.includes(':')) return ip;
  const [head, tail = ''] = ip.toLowerCase().split('::');
  const h = head ? head.split(':') : [], t = tail ? tail.split(':') : [];
  const full = ip.includes('::') ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t] : h;
  return full.slice(0, 4).map(x => x.replace(/^0+(?=.)/, '')).join(':');
}

const goodId = v => /^[0-9a-f-]{36}$/.test(v || '') ? v : null;

async function sameKey(a, b) {
  const h = s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  const [x, y] = (await Promise.all([h(a), h(b)])).map(v => new Uint8Array(v));
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    // Сторінка живе на GitHub Pages, а сервер окремо, тому дозволяємо запити з її адреси
    const origin = req.headers.get('origin'), allowed = origin === url.origin || env.ALLOWED_ORIGINS.split(' ').includes(origin);
    const cors = allowed ? { 'access-control-allow-origin': origin, vary: 'Origin', 'access-control-allow-headers': 'content-type, authorization, x-vid', 'access-control-allow-methods': 'GET, POST', 'access-control-max-age': '86400' } : {};
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const res = await api(req, env, url, allowed);
    for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
    return res;
  }
};

async function api(req, env, url, allowed) {
    const ballot = env.BALLOT.get(env.BALLOT.idFromName('2026'));
    const times = { phase: phase(env), opensAt: env.OPENS_AT, closesAt: env.CLOSES_AT, now: Date.now() };

    if (url.pathname === '/api/state' && req.method === 'GET') {
      const vid = goodId(req.headers.get('x-vid'));
      return json({ ...times, ...(await ballot.state(vid)) });
    }

    if (url.pathname === '/api/vote' && req.method === 'POST') {
      if (!allowed || !req.headers.get('content-type')?.startsWith('application/json')) return json({ error: 'bad_request' }, 400);
      if (times.phase !== 'open') return json({ error: times.phase }, 403);
      let body; try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
      const work = canon(body?.work), nom = NOM_OF.get(work);
      if (!nom) return json({ error: 'bad_request' }, 400);
      const vid = goodId(body.vid) || crypto.randomUUID();
      const r = await ballot.vote({
        vid, nom, work,
        ip: network(req.headers.get('cf-connecting-ip') || 'unknown'),
        device: String(body.device || '').slice(0, 400),
        max: Number(env.MAX_PER_IP) || 10
      });
      return json(r.error ? r : { ...r, vid }, r.error ? 409 : 200);
    }

    if (url.pathname.startsWith('/api/admin')) {
      const key = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
      if (!env.ADMIN_KEY) return json({ error: 'no_admin_key' }, 503);
      if (!(await sameKey(key, env.ADMIN_KEY))) return json({ error: 'wrong_key' }, 401);
      if (req.method === 'GET') return json({ ...times, ...(await ballot.report()) });
      if (req.method === 'POST') {
        const { net, excluded } = await req.json();
        await ballot.exclude(String(net), !!excluded);
        return json({ ...times, ...(await ballot.report()) });
      }
    }
    if (url.pathname.startsWith('/api/jury')) return jury(req, env);
    if (url.pathname === '/api/dyvo') return dyvo(req, env);
    return json({ error: 'not_found' }, 404);
}

// Оцінки журі приходять уже зашифрованими. Сервер перевіряє, хто пише, зберігає й стежить за версіями
async function jury(req, env) {
  if (!env.JURY_USERS) return json({ error: 'no_jury' }, 503);
  const [, id, token] = (req.headers.get('authorization') || '').match(/^Bearer ([a-z]{3})\.([0-9a-f]{64})$/) || [];
  if (!id) return json({ error: 'login' }, 401);
  let body = null;
  if (req.method === 'POST') { try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); } }
  else if (req.method !== 'GET') return json({ error: 'bad_request' }, 400);
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
  const r = await env.JURY.get(env.JURY.idFromName('2026')).call(id, [...d].map(b => b.toString(16).padStart(2, '0')).join(''), network(req.headers.get('cf-connecting-ip') || 'unknown'), body);
  return json(r.body, r.status);
}

// «Новорічне диво»: учасники простору заходять за секретним посиланням і вішають три кулі (3, 2 і 1 бал)
async function dyvo(req, env) {
  if (!env.DYVO_VOTE || !env.DYVO_ADMIN) return json({ error: 'no_dyvo' }, 503);
  const token = (req.headers.get('authorization') || '').match(/^Bearer ([0-9a-f]{64})$/)?.[1];
  if (!token) return json({ error: 'login' }, 401);
  const d = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const adm = await sameKey(d, env.DYVO_ADMIN);
  if (!adm && !(await sameKey(d, env.DYVO_VOTE))) return json({ error: 'wrong' }, 401);
  let body = null;
  if (req.method === 'POST') { try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); } }
  else if (req.method !== 'GET') return json({ error: 'bad_request' }, 400);
  const r = await env.DYVO.get(env.DYVO.idFromName('2026')).call(adm, goodId(body?.vid || req.headers.get('x-vid')), network(req.headers.get('cf-connecting-ip') || 'unknown'), body);
  return json(r.body, r.status);
}

export class Dyvo extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql; this.closes = Date.parse(env.DYVO_CLOSES_AT); this.max = Number(env.DYVO_MAX_PER_IP) || 40;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS b (vid TEXT PRIMARY KEY, name TEXT, p1 TEXT, p2 TEXT, p3 TEXT, dev TEXT, net TEXT, at INTEGER, off INTEGER DEFAULT 0);
      CREATE UNIQUE INDEX IF NOT EXISTS b_dev ON b (dev);
      CREATE TABLE IF NOT EXISTS conf (k TEXT PRIMARY KEY, v TEXT);`);
    this.sql.exec(`INSERT OR IGNORE INTO conf VALUES ('salt', ?)`, crypto.randomUUID() + crypto.randomUUID());
    this.salt = this.sql.exec(`SELECT v FROM conf WHERE k = 'salt'`).one().v;
    // Новий тур (DYVO_ROUND): попередні голоси переходять в архів old, усі голосують заново
    this.round = env.DYVO_ROUND || '1';
    const was = this.sql.exec(`SELECT v FROM conf WHERE k = 'round'`).toArray()[0]?.v || '1';
    if (was !== this.round) ctx.storage.transactionSync(() => {
      this.sql.exec('CREATE TABLE IF NOT EXISTS old (round TEXT, vid TEXT, name TEXT, p1 TEXT, p2 TEXT, p3 TEXT, dev TEXT, net TEXT, at INTEGER, off INTEGER)');
      this.sql.exec('INSERT INTO old SELECT ?, vid, name, p1, p2, p3, dev, net, at, off FROM b', was); this.sql.exec('DELETE FROM b');
      this.sql.exec(`INSERT OR REPLACE INTO conf VALUES ('round', ?)`, this.round);
    });
  }

  get set() { return { closesAt: this.closes, shown: false, ...JSON.parse(this.sql.exec(`SELECT v FROM conf WHERE k = 'set'`).toArray()[0]?.v || '{}') }; }

  async hash(s) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(this.salt + s)))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join(''); }

  // Бали: 3, 2, 1. За рівних балів вище той, у кого більше перших місць, потім других
  totals() {
    const t = {};
    for (const r of this.sql.exec('SELECT p1, p2, p3 FROM b WHERE off = 0').toArray()) [r.p1, r.p2, r.p3].forEach((w, i) => { const x = t[w] ||= { id: w, s: 0, n: [0, 0, 0] }; x.s += 3 - i; x.n[i]++; });
    return Object.values(t).sort((a, b) => b.s - a.s || b.n[0] - a.n[0] || b.n[1] - a.n[1] || (a.id < b.id ? -1 : 1));
  }

  view(adm, vid) {
    const set = this.set, me = vid && this.sql.exec('SELECT name, p1, p2, p3 FROM b WHERE vid = ?', vid).toArray()[0];
    return { now: Date.now(), round: this.round, ...set, open: Date.now() < set.closesAt, voters: this.sql.exec('SELECT count(*) AS c FROM b WHERE off = 0').one().c,
      ...(me && { mine: { name: me.name, picks: [me.p1, me.p2, me.p3] } }), ...((adm || set.shown) && { totals: this.totals() }),
      ...(adm && { list: this.sql.exec('SELECT vid, name, p1, p2, p3, net, at, off FROM b ORDER BY at DESC').toArray() }) };
  }

  async call(adm, vid, ip, b) {
    const no = (status, error) => ({ status, body: { error } }), ok = body => ({ status: 200, body });
    if (!b) return ok(this.view(adm, vid));
    if (b.act === 'vote') {
      const name = String(b.name || '').replace(/\s+/g, ' ').trim().slice(0, 40), p = Array.isArray(b.picks) ? b.picks.map(String) : [];
      if (name.length < 3 || p.length !== 3 || new Set(p).size !== 3 || !p.every(x => /^[a-z0-9]{8}$/.test(x))) return no(400, 'bad_request');
      if (String(b.round || '1') !== this.round) return no(409, 'round');
      const net = await this.hash('net|' + ip), dev = await this.hash(`dev|${ip}|${String(b.device || '').slice(0, 400)}`);
      if (Date.now() >= this.set.closesAt) return no(423, 'closed');
      vid ||= crypto.randomUUID();
      if (this.sql.exec('SELECT 1 FROM b WHERE vid = ?', vid).toArray().length) this.sql.exec('UPDATE b SET name = ?, p1 = ?, p2 = ?, p3 = ?, at = ? WHERE vid = ?', name, ...p, Date.now(), vid);
      else {
        if (this.sql.exec('SELECT 1 FROM b WHERE dev = ?', dev).toArray().length) return no(409, 'device');
        if (this.sql.exec('SELECT count(*) AS c FROM b WHERE net = ?', net).one().c >= this.max) return no(409, 'network');
        this.sql.exec('INSERT INTO b VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)', vid, name, ...p, dev, net, Date.now());
      }
      return ok({ ...this.view(adm, vid), vid });
    }
    if (!adm) return no(403, 'not_yours');
    if (b.act === 'off') this.sql.exec('UPDATE b SET off = ? WHERE vid = ?', b.off ? 1 : 0, String(b.id));
    else if (b.act === 'set') {
      const s = this.set, c = Number(b.closesAt); if (b.closesAt !== undefined && Number.isFinite(c) && c > 0) s.closesAt = c; if (b.shown !== undefined) s.shown = !!b.shown;
      this.sql.exec(`INSERT OR REPLACE INTO conf VALUES ('set', ?)`, JSON.stringify({ closesAt: s.closesAt, shown: s.shown }));
    } else return no(400, 'bad_request');
    return ok(this.view(adm, vid));
  }
}

export class Ballot extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS votes (nom TEXT, vid TEXT, device TEXT, net TEXT, work TEXT, at INTEGER, PRIMARY KEY (nom, vid));
      CREATE UNIQUE INDEX IF NOT EXISTS one_device ON votes (nom, device);
      CREATE INDEX IF NOT EXISTS by_vid ON votes (vid);
      CREATE INDEX IF NOT EXISTS by_net ON votes (nom, net);
      CREATE TABLE IF NOT EXISTS excluded (net TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);`);
    // Сіль живе лише тут: без неї з відбитка не відновити IP-адресу
    this.sql.exec(`INSERT OR IGNORE INTO meta VALUES ('salt', ?)`, crypto.randomUUID() + crypto.randomUUID());
    this.salt = this.sql.exec(`SELECT v FROM meta WHERE k = 'salt'`).one().v;
  }

  async hash(s) {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(this.salt + s));
    return [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  votesOf(vid) {
    return Object.fromEntries(this.sql.exec(`SELECT nom, ${WORK} AS work FROM votes WHERE vid = ?`, vid).toArray().map(r => [r.nom, r.work]));
  }

  // Рейтинг тримаємо в пам'яті, щоб не перечитувати всі голоси на кожне оновлення сторінки
  tally() {
    return this.counts ||= Object.fromEntries(this.sql.exec(`SELECT ${WORK} AS work, count(*) AS c FROM votes WHERE net NOT IN (SELECT net FROM excluded) GROUP BY 1`).toArray().map(r => [r.work, r.c]));
  }

  state(vid) {
    return { tally: this.tally(), ...(vid && { votes: this.votesOf(vid) }) };
  }

  counted(net) {
    return !this.sql.exec('SELECT 1 FROM excluded WHERE net = ?', net).toArray().length;
  }

  async vote({ vid, nom, work, ip, device, max }) {
    const net = await this.hash('net|' + ip), dev = await this.hash(`dev|${ip}|${device}`);
    // Далі без await: перевірка і запис ідуть одним кроком
    const mine = this.sql.exec(`SELECT ${WORK} AS work, net FROM votes WHERE nom = ? AND vid = ?`, nom, vid).toArray()[0];
    const tally = this.tally();
    if (mine) {
      if (mine.work !== work && this.counted(mine.net)) { tally[mine.work]--; tally[work] = (tally[work] || 0) + 1; }
      this.sql.exec('UPDATE votes SET work = ? WHERE nom = ? AND vid = ?', work, nom, vid);
      return { ...this.state(vid), changed: mine.work !== work };
    }
    if (this.sql.exec('SELECT 1 FROM votes WHERE nom = ? AND device = ?', nom, dev).toArray().length) return { error: 'device' };
    if (this.sql.exec('SELECT count(*) AS c FROM votes WHERE nom = ? AND net = ?', nom, net).one().c >= max) return { error: 'network' };
    this.sql.exec('INSERT INTO votes VALUES (?, ?, ?, ?, ?, ?)', nom, vid, dev, net, work, Date.now());
    if (this.counted(net)) tally[work] = (tally[work] || 0) + 1;
    return { ...this.state(vid), changed: false };
  }

  report() {
    return {
      tally: this.sql.exec(`SELECT ${WORK} AS work, count(*) AS total, sum(net NOT IN (SELECT net FROM excluded)) AS valid FROM votes GROUP BY 1`).toArray(),
      voters: this.sql.exec(`SELECT count(DISTINCT vid) AS c FROM votes`).one().c,
      // Мережі, з яких одна робота отримала 3 і більше голосів
      clusters: this.sql.exec(`SELECT net, ${WORK} AS work, count(*) AS c, min(at) AS first, max(at) AS last, net IN (SELECT net FROM excluded) AS excluded
        FROM votes GROUP BY 1, 2 HAVING c >= 3 ORDER BY c DESC LIMIT 100`).toArray()
    };
  }

  exclude(net, on) {
    this.sql.exec(on ? 'INSERT OR IGNORE INTO excluded VALUES (?)' : 'DELETE FROM excluded WHERE net = ?', net);
    this.counts = null;
  }
}

// Хто що може: член журі пише лише свої оцінки; голова й адміністратор вирішують спірні питання;
// адміністратор керує доступом і відкриває підсумки, але чужих оцінок змінити не може
export class Jury extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS docs (id TEXT PRIMARY KEY, data TEXT, v INTEGER);
      CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, hash TEXT, k TEXT, own INTEGER);
      CREATE TABLE IF NOT EXISTS seen (id TEXT PRIMARY KEY, at INTEGER);
      CREATE TABLE IF NOT EXISTS conf (k TEXT PRIMARY KEY, v TEXT);`);
    this.known = Object.fromEntries((env.JURY_USERS || '').split(',').map(p => p.split(':')));
    this.chair = env.JURY_CHAIR; this.fails = new Map();
  }

  get set() { return JSON.parse(this.sql.exec(`SELECT v FROM conf WHERE k = 'set'`).toArray()[0]?.v || '{"closed":false,"shown":false}'); }

  call(id, hash, net, b) {
    const no = (status, error, more) => ({ status, body: { error, ...more } }), ok = body => ({ status: 200, body });
    const now = Date.now(), f = this.fails.get(net);
    if (f && f.until < now) this.fails.delete(net); else if (f?.n >= 15) return no(429, 'slow');
    const own = this.sql.exec('SELECT hash, k FROM users WHERE id = ?', id).toArray()[0], want = own?.hash || this.known[id];
    if (!want || hash !== want) { const x = this.fails.get(net) || { n: 0 }; x.n++; x.until = now + 600000; this.fails.set(net, x); return no(401, 'wrong'); }
    this.fails.delete(net);
    const adm = id === 'adm', set = this.set;
    if (now - (this.sql.exec('SELECT at FROM seen WHERE id = ?', id).toArray()[0]?.at || 0) > 20000) this.sql.exec('INSERT OR REPLACE INTO seen VALUES (?, ?)', id, now);

    if (!b) {
      const may = d => adm || d === id || d === 'dec' || (d === 'res' && set.shown);
      const docs = Object.fromEntries(this.sql.exec('SELECT id, data, v FROM docs').toArray().filter(r => may(r.id)).map(r => [r.id, { data: r.data, v: r.v }]));
      return ok({ docs, set, k: own?.k, ...(adm && { own: this.sql.exec('SELECT id FROM users WHERE own = 1').toArray().map(r => r.id), seen: Object.fromEntries(this.sql.exec('SELECT id, at FROM seen').toArray().map(r => [r.id, r.at])) }) });
    }
    if (b.act === 'doc') {
      const { data, v } = b, d = b.id;
      if (typeof data !== 'string' || data.length > 400000 || !Number.isInteger(v)) return no(400, 'bad_request');
      const may = (d === id && !adm) || (d === 'dec' && (adm || id === this.chair)) || (adm && (d === 'res' || d === 'vlt'));
      if (!may) return no(403, 'not_yours');
      if (d === id && set.closed) return no(423, 'closed');
      const cur = this.sql.exec('SELECT v FROM docs WHERE id = ?', d).toArray()[0]?.v || 0;
      if (cur !== v) return no(409, 'conflict');
      this.sql.exec('INSERT OR REPLACE INTO docs VALUES (?, ?, ?)', d, data, cur + 1);
      return ok({ v: cur + 1 });
    }
    if (b.act === 'set' && adm) {
      const s = { closed: !!b.closed, shown: !!b.shown }; this.sql.exec(`INSERT OR REPLACE INTO conf VALUES ('set', ?)`, JSON.stringify(s)); return ok({ set: s });
    }
    // Новий пароль: сервер отримує лише відбиток і зашифровану в'язку ключів
    if (b.act === 'pass' && (b.id === id || adm) && this.known[b.id] && /^[0-9a-f]{64}$/.test(b.hash || '') && typeof b.k === 'string' && b.k.length < 4000) {
      this.sql.exec('INSERT OR REPLACE INTO users VALUES (?, ?, ?, ?)', b.id, b.hash, b.k, b.id === id ? 1 : 0); return ok({ done: true });
    }
    return no(403, 'not_yours');
  }
}
