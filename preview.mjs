// Збирає ../artifact: той самий сайт без сервера, лише для перегляду дизайну
import fs from 'node:fs'; import sharp from 'sharp';
const out = '../artifact'; fs.mkdirSync(out, { recursive: true });
const files = fs.readdirSync('public/img'), small = files.filter(f => f.endsWith('s.webp')), big = files.filter(f => !f.endsWith('s.webp'));
const enc = async (f, size, q) => [f.replace('.webp', ''), 'data:image/webp;base64,' + (await sharp('public/img/' + f).resize(size, size, { fit: 'inside', withoutEnlargement: true }).webp({ quality: q }).toBuffer()).toString('base64')];
const pack = async (name, list, size, q) => { const o = Object.fromEntries(await Promise.all(list.map(f => enc(f, size, q)))); fs.writeFileSync(`${out}/${name}.js`, `Object.assign(window.IMG ||= {}, ${JSON.stringify(o)});`); };
await pack('pack1', small, 620, 74);
await pack('pack2', big.slice(0, 50), 1300, 76); await pack('pack3', big.slice(50), 1300, 76);
for (const f of ['style.css', 'art.js', 'config.js', 'app.js', 'works.json']) fs.copyFileSync('public/' + f, `${out}/${f}`);
fs.writeFileSync(`${out}/index.html`, fs.readFileSync('public/index.html', 'utf8').replace('<html lang="uk">', '<html lang="uk" data-preview>')
  .replace(/<script src="app.js[^"]*"><\/script>/, '<script src="pack1.js"></script>\n<script src="app.js"></script>\n<script src="pack2.js" async></script>\n<script src="pack3.js" async></script>'));
