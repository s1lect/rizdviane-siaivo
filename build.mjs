// Збирає фото з папок номінацій у public/img та public/works.json.
// Нові роботи: покладіть файл у папку номінації та запустіть `npm run build` ще раз.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import sharp from 'sharp';

// На сервері Cloudflare папки з оригіналами немає: беремо готові фото з public/, нічого не стираючи.
if (!process.env.WORKS_DIR && !fs.existsSync('works-dir.txt') && !JSON.parse(fs.readFileSync('curation.json', 'utf8')).source) { console.log('Папки з оригіналами немає, лишаю готові фото.'); process.exit(0); }
const cfg = JSON.parse(fs.readFileSync('curation.json', 'utf8'));
if (!cfg.source) cfg.source = process.env.WORKS_DIR || fs.readFileSync('works-dir.txt', 'utf8').trim(); // тека з папками номінацій
const out = 'public/img';
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });

function parse(folder, file) {
  const rel = `${folder}/${file}`;
  let base = file.replace(/\.[^.]+$/, '').trim();
  if (cfg.group[rel]) return { key: cfg.group[rel], n: parseFloat(base) || 0 };
  let n = 0, m;
  if ((m = base.match(/^(.*?) - фото (\d+)$/))) { base = m[1]; n = +m[2]; }
  else if ((m = base.match(/^(.*?) - (лицьовий бік|побажання)$/))) { base = m[1]; n = m[2] === 'побажання' ? 2 : 1; }
  else if ((m = base.match(/^(.*?) (\d+)\.1$/))) { base = m[1] + ' (2)'; n = +m[2]; }
  else if ((m = base.match(/^(.*?) (\d+)$/))) { base = m[1]; n = +m[2]; }
  return { key: base, n };
}

const works = [], entries = new Map();
// mixed: папки, де лежать роботи різних номінацій; номінацію кожної вказано в `to`
for (const nom of [...cfg.nominations, ...cfg.mixed]) {
  const dir = path.join(cfg.source, nom.folder), groups = new Map();
  for (const file of fs.readdirSync(dir)) {
    if (!/\.(jpe?g|png|webp)$/i.test(file) || cfg.skip.includes(`${nom.folder}/${file}`)) continue;
    const { key, n } = parse(nom.folder, file);
    const lead = cfg.first.indexOf(`${nom.folder}/${file}`);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ file, n: lead >= 0 ? lead - 1000 : n });
  }
  for (const [key, files] of groups) {
    files.sort((a, b) => a.n - b.n);
    entries.set(`${nom.folder}/${key}`, { nom, key, files: files.map(f => path.join(dir, f.file)) });
  }
}
// merge: дві роботи одного автора показуємо однією карткою; голоси за обидві сервер рахує разом
const idOf = k => crypto.createHash('sha1').update(k).digest('hex').slice(0, 8), merged = {};
for (const [from, to] of Object.entries(cfg.merge || {})) {
  entries.get(to).files.push(...entries.get(from).files);
  entries.delete(from); merged[idOf(from)] = idOf(to);
}
{
  for (const [k, { nom, key, files }] of entries) {
    const id = crypto.createHash('sha1').update(k).digest('hex').slice(0, 8);
    const nomId = nom.to ? nom.to[key] : nom.id;
    if (!nomId) throw new Error(`Вкажіть номінацію для «${k}» у curation.json, розділ mixed`);
    const [person, ...rest] = key.replace(/ \(2\)$/, '').split(' - ');
    const [last, first] = person.replace(/\s+\d+-?[А-ЯІЇЄҐ]$/u, '').split(/\s+/);
    const photos = [];
    for (const [i, f] of files.entries()) {
      // .rotate() вирівнює фото; метадані (зокрема GPS) sharp не переносить
      const img = sharp(f).rotate();
      const big = await img.clone().resize(1700, 1700, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(`${out}/${id}-${i + 1}.webp`);
      await img.clone().resize(1000, 680, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toFile(`${out}/${id}-${i + 1}s.webp`);
      photos.push([big.width, big.height]);
    }
    works.push({ id, nom: nomId, name: cfg.names[k] || `${first} ${last}`, title: cfg.titles[k] || rest.join('. '), photos });
  }
}
const order = cfg.nominations.map(n => n.id);
works.sort((a, b) => order.indexOf(a.nom) - order.indexOf(b.nom));
const data = { nominations: cfg.nominations.map(({ id, name }) => ({ id, name })), merged, works };
fs.writeFileSync('public/works.json', '{"nominations":' + JSON.stringify(data.nominations) + ',\n"merged":' + JSON.stringify(merged) + ',\n"works":[\n' + works.map(w => JSON.stringify(w)).join(',\n') + '\n]}\n');
for (const n of data.nominations) console.log(n.name, works.filter(w => w.nom === n.id).length);
console.log('разом', works.length, 'робіт,', works.reduce((s, w) => s + w.photos.length, 0), 'фото');
