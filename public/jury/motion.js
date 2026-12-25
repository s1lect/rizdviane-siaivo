// Рух у галереї: переходи між залами, нахил рам, пил у світлі, лічильники, золото на церемонії
const FX = (() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), fine = matchMedia('(hover:hover) and (pointer:fine)'), root = document.documentElement;
  const wait = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms));

  // ---- переходи: before() позначає старі елементи, draw() малює нову сторінку, after() позначає нові
  let live = 0;
  async function go(type, draw, before, after) {
    if (calm.matches || !document.startViewTransition || document.hidden) { draw(); after?.(); clean(); return; }
    const me = ++live; clean(); before?.(); root.dataset.vt = type;
    const t = document.startViewTransition(async () => { clean(); draw(); after?.(); await Promise.race([Promise.all([...document.querySelectorAll('[data-vtn] img')].map(i => i.decode?.().catch(() => { }))), new Promise(r => setTimeout(r, 120))]); });
    t.ready.catch(() => { }); try { await t.finished; } catch { } if (me === live) { clean(); delete root.dataset.vt; }
  }
  const name = (e, n) => { if (e) { e.style.viewTransitionName = n; e.dataset.vtn = ''; } };
  const clean = () => document.querySelectorAll('[data-vtn]').forEach(e => { e.style.viewTransitionName = ''; delete e.dataset.vtn; });
  // Прямокутник арки, крізь яку «заходить» камера
  function portal(e) { const r = e.getBoundingClientRect(), s = (k, v) => root.style.setProperty(k, v + 'px'); s('--pt', Math.max(0, r.top)); s('--pl', r.left); s('--pr', innerWidth - r.right); s('--pb', Math.max(0, innerHeight - r.bottom)); s('--pw', r.width / 2); s('--px', r.left + r.width / 2); s('--py', r.top + r.height * .55); }

  // ---- рама нахиляється за вказівником, по золоту біжить відблиск
  let hot = null, raf = 0, ev;
  document.addEventListener('pointermove', e => {
    if (!fine.matches || calm.matches) return; ev = e; if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; const f = ev.target.closest?.('.tilt'); if (hot && hot !== f) { hot.style.cssText = hot.dataset.css || ''; hot.classList.remove('hot'); } hot = f; if (!f) return; if (!f.classList.contains('hot')) { f.dataset.css = f.style.cssText; f.classList.add('hot'); } const r = f.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height, k = Math.min(9, 1500 / r.width); f.style.setProperty('--ry', ((x - .5) * k).toFixed(2) + 'deg'); f.style.setProperty('--rx', ((.5 - y) * k).toFixed(2) + 'deg'); f.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); f.style.setProperty('--gy', (y * 100).toFixed(1) + '%'); });
  }, { passive: true });

  // ---- число докручується до нового значення
  function count(e, to) { const from = +e.dataset.v || 0; e.dataset.v = to; if (calm.matches || from === to) { e.textContent = to; return; } const t0 = performance.now(), d = 520; const f = t => { if (+e.dataset.v !== to) return; const p = Math.min(1, (t - t0) / d), q = 1 - (1 - p) ** 4; e.textContent = Math.round(from + (to - from) * q); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }

  // ---- частинки: пил у промені лампи або сусальне золото
  function field(cv, kind) {
    if (calm.matches) return { stop() { } }; const g = cv.getContext('2d'); let w, h, on = true, last = 0, P = []; const gold = kind === 'gold';
    const size = () => { const d = Math.min(devicePixelRatio || 1, 1.5); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); };
    const born = i => gold ? { x: Math.random() * w, y: -20 - Math.random() * h * .7, v: 60 + Math.random() * 110, s: 5 + Math.random() * 9, a: Math.random() * 6, r: 1 + Math.random() * 3, c: ['#f6e2a4', '#e0bf66', '#c2983c', '#fff3c8'][i % 4] } : { x: w * (.1 + Math.random() * .8), y: Math.random() * h, v: 3 + Math.random() * 7, s: .7 + Math.random() * 1.5, a: Math.random() * 6 };
    size(); P = Array.from({ length: gold ? (w < 700 ? 60 : 130) : (w < 700 ? 16 : 34) }, (_, i) => born(i));
    const tick = t => {
      if (!on) return; requestAnimationFrame(tick); if (t - last < 22) return; const dt = Math.min(50, t - last) / 1000; last = t; if (cv.clientWidth !== w || cv.clientHeight !== h) size(); g.clearRect(0, 0, w, h); let seen = 0;
      for (const p of P) {
        if (gold) { p.y += p.v * dt; p.a += p.r * dt; p.x += Math.sin(p.a) * 26 * dt; if (p.y > h + 20) continue; seen++; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, Math.cos(p.a * 1.7)); g.globalAlpha = Math.min(1, (h - p.y) / 120); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .8); g.restore(); }
        else { p.y -= p.v * dt; p.x += Math.sin(t / 2600 + p.a) * 5 * dt; if (p.y < -5) p.y = h + 5; g.globalAlpha = .1 + .26 * (1 + Math.sin(t / 1300 + p.a)) / 2; g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(p.x, p.y, p.s, 0, 7); g.fill(); }
      }
      if (gold && !seen) stop();
    };
    const stop = () => { on = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); }; requestAnimationFrame(tick);
    return { stop };
  }
  // Літери з'являються одна за одною; для читача з екрана лишається звичайний текст
  const letters = (s, e = x => x) => calm.matches ? e(s) : `<span class="vh">${e(s)}</span><span aria-hidden="true">${s.split(' ').map((w, k, A) => { const n = A.slice(0, k).join('').length; return `<span class="wd">${[...w].map((c, i) => `<i style="--i:${n + i}">${e(c)}</i>`).join('')}</span>`; }).join(' ')}</span>`;
  return { go, name, portal, count, field, letters, wait, calm };
})();
