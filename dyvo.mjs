// «Новорічне диво»: готує сторінку голосування. node dyvo.mjs [папка з роботами]
// Папка: robota.csv з рядками «ім'я;клас;файл ялинки;файл побажання;номер» і самі фото. Дві ялинки: «a.jpg+b.jpg» (на картці обидві) або «a.jpg&b.jpg» (на картці перша).
// Фото стискаються (геомітки зникають) і шифруються: без секретного посилання їх не відкрити.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import sharp from 'sharp';
const sha = s => crypto.createHash('sha256').update(s).digest(), hex = s => sha(s).toString('hex');
const P = 'dyvo-private/keys.json', OUT = process.env.OUT || 'public/dyvo/a/';
const K = fs.existsSync(P) ? JSON.parse(fs.readFileSync(P)) : { k: crypto.randomBytes(16).toString('base64url'), a: crypto.randomBytes(16).toString('base64url') };
fs.mkdirSync('dyvo-private', { recursive: true }); fs.writeFileSync(P, JSON.stringify(K));
const seal = (key, buf) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv); return Buffer.concat([iv, c.update(buf), c.final(), c.getAuthTag()]); };
let w = fs.readFileSync('wrangler.jsonc', 'utf8');
for (const [n, v] of [['DYVO_VOTE', hex(hex('vote|' + K.k))], ['DYVO_ADMIN', hex(hex('admin|' + K.a))]]) w = w.replace(new RegExp(`"${n}": "[^"]*"`), `"${n}": "${v}"`);
fs.writeFileSync('wrangler.jsonc', w);
const dir = process.argv[2];
if (dir) {
  fs.mkdirSync(OUT, { recursive: true }); for (const f of fs.readdirSync(OUT)) if (f.endsWith('.bin')) fs.unlinkSync(path.join(OUT, f));
  const foto = sha('foto|' + K.k), who = {}, list = [];
  const rows = fs.readFileSync(path.join(dir, 'robota.csv'), 'utf8').split(/\r?\n/).filter(x => x.trim()).map(x => x.split(';').map(y => y.trim()));
  for (const [name, klas, tree, wish, num] of rows) {
    const id = hex(K.a + name + klas + tree).slice(0, 8), o = { id, n: +num || 0 }, [tree1, tree2] = tree.split(/[+&]/);
    for (const [t, f] of [['t', tree1], ['u', tree2], ['w', wish]]) {
      if (!f) continue; const im = sharp(path.join(dir, f), { failOn: 'none' }).rotate();
      const big = await im.clone().resize(1700, 1700, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
      fs.writeFileSync(path.join(OUT, `${id}-${t}.bin`), seal(foto, big.data)); o[t] = [big.info.width, big.info.height];
      fs.writeFileSync(path.join(OUT, `${id}-${t}s.bin`), seal(foto, await im.clone().resize(640, 800, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 74 }).toBuffer()));
    }
    who[id] = { name, klas }; list.push(o);
    if (tree.includes('+')) {
      const one = f => sharp(path.join(dir, f)).rotate().resize({ height: 800 }).toBuffer({ resolveWithObject: true }), [a, b] = [await one(tree1), await one(tree2)], W = a.info.width + b.info.width + 16; o.c = [W, 800];
      const duo = await sharp({ create: { width: W, height: 800, channels: 3, background: '#FEF8E8' } }).composite([{ input: a.data, left: 0, top: 0 }, { input: b.data, left: a.info.width + 16, top: 0 }]).png().toBuffer();
      fs.writeFileSync(path.join(OUT, `${id}-ts.bin`), seal(foto, await sharp(duo).resize(900).webp({ quality: 76 }).toBuffer()));
    }
  }
  list.sort((a, b) => a.n - b.n || (a.id < b.id ? -1 : 1)).forEach((o, i) => o.n ||= i + 1);
  fs.writeFileSync(path.join(OUT, 'list.bin'), seal(foto, Buffer.from(JSON.stringify(list)))); fs.writeFileSync(path.join(OUT, 'who.bin'), seal(sha('who|' + K.a), Buffer.from(JSON.stringify(who))));
  console.log('Робіт:', list.length);
}
console.log(`#k=${K.k}\n#k=${K.k}&a=${K.a}`);
