// Готує сторінку журі: шифрує дані й фото з jury-private/ (тека не потрапляє в git) у public/jury/d.
// Запуск: npm run jury. Код доступу лежить у jury-private/key.txt; якщо файлу немає, створюється новий.
import fs from 'node:fs';
import { webcrypto as wc } from 'node:crypto';
const IN = 'jury-private', OUT = 'public/jury/d', ABC = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
if (!fs.existsSync(`${IN}/key.txt`)) {
  let k = ''; while (k.length < 20) { const b = wc.getRandomValues(new Uint8Array(1))[0]; if (b < 240) k += ABC[b % 30]; }
  fs.writeFileSync(`${IN}/key.txt`, k + '\n');
}
const code = fs.readFileSync(`${IN}/key.txt`, 'utf8').trim(), te = new TextEncoder();
const base = await wc.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']);
const bits = new Uint8Array(await wc.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('rizdviane-siaivo-jury-2026'), iterations: 200000 }, base, 512));
const key = await wc.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt']);
const hex = a => Buffer.from(a).toString('hex');
async function seal(name, data) {
  const iv = wc.getRandomValues(new Uint8Array(12));
  fs.writeFileSync(`${OUT}/${name}.bin`, Buffer.concat([iv, Buffer.from(await wc.subtle.encrypt({ name: 'AES-GCM', iv }, key, data))]));
}
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const org = JSON.parse(fs.readFileSync(`${IN}/org.json`)), works = JSON.parse(fs.readFileSync(`${IN}/works.json`));
let n = 0; const thumbs = {};
for (const w of works) {
  w.p = [];
  for (let i = 1; i <= w.ph.length; i++) { await seal('p' + n, fs.readFileSync(`${IN}/img/${w.id}-${i}.webp`)); w.p.push(n++); }
  thumbs[w.id] = fs.readFileSync(`${IN}/img/${w.id}-t.webp`).toString('base64');
}
await seal('data', te.encode(JSON.stringify({ org, works, photos: n })));
await seal('thumbs', te.encode(JSON.stringify(thumbs)));
const ver = Date.now().toString(36); fs.writeFileSync(`${OUT}/ver.json`, JSON.stringify({ ver, photos: n }));
// Сервер зберігає лише відбиток ключа, самого ключа не знає
const hash = hex(await wc.subtle.digest('SHA-256', te.encode(hex(bits.slice(32)))));
const cfg = fs.readFileSync('wrangler.jsonc', 'utf8');
fs.writeFileSync('wrangler.jsonc', cfg.replace(/("JURY_HASH": ")[^"]*/, '$1' + hash));
console.log(`Зашифровано ${works.length} робіт, ${n} фото. Посилання для журі: https://s1lect.github.io/rizdviane-siaivo/jury/#k=${code}`);
