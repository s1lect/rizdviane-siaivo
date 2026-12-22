// Усі ілюстрації сторінки: зірка, засніжене село, ялинка, сніг
const ART = (() => {
  const pol = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [+(r * Math.cos(a)).toFixed(1), +(r * Math.sin(a)).toFixed(1)]; };
  const starPoints = (R, r) => Array.from({ length: 16 }, (_, i) => pol(i % 2 ? r : R, i * 22.5).join()).join(' ');
  const icon = `<svg viewBox="-12 -12 24 24" aria-hidden="true"><polygon points="${starPoints(11, 5.6)}"/></svg>`;

  function star(node, ids, src) {
    const R = 300, r = R / (2 * Math.cos(Math.PI / 8));
    let defs = '', back = '', rays = '', pom = '';
    for (let i = 0; i < 8; i++) {
      const t = i * 45, pts = [[0, 0], pol(r, t - 22.5), pol(R, t), pol(r, t + 22.5)], p = pts.map(q => q.join()).join(' ');
      const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
      defs += `<clipPath id="r${i}"><polygon points="${p}"/></clipPath>`;
      const b = t + 22.5, tip = pol(272, b), lit = b < 45 || b > 225; // світло згори ліворуч
      back += `<polygon points="0,0 ${pol(r * .98, b - 22.5)} ${tip}" fill="${lit ? '#ffd43b' : '#f0b022'}"/><polygon points="0,0 ${pol(r * .98, b + 22.5)} ${tip}" fill="${lit ? '#f0b022' : '#d8901a'}"/>`;
      const [bx, by] = pol(280, b);
      pom += `<circle cx="${bx}" cy="${by}" r="15" fill="#c81f33"/><circle cx="${bx - 4}" cy="${by - 5}" r="5" fill="#ee5a63"/>`;
      rays += `<g class="ray" data-id="${ids[i]}"><image href="${src(ids[i], 1, true)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#r${i})"/><polygon points="${p}" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/></g>`;
    }
    node.innerHTML = `<defs>${defs}</defs>
      <g class="pole"><path d="M-9 120h18v560h-18z" fill="#f4e3bd"/><path d="M2 120h7v560H2z" fill="#d6b67c"/>
      <path d="M-6 250C-60 320-20 370-78 452l30-6 16 22C10 380-30 330 6 262z" fill="#c81f33"/>
      <path d="M4 250C70 310 30 370 96 440l-32 0-12 26C0 390 34 330-6 262z" fill="#ffd43b"/>
      <path d="M-2 250C-16 330 26 370-8 460l22-12 20 14C54 370 14 320 8 256z" fill="#5fa8ea"/></g>
      <g class="spin">${back}${pom}${rays}<circle r="50" fill="#fff"/><circle r="42" fill="#c81f33"/><polygon points="${starPoints(36, 17)}" fill="#ffd43b"/></g>`;
  }

  /* ---------- Село ---------- */
  const fir = (x, y, s, c1, c2, snow = '#fff') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6-14H6V4H-6z" fill="#6b3b2a"/>` +
    [[-10, 46], [-46, 38], [-78, 28]].map(([b, w]) => `<path d="M0 ${b - 52}L${w} ${b}Q${w * .5} ${b - 9} 0 ${b}Q${-w * .5} ${b - 9} ${-w} ${b}z" fill="${c1}"/><path d="M0 ${b - 52}L${w} ${b}Q${w * .5} ${b - 9} 0 ${b}z" fill="${c2}"/><path d="M0 ${b - 52}L${w * .42} ${b - 30}Q${w * .2} ${b - 34} 3 ${b - 27}Q${-w * .2} ${b - 35} ${-w * .42} ${b - 30}z" fill="${snow}"/>`).join('') + '</g>';
  const win = (x, y, w = 24) => `<rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${w + 8}" fill="#c81f33"/><rect class="glow" x="${x}" y="${y}" width="${w}" height="${w}" fill="#ffd43b"/><path d="M${x + w / 2} ${y}v${w}M${x} ${y + w / 2}h${w}" stroke="#c81f33" stroke-width="3"/>`;
  const khata = (x, y, s, smoke) => `<g transform="translate(${x} ${y}) scale(${s})">${smoke ? '<path class="smoke" d="M42-128c-16-18 14-26 2-46s18-28 8-50" fill="none" stroke="#c9d9fb" stroke-width="9" stroke-linecap="round" opacity=".75"/>' : ''}
    <path d="M32-126h22v40H32z" fill="#e8effe"/><path d="M28-132h30v10H28z" fill="#fff"/>
    <path d="M-78-62H78V0H-78z" fill="#fff"/><path d="M34-62h44V0H34z" fill="#cddcfa"/>
    <path d="M-78-9H34V0H-78z" fill="#2c56cf"/><path d="M34-9h44V0H34z" fill="#2347b4"/>
    <path d="M-100-54C-84-96-62-118-46-122H46c16 4 38 26 54 68q-14 10-26 0-12 10-25 0-12 10-25 0-12 10-24 0-12 10-25 0-12 10-25 0-12 10-24 0-12 10-26 0z" fill="#fff"/>
    <path d="M46-122c16 4 38 26 54 68q-14 10-26 0-12 10-25 0-7 6-14 5 7-42 11-73z" fill="#b9cef8"/>
    ${win(-60, -46)}${win(46, -44, 20)}<path d="M-16-50H12V0H-16z" fill="#c81f33"/><path d="M-10-44H6v16H-10z" fill="#ffd43b"/></g>`;
  const church = (x, y, s) => { const dome = (cx, b, w) => `<path d="M${cx - w * .7} ${b}h${w * 1.4}v${w * .8}h${-w * 1.4}z" fill="#f2f6ff"/><path d="M${cx} ${b - w * 2.1}C${cx + w * .2} ${b - w * 1.4} ${cx + w * 1.15} ${b - w * 1.1} ${cx + w * .75} ${b}H${cx - w * .75}C${cx - w * 1.15} ${b - w * 1.1} ${cx - w * .2} ${b - w * 1.4} ${cx} ${b - w * 2.1}z" fill="#ffd43b"/><path d="M${cx} ${b - w * 2.1}C${cx + w * .2} ${b - w * 1.4} ${cx + w * 1.15} ${b - w * 1.1} ${cx + w * .75} ${b}H${cx + w * .1}C${cx + w * .5} ${b - w} ${cx + w * .1} ${b - w * 1.5} ${cx} ${b - w * 2.1}z" fill="#e39f1b"/><path d="M${cx} ${b - w * 2.1}v${-w * .75}M${cx - w * .24} ${b - w * 2.5}h${w * .48}" stroke="#ffd43b" stroke-width="3.4"/>`;
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-70-70H70V0H-70z" fill="#fff"/><path d="M26-70h44V0H26z" fill="#cddcfa"/><path d="M-30-104h60V0h-60z" fill="#f2f6ff"/><path d="M8-104h22V0H8z" fill="#c3d5fa"/>${dome(-50, -86, 19)}${dome(50, -86, 19)}${dome(0, -126, 28)}<path class="glow" d="M-11 0v-32a11 13 0 0 1 22 0V0z" fill="#ffd43b"/><path class="glow" d="M-56-26v-20a7 8 0 0 1 14 0v20zM42-26v-20a7 8 0 0 1 14 0v20zM-7-62v-18a7 8 0 0 1 14 0v18z" fill="#ffd43b"/></g>`; };

  function scene(node) {
    const row = (list, a, b, snow) => list.map(([x, y, s]) => fir(x, y, s, a, b, snow)).join('');
    let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    const far = Array.from({ length: 34 }, (_, i) => [i * 49 + rnd() * 24, 214 + 26 * Math.sin(i / 3.4) + rnd() * 10, .34 + rnd() * .2]);
    node.innerHTML = `<svg viewBox="0 0 1600 440" preserveAspectRatio="xMidYMax slice">
      <path d="M0 232C200 176 380 238 590 214S980 168 1190 214s300 6 410-14V440H0z" fill="#3a5fd0"/>
      ${row(far, '#2a49ad', '#223d97', '#7ea0ee')}
      <path d="M0 268C240 214 420 288 700 252S1180 236 1600 262V440H0z" fill="#6f97ec"/>
      ${church(742, 262, .82)}${khata(560, 282, .5)}${khata(940, 262, .48, 1)}${khata(428, 278, .42)}
      ${row([[646, 266, .62], [850, 262, .7], [880, 268, .5], [488, 280, .5], [1010, 262, .6], [300, 266, .6], [262, 270, .75], [1490, 262, .8], [1540, 268, .6]], '#1f6a55', '#17513f')}
      <path d="M0 330C260 268 520 306 800 322S1290 282 1600 318V440H0z" fill="#b6cdf9"/>
      ${khata(640, 338, .74, 1)}${khata(236, 326, .72)}
      ${row([[516, 326, .9], [740, 338, .8], [340, 318, .8], [112, 330, 1.05], [60, 340, .8], [1440, 324, 1.05], [1510, 334, .85]], '#1d7a5b', '#145a43')}
      <path d="M0 398C220 352 460 366 760 388S1290 378 1600 376V440H0z" fill="#fff"/>
      <path d="M660 392c40-22 20-34-10-50h16c40 16 58 32 22 52z" fill="#dbe6fd"/>
      ${khata(878, 398, .98, 1)}
      ${row([[1010, 398, 1.15], [24, 418, 1.7], [-20, 430, 1.5], [1586, 420, 1.8]], '#178a63', '#0f6247')}
    </svg>`;
  }

  /* ---------- Ялинка рейтингу, система координат 100 × 112 ---------- */
  function tree(node) {
    const tiers = [[8, 21, 42], [25, 31, 62], [44, 40, 83], [64, 47, 102]].reverse();
    const edge = (w, b, n) => { let d = ''; const st = 2 * w / n; for (let i = 0; i < n; i++) { const x = 50 + w - i * st; d += `Q${(x - st / 2).toFixed(1)} ${(b + 4.2).toFixed(1)} ${(x - st).toFixed(1)} ${b - (i === n - 1 ? 0 : .6)}`; } return d; };
    const bulbs = [['M31 33Q50 45 68 31', 7], ['M23 53Q48 67 77 51', 10], ['M15 74Q48 89 86 71', 13], ['M10 95Q50 106 91 93', 14]];
    const cols = ['#ffd43b', '#ff6b6b', '#8fd0ff', '#fff'];
    let lights = '', k = 0;
    for (const [d, n] of bulbs) {
      const [x0, y0, cx, cy, x1, y1] = d.match(/[\d.]+/g).map(Number);
      lights += `<path d="${d}" fill="none" stroke="#0b3d2d" stroke-width=".5"/>`;
      for (let i = 0; i <= n; i++) { const t = i / n, x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1, y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1; lights += `<circle class="b${k % 3}" cx="${x.toFixed(1)}" cy="${(y + .8).toFixed(1)}" r="1.05" fill="${cols[k++ % 4]}"/>`; }
    }
    node.innerHTML = `<svg viewBox="0 0 100 116">
      <ellipse cx="50" cy="111" rx="49" ry="5" fill="#dfe9ff"/><path d="M44 98h12v12H44z" fill="#7a4330"/><path d="M51 98h5v12h-5z" fill="#5c3122"/>
      ${tiers.map(([t, w, b], i) => `<path d="M50 ${t}Q${50 + w * .42} ${t + (b - t) * .72} ${50 + w} ${b}${edge(w, b, 9 - i)}Q${50 - w * .42} ${t + (b - t) * .72} 50 ${t}z" fill="${['#0f6b4c', '#127a56', '#158a61', '#199a6d'][i]}"/><path d="M50 ${t}Q${50 + w * .42} ${t + (b - t) * .72} ${50 + w} ${b}Q${50 + w * .6} ${b + 5} ${50 + w * .3} ${b}Q${50 + w * .22} ${t + (b - t) * .6} 50 ${t}z" fill="#0a4a36" opacity=".34"/>`).join('')}
      ${lights}
      <path d="M12 100h15v11H12z" fill="#c81f33"/><path d="M18 100h3.4v11H18z" fill="#ffd43b"/><path d="M19.700 100c-6-6-8 0 0 0 8 0 6-6 0 0z" fill="#ffd43b"/>
      <path d="M74 102h13v9H74z" fill="#2c56cf"/><path d="M79 102h3v9h-3z" fill="#fff"/><path d="M80.500 102c-5-5-7 0 0 0 7 0 5-5 0 0z" fill="#fff"/>
    </svg>`;
  }

  /* ---------- Сніг ---------- */
  function snow(cv) {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const g = cv.getContext('2d'); let w, h, fl = [], on = true, last = 0;
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); fl = Array.from({ length: Math.min(120, Math.round(w * h / 8500)) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() ** 2 * 3.2, p: Math.random() * 6 })); };
    const draw = t => {
      if (!on) return; requestAnimationFrame(draw); if (t - last < 30) return; const dt = Math.min(60, t - last) / 1000; last = t;
      g.clearRect(0, 0, w, h); g.fillStyle = '#fff';
      for (const f of fl) { f.y += (14 + f.r * 14) * dt; f.x += Math.sin(t / 1600 + f.p) * 10 * dt; if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; } g.globalAlpha = .35 + f.r * .15; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill(); }
    };
    size(); addEventListener('resize', size);
    new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(draw); }).observe(cv);
    requestAnimationFrame(draw);
  }

  function burst(from) {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const b = from.getBoundingClientRect(), host = from.closest('dialog') || document.body, cols = ['#ffd43b', '#c81f33', '#fff', '#5fa8ea'];
    for (let i = 0; i < 18; i++) {
      const s = document.createElement('i'), a = Math.PI * 2 * i / 18, d = 70 + Math.random() * 90, z = 12 + Math.random() * 16;
      s.className = 'spark'; s.innerHTML = icon; s.style.cssText = `left:${b.left + b.width / 2}px;top:${b.top + b.height / 2}px;width:${z}px;height:${z}px;fill:${cols[i % 4]}`; host.append(s);
      s.animate([{ transform: 'translate(-50%,-50%) scale(.2)' }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 40}px) rotate(200deg) scale(1)`, opacity: 1, offset: .6 }, { transform: `translate(${Math.cos(a) * d * 1.15}px,${Math.sin(a) * d + 40}px) rotate(320deg) scale(.4)`, opacity: 0 }], { duration: 1100, easing: 'cubic-bezier(.15,.8,.4,1)' }).onfinish = () => s.remove();
    }
  }
  return { icon, star, scene, tree, snow, burst };
})();
