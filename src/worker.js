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
    if (url.pathname === '/api/jury') return jury(req, env);
    return json({ error: 'not_found' }, 404);
}

// Оцінки журі приходять уже зашифрованими: сервер лише зберігає їх і стежить за версіями
async function jury(req, env) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!env.JURY_HASH) return json({ error: 'no_jury' }, 503);
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
  if (!(await sameKey([...d].map(b => b.toString(16).padStart(2, '0')).join(''), env.JURY_HASH))) return json({ error: 'wrong_key' }, 401);
  const room = env.JURY.get(env.JURY.idFromName('2026'));
  if (req.method === 'GET') return json({ docs: await room.all() });
  if (req.method !== 'POST') return json({ error: 'bad_request' }, 400);
  let b; try { b = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  if (!/^[a-z]{3}$/.test(b?.id || '') || typeof b.data !== 'string' || b.data.length > 400000 || !Number.isInteger(b.v)) return json({ error: 'bad_request' }, 400);
  const r = await room.put(b.id, b.data, b.v);
  return json(r, r.error ? 409 : 200);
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

export class Jury extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS docs (id TEXT PRIMARY KEY, data TEXT, v INTEGER)');
  }

  all() {
    return Object.fromEntries(this.sql.exec('SELECT id, data, v FROM docs').toArray().map(r => [r.id, { data: r.data, v: r.v }]));
  }

  // Запис проходить, лише якщо ніхто не встиг змінити документ раніше
  put(id, data, v) {
    const now = this.sql.exec('SELECT v FROM docs WHERE id = ?', id).toArray()[0]?.v || 0;
    if (now !== v) return { error: 'conflict', v: now };
    if (!now && this.sql.exec('SELECT count(*) AS c FROM docs').one().c >= 12) return { error: 'full' };
    this.sql.exec('INSERT OR REPLACE INTO docs VALUES (?, ?, ?)', id, data, now + 1);
    return { v: now + 1 };
  }
}
