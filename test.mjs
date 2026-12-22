// Перевірка правил голосування на локальному сервері: node test.mjs (сервер: npm run dev)
import fs from 'node:fs';
const U = process.argv[2] || 'http://localhost:8787', W = JSON.parse(fs.readFileSync('public/works.json')).works;
const pal = W.filter(w => w.nom === 'palitra'), dek = W.filter(w => w.nom === 'dekor');
let bad = 0; const ok = (name, c, x = '') => { console.log(c ? 'OK  ' : 'FAIL', name, c ? '' : JSON.stringify(x)); if (!c) bad++; };
const run = Math.floor(Math.random() * 200) + 1, ip = n => `10.${run}.0.${n}`;
async function vote(work, { ip, device, vid, origin = U }) {
  const r = await fetch(U + '/api/vote', { method: 'POST', headers: { 'content-type': 'application/json', origin, 'cf-connecting-ip': ip }, body: JSON.stringify({ work, device, vid }) });
  const b = await r.json(); return { s: r.status, b, vid: b.vid, cors: r.headers.get('access-control-allow-origin') };
}
const admin = async (body, key = 'local-test-key') => { const r = await fetch(U + '/api/admin', { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: body && JSON.stringify(body) }); return { s: r.status, b: await r.json() }; };
const get = (r, id) => r.b.tally.find(t => t.work === id) || { valid: 0, total: 0 };
const base = await admin(), t0 = id => get(base, id).total;

const a = await vote(pal[0].id, { ip: ip(1), device: 'phoneA' });
ok('перший голос зараховано', a.s === 200 && a.b.votes.palitra === pal[0].id, a);
const inc = await vote(pal[1].id, { ip: ip(1), device: 'phoneA' });
ok('анонімна вкладка на тому ж пристрої: відмова', inc.s === 409 && inc.b.error === 'device', inc);
const b = await vote(pal[1].id, { ip: ip(1), device: 'phoneB' });
ok('інший телефон у тій самій мережі: можна', b.s === 200, b);
const d = await vote(dek[0].id, { ip: ip(1), device: 'phoneA', vid: a.vid });
ok('той самий пристрій, інша номінація: можна', d.s === 200 && Object.keys(d.b.votes).length === 2, d);
const c = await vote(pal[2].id, { ip: ip(2), device: 'phoneA', vid: a.vid });
ok('зміна голосу, навіть після зміни мережі', c.s === 200 && c.b.changed, c);
let r = await admin();
ok('після зміни голос рахується один раз', get(r, pal[0].id).total === t0(pal[0].id) && get(r, pal[2].id).total === t0(pal[2].id) + 1, r.b.tally);
const par = await Promise.all(Array.from({ length: 12 }, () => vote(pal[3].id, { ip: ip(3), device: 'racer' })));
ok('12 одночасних запитів дають 1 голос', par.filter(x => x.s === 200).length === 1, par.map(x => x.s));
const farm = []; for (let i = 0; i < 14; i++) farm.push(await vote(pal[4].id, { ip: ip(4), device: 'fake' + i }));
ok('з однієї IP не більше 10 голосів', farm.filter(x => x.s === 200).length === 10 && farm[13].b.error === 'network', farm.map(x => x.s));
const v6 = [await vote(pal[5].id, { ip: `2a02:${run}::1`, device: 'x' }), await vote(pal[5].id, { ip: `2a02:${run}:0:0:9::2`, device: 'x' })];
ok('IPv6: зміна адреси в межах /64 не допомагає', v6[0].s === 200 && v6[1].s === 409, v6);
ok('невідома робота: відмова', (await vote('nope', { ip: ip(5), device: 'z' })).s === 400);
ok('запит з чужого сайту: відмова', (await vote(pal[0].id, { ip: ip(5), device: 'z', origin: 'https://evil.example' })).s === 400);
ok('підрахунок без ключа закрито', (await admin(null, 'wrong')).s === 401);
r = await admin(); const cl = r.b.clusters.find(x => x.work === pal[4].id && !x.excluded);
ok('накрутку видно організатору', cl?.c === 10, r.b.clusters);
const before = get(r, pal[4].id).valid; r = await admin({ net: cl.net, excluded: true });
ok('виключення мережі знімає голоси', get(r, pal[4].id).valid === before - 10, r.b.tally);
r = await admin({ net: cl.net, excluded: false }); ok('виключення можна скасувати', get(r, pal[4].id).valid === before);
const live = await (await fetch(U + '/api/state')).json(), adm = Object.fromEntries((await admin()).b.tally.map(t => [t.work, t.valid]));
ok('живий рейтинг збігається з підрахунком', JSON.stringify(Object.entries(live.tally).filter(e => e[1]).sort()) === JSON.stringify(Object.entries(adm).filter(e => e[1]).sort()), [live.tally, adm]);
ok('публічний стан не видає мереж і чужих голосів', !('clusters' in live) && !('votes' in live), Object.keys(live));
const gh = await vote(pal[6].id, { ip: ip(9), device: 'gh', origin: 'https://s1lect.github.io' });
ok('голос зі сторінки на GitHub приймається', gh.s === 200 && gh.cors === 'https://s1lect.github.io', gh);
console.log(bad ? `Помилок: ${bad}` : 'Усі перевірки пройдено'); process.exit(bad ? 1 : 0);
