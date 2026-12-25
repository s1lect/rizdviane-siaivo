// Готує сторінку журі: шифрує дані й фото з jury-private/ (тека не потрапляє в git) у public/jury/d
// та створює входи. Запуск: npm run jury. Паролі й ключі лежать у jury-private/access.json;
// якщо файлу немає, створюються нові для всіх.
import fs from 'node:fs';
import { webcrypto as wc } from 'node:crypto';
const IN = 'jury-private', OUT = 'public/jury/d', ABC = 'abcdefghkmnpqrstuvwxyz23456789', te = new TextEncoder();
const rnd = n => Buffer.from(wc.getRandomValues(new Uint8Array(n))).toString('base64'), hex = a => Buffer.from(a).toString('hex');
const sha = async s => hex(await wc.subtle.digest('SHA-256', te.encode(s)));
const pass = () => { let k = ''; while (k.length < 12) { const b = wc.getRandomValues(new Uint8Array(1))[0]; if (b < 240) k += ABC[b % 30]; } return k.match(/.{4}/g).join('-'); };
const org = JSON.parse(fs.readFileSync(`${IN}/org.json`)), works = JSON.parse(fs.readFileSync(`${IN}/works.json`));

const F = `${IN}/access.json`;
if (!fs.existsSync(F)) {
  const a = { d: rnd(32), v: rnd(32), users: {} };
  for (const j of org.jury) a.users[j.id] = { login: j.login, pass: pass(), s: rnd(32) };
  a.users.adm = { login: 'admin', pass: pass() };
  fs.writeFileSync(F, JSON.stringify(a, null, 1));
}
const acc = JSON.parse(fs.readFileSync(F));
const aes = b => wc.subtle.importKey('raw', typeof b === 'string' ? Buffer.from(b, 'base64') : b, 'AES-GCM', false, ['encrypt']);
async function box(k, data) { const iv = wc.getRandomValues(new Uint8Array(12)); return Buffer.concat([iv, Buffer.from(await wc.subtle.encrypt({ name: 'AES-GCM', iv }, k, data))]); }
const main = await aes(acc.d), file = async (n, d) => fs.writeFileSync(`${OUT}/${n}.bin`, await box(main, d));
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });

let n = 0; const th = {};
for (const w of works) {
  w.p = []; for (let i = 1; i <= w.ph.length; i++) { await file('p' + n, fs.readFileSync(`${IN}/img/${w.id}-${i}.webp`)); w.p.push(n++); }
  th[w.id] = fs.readFileSync(`${IN}/th/${w.id}.webp`).toString('base64');
}
await file('data', te.encode(JSON.stringify({ org, works, photos: n }))); await file('thumbs', te.encode(JSON.stringify(th)));

// Входи: пароль ніде не зберігається. З нього виводиться ключ, яким зашифровано особисту в'язку ключів
const users = {}, hashes = [];
for (const [id, u] of Object.entries(acc.users)) {
  const base = await wc.subtle.importKey('raw', te.encode(u.pass.replace(/-/g, '')), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await wc.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('rs26|' + id), iterations: 600000 }, base, 512));
  const role = id === 'adm' ? 'admin' : org.chair === id ? 'chair' : 'jury';
  const keys = id === 'adm' ? { d: acc.d, v: acc.v, s: Object.fromEntries(org.jury.map(j => [j.id, acc.users[j.id].s])) } : { d: acc.d, s: { [id]: u.s } };
  users[(await sha('rs26|' + u.login)).slice(0, 24)] = { id, k: (await box(await aes(bits.slice(0, 32)), te.encode(JSON.stringify({ role, keys })))).toString('base64') };
  hashes.push(id + ':' + await sha(hex(bits.slice(32))));
}
fs.writeFileSync(`${OUT}/users.json`, JSON.stringify(users));
// Початкові паролі бачить лише адміністратор: їх зашифровано його ключем
fs.writeFileSync(`${OUT}/vault.bin`, await box(await aes(acc.v), te.encode(JSON.stringify({ pw: Object.fromEntries(org.jury.map(j => [j.id, { p: acc.users[j.id].pass, t: 1 }])) }))));
fs.writeFileSync(`${OUT}/ver.json`, JSON.stringify({ ver: Date.now().toString(36), photos: n }));
const cfg = fs.readFileSync('wrangler.jsonc', 'utf8');
fs.writeFileSync('wrangler.jsonc', cfg.replace(/("JURY_USERS": ")[^"]*/, '$1' + hashes.join(',')));
console.log(`Зашифровано ${works.length} робіт, ${n} фото, ${hashes.length} входів. Паролі: ${F}`);
