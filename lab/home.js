// Lab home: the pieces laid out on an endless (wrapping) table you drag around, one pile per kind of piece,
// the LAB card in the middle. A minimap shows where you are; the kind chips and ⌘K search fly the camera.
// A list view does the same job as rows on sanded paper. The canvas and the list each remember their
// own kind and place. Leaving the table shrinks it in place and scatters the pieces outwards. The table's dots answer the pointer.
// Drag, or scroll with a trackpad or wheel, to move about; pinch or ⌘/Ctrl + scroll to zoom; arrow keys pan.
import gsap from 'gsap';
import { ARTICLES, KINDS, kindOf, formatLabDate } from './articles.ts';
import { arrow } from '../shared/keys.js';

const root = document.documentElement;
const host = document.getElementById('lab-home');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover: none)').matches;
const mac = /Mac|iPhone|iPad/.test(navigator.platform);

// ---------- Small helpers ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const bi = (en, zh) => `<span data-l="en" lang="en">${en}</span><span data-l="zh" lang="zh-CN">${zh}</span>`;
const pad = (n) => String(n).padStart(2, '0');
const mod = (a, n) => ((a % n) + n) % n;
const lang = () => (root.dataset.lang === 'zh' ? 'zh' : 'en');
const kindName = (c) => bi(c.en, c.zh);
const title = (a) => bi(esc(a.en), esc(a.zh));
const mins = (a) => bi(`${a.min.en} min`, `${a.min.zh} min`);

// The round cover, same markup as components/LabDish.tsx (styles in dish.css)
const RUNS = ['11011', '11111', '01110', '10101'];
const MIC = '<b class="dish__mic"><svg viewBox="0 0 24 24"><rect x="8.5" y="3" width="7" height="11.5" rx="3.5"/></svg><svg viewBox="0 0 24 24"><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg></b>';
const cover = (a, cls) => {
  let inner;
  if (a.face === 'eyes') inner = '<span class="dish__eyes"><i></i><i></i></span>';
  else if (a.face === 'wave') inner = `<span class="dish__wave">${'<i></i>'.repeat(7)}</span>`;
  else if (a.face === 'wave-mic') inner = `<span class="dish__wave dish__wave--mic"><i></i><i></i><i></i>${MIC}<i></i><i></i><i></i></span>`;
  else if (a.face === 'runs') inner = `<span class="dish__runs">${RUNS.flatMap((row) => [...row].map((v, c) => `<i class="${v === '1' ? (row === '11111' ? 'is-all' : 'is-ok') : ''}" style="--c:${c}"></i>`)).join('')}</span>`;
  else if (a.face === 'claude') inner = '<span class="dish__spark"></span>';
  else if (a.face === 'typing') inner = '<span class="dish__typing"><i></i><i></i><i></i></span>';
  else if (a.face === 'feed') inner = `<span class="dish__feed"><b><span><i class="is-c"></i><i class="is-v"></i><i class="is-c"></i></span></b></span>`;
  else if (a.logo) inner = `<span class="dish__logo"><i style="--art:url(${a.logo})"></i></span>`;
  else inner = `<span class="dish__art"><span class="dish__ink" style="--art:url(${a.cover}.svg)"></span><span class="dish__accent" style="--art:url(${a.cover}-accent.svg)"></span></span>`;
  return `<span class="dish ${cls}" aria-hidden="true">${inner}</span>`;
};

// ---------- Language (lab.js only binds switches that exist before it runs; these are drawn here) ----------
const langListeners = new Set();
const setLang = (l) => {
  root.classList.add('lang-swapped');
  root.dataset.lang = l;
  root.lang = l === 'zh' ? 'zh-CN' : 'en';
  try { localStorage.labLang = l; } catch { /* private mode */ }
  const url = new URL(location.href);
  if (l === 'en') url.searchParams.delete('lang'); else url.searchParams.set('lang', l);
  history.replaceState(null, '', url);
  const t = root.dataset[l === 'zh' ? 'titleZh' : 'titleEn'];
  if (t) document.title = t;
  langListeners.forEach((f) => f(l));
};

if (host) {
  const groups = KINDS.map((c) => ({ c, items: ARTICLES.filter((a) => a.kind === c.key) }));

  const card = (a) => `
    <a class="dc-card dish-link" href="${a.href}" data-slug="${a.slug}" draggable="false">
      ${cover(a, 'dc-dish')}
      <span class="dc-meta"><span>${a.no}</span><span>${formatLabDate(a.date)}</span><span>${mins(a)}</span></span>
      <span class="dc-name">${esc(a.name)}</span>
      <span class="dc-title">${title(a)}</span>
    </a>`;

  host.innerHTML = `
    <section class="dc">
      <div class="dc-view" aria-label="${lang() === 'zh' ? '画布上的文章' : 'Pieces on a canvas'}">
        <canvas class="dc-bg" aria-hidden="true"></canvas>
        <div class="dc-world">
          <div class="dc-item dc-cover">
            <div class="dc-cover__box">
              <h1>LAB</h1>
              <p>${bi('Tests and experiments, written up with the data. Drag to look around.', '做过的测评和实验，连数据一起写下来。拖动看看。')}</p>
              <span class="dc-cover__n">${pad(ARTICLES.length)} ${bi('pieces', '篇')} · ${KINDS.length} ${bi(KINDS.length === 1 ? 'pile' : 'piles', '堆')}</span>
            </div>
          </div>
          ${groups.map((g) => `
            <div class="dc-item dc-label" data-cat="${g.c.key}"><div class="dc-label__in"><span class="dc-hand">${g.c.en}</span><span class="dc-label__zh">${g.c.zh}</span><sup>${pad(g.items.length)}</sup></div></div>
            ${g.items.map((a) => `<div class="dc-item dc-slot" data-cat="${a.kind}">${card(a)}</div>`).join('')}`).join('')}
        </div>
      </div>
      <div class="dc-hud dc-hud--top">
        <div class="dc-pod dc-pod--left">
          <button type="button" class="dc-pod__dot" aria-label="${lang() === 'zh' ? '分类' : 'Kinds'}">${groups.map(() => '<i></i>').join('')}</button>
          <div class="dc-pod__bar dc-chips" role="group" aria-label="Kinds">
            ${groups.map((g) => `<button type="button" data-cat="${g.c.key}"><span>${kindName(g.c)}</span><sup>${pad(g.items.length)}</sup></button>`).join('')}
          </div>
        </div>
        <div class="dc-pod dc-pod--right">
          <div class="dc-pod__bar dc-tools">
            <button type="button" class="dc-search-btn" data-search><span>${bi('Search', '搜索')}</span><kbd>${mac ? '⌘' : 'Ctrl'} K</kbd></button>
            <div class="dc-mode" role="group" aria-label="View"><button type="button" class="is-on" data-mode="canvas">${bi('Canvas', '画布')}</button><button type="button" data-mode="list">${bi('List', '列表')}</button></div>
            <button type="button" class="dc-lang" data-lang-switch aria-label="EN / 中文"><span data-l="en">EN</span><span data-l="zh">中</span></button>
          </div>
          <button type="button" class="dc-pod__dot dc-pod__dot--more" aria-label="${lang() === 'zh' ? '搜索、视图、语言' : 'Search, view, language'}"><i></i><i></i><i></i></button>
        </div>
      </div>
      <div class="dc-hud dc-map" aria-hidden="true"><div class="dc-map__in"></div><b class="dc-map__view"></b></div>
      <p class="dc-hint">${touch ? bi('Drag to wander', '拖动来逛') : bi(`Drag or scroll to wander · pinch or ${mac ? '⌘' : 'Ctrl'} + scroll to zoom`, `拖动或双指滑动来逛 · 双指捏合或 ${mac ? '⌘' : 'Ctrl'} + 滚轮缩放`)}</p>
      <div class="dc-list" hidden>
        <div class="dc-board">
          ${groups.map((g) => `<section data-cat="${g.c.key}"><h2><span class="dc-hand">${g.c.en}</span> <span>${g.c.zh}</span> <sup>${pad(g.items.length)}</sup></h2>
            <ul>${g.items.map((a) => `<li><a class="dc-row dish-link" href="${a.href}"><span class="dc-row__no">${a.no}</span><span class="dc-row__name">${esc(a.name)}</span>${cover(a, 'dc-row__dish')}<span class="dc-row__title">${title(a)}</span><span class="dc-row__min">${mins(a)}</span><span class="dc-row__date">${formatLabDate(a.date)}</span></a></li>`).join('')}</ul></section>`).join('')}
        </div>
      </div>
      <div class="dc-palette" hidden role="dialog" aria-label="Search pieces">
        <div class="dc-palette__box">
          <input type="text" spellcheck="false" autocomplete="off">
          <ul></ul>
          <p><kbd>↑</kbd><kbd>↓</kbd> ${bi('choose', '选择')} <kbd>↵</kbd> ${bi('fly there', '飞过去')} <kbd>esc</kbd> ${bi('close', '关闭')}</p>
        </div>
      </div>
    </section>`;

  const sec = host.querySelector('.dc');
  const view = host.querySelector('.dc-view');
  const world = host.querySelector('.dc-world');
  const items = [...host.querySelectorAll('.dc-item')];
  const inner = (el) => el.firstElementChild; // what the entrance and exit move (the item itself is placed every frame)

  host.querySelectorAll('[data-lang-switch]').forEach((b) => b.addEventListener('click', () => setLang(lang() === 'zh' ? 'en' : 'zh')));

  // ---------- World layout ----------
  // Piles round the cover in a world that wraps both ways. The wrap margin is wider than the widest item,
  // so nothing pops at the edges; zoom stays ≥ ZMIN; the world is bigger than the widest view plus margins.
  const M = 560, ZMIN = 0.7;
  let VW = 0, VH = 0, WW = 2000, WH = 1600;
  const rand = (s) => { const x = Math.sin(s * 91.7) * 43758.5; return x - Math.floor(x); };
  // Where the piles go, by how many there are: either side, a triangle, the four corners
  const DIRS = { 1: [[0, 1.25]], 2: [[-1.15, 0], [1.15, 0]], 3: [[-1, -1], [1, -1], [0, 1.2]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]] };
  const place = () => {
    const r = view.getBoundingClientRect(); VW = r.width; VH = r.height;
    WW = Math.max(2000, VW / ZMIN + 2 * M + 40); WH = Math.max(1700, VH / ZMIN + 2 * M + 40);
    const dirs = DIRS[groups.length] || DIRS[4];
    groups.forEach((g, gi) => {
      const d = dirs[gi % dirs.length];
      let cx = 210 + d[0] * Math.max(700, VW * 0.42) - 140, cy = 140 + d[1] * Math.max(520, VH * 0.52) - 120;
      if (groups.length === 2) {
        // Two piles: mirror each other either side of the cover, three quarters on screen, tops level below the bars
        const n = items.filter((el) => el.classList.contains('dc-slot') && el.dataset.cat === g.c.key).length;
        const pileW = n > 1 ? 516 : 236;
        const gap = Math.min(260, Math.max(48, VW / 2 - 210 - pileW * 0.75));
        cx = (d[0] < 0 ? -gap - pileW : 420 + gap) + 250;
        cy = items[0].offsetHeight / 2 + 60;
      }
      const label = items.find((el) => el.classList.contains('dc-label') && el.dataset.cat === g.c.key);
      label.dataset.x = cx - 250; label.dataset.y = cy - 250;
      const slots = items.filter((el) => el.classList.contains('dc-slot') && el.dataset.cat === g.c.key);
      slots.forEach((el, i) => {
        const col = i % 2, row = Math.floor(i / 2);
        el.dataset.x = cx - 250 + col * 280 + (rand(gi * 10 + i) - 0.5) * 60 + (row % 2) * 40;
        el.dataset.y = cy - 150 + row * 300 + (rand(gi * 10 + i + 5) - 0.5) * 50;
        el.style.setProperty('--rot', `${((rand(gi * 7 + i) - 0.5) * 5).toFixed(2)}deg`);
      });
    });
    items.forEach((el) => { el._x = +(el.dataset.x || 0); el._y = +(el.dataset.y || 0); el._w = el.offsetWidth; el._h = el.offsetHeight; });
    buildMap();
    sizeBg();
  };

  // ---------- Camera ----------
  const cam = { x: 0, y: 0, z: 1, vx: 0, vy: 0 };
  let aim = null; // where the entrance is taking the camera, while it does: the place to keep if the reader leaves mid-way
  const camHome = () => { const c = aim || cam; return { x: c.x, y: c.y, z: Math.abs(c.z - 1) < 0.02 ? 1 : c.z }; };
  let dragging = false, moved = 0, lean = 0, flying = false, mode = 'canvas', leaving = false;
  const dpr = () => Math.min(2, devicePixelRatio || 1);
  const snap = (v) => Math.round(v * dpr()) / dpr(); // whole device pixels: text and covers stay sharp
  // While the table is left, nothing wraps: each piece is held in the copy of the world nearest the middle. The exit
  // zooms out, which moves the wrap line, and a piece waiting past one edge would jump to the other and fly inwards.
  let held = false;
  const hold = () => {
    const near = (v, n) => mod(v + n / 2, n) - n / 2;
    items.forEach((el) => {
      el._hx = near(el._x + el._w / 2 - cam.x, WW) - el._w / 2; // from the middle of the screen, world px
      el._hy = near(el._y + el._h / 2 - cam.y, WH) - el._h / 2;
    });
    held = true;
  };
  const render = () => {
    const hw = VW / (2 * cam.z), hh = VH / (2 * cam.z);
    const left = VW / 2 - hw, top = VH / 2 - hh;
    world.style.transform = cam.z === 1 ? 'none' : `scale(${cam.z})`;
    items.forEach((el) => {
      const sx = snap(held ? el._hx + VW / 2 : mod(el._x - cam.x + hw + M, WW) - M + left);
      const sy = snap(held ? el._hy + VH / 2 : mod(el._y - cam.y + hh + M, WH) - M + top);
      if (sx !== el._sx || sy !== el._sy) { el.style.transform = `translate(${sx}px, ${sy}px)`; el._sx = sx; el._sy = sy; }
    });
    world.style.setProperty('--lean', `${lean.toFixed(2)}deg`);
    mapView();
  };

  // ---------- Background: dots drawn in world space, so they travel with the table; the pointer pushes them ----------
  const bg = host.querySelector('.dc-bg');
  const g2 = bg.getContext('2d');
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, on: false };
  function sizeBg() {
    const d = dpr();
    bg.width = Math.round(VW * d); bg.height = Math.round(VH * d);
    g2.setTransform(d, 0, 0, d, 0, 0);
  }
  const toWorld = (sx, sy) => [cam.x + (sx - VW / 2) / cam.z, cam.y + (sy - VH / 2) / cam.z];
  const S = 28; // dot spacing, world px
  const drawBg = () => {
    g2.clearRect(0, 0, VW, VH);
    const dark = root.classList.contains('dark');
    const ink = dark ? '236, 235, 230' : '20, 20, 19';
    const base = dark ? 0.2 : 0.17;
    const z = cam.z, s = S * z, R = 150;
    const [wx0, wy0] = toWorld(0, 0);
    const x0 = VW / 2 + (Math.floor(wx0 / S) * S - cam.x) * z, y0 = VH / 2 + (Math.floor(wy0 / S) * S - cam.y) * z;
    const calm = new Path2D(), lit = [];
    for (let y = y0; y < VH + s; y += s) {
      for (let x = x0; x < VW + s; x += s) {
        let px = x, py = y, k = 0;
        if (ptr.on) {
          const d = Math.hypot(x - ptr.sx, y - ptr.sy);
          if (d < R) { k = 1 - d / R; const f = (k * k * 14) / (d || 1); px += (x - ptr.sx) * f; py += (y - ptr.sy) * f; }
        }
        if (k > 0.02) lit.push(px, py, k);
        else { calm.moveTo(px + 1, py); calm.arc(px, py, 1, 0, Math.PI * 2); }
      }
    }
    g2.fillStyle = `rgba(${ink}, ${base})`;
    g2.fill(calm);
    for (let i = 0; i < lit.length; i += 3) {
      const k = lit[i + 2];
      g2.fillStyle = k > 0.55 ? `rgba(255, 77, 77, ${0.35 + k * 0.5})` : `rgba(${ink}, ${base + k * 0.5})`;
      g2.beginPath(); g2.arc(lit[i], lit[i + 1], 1 + k * 1.8, 0, Math.PI * 2); g2.fill();
    }
  };

  // ---------- Frame loop: only draws when something moved, so a still page costs nothing ----------
  let last = performance.now(), drawn = '', dirty = true;
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!document.hidden && mode === 'canvas') {
      if (!dragging && !flying) {
        cam.x += cam.vx * dt; cam.y += cam.vy * dt;
        const f = Math.exp(-3.2 * dt);
        cam.vx *= f; cam.vy *= f;
        if (Math.abs(cam.vx) < 2) cam.vx = 0;
        if (Math.abs(cam.vy) < 2) cam.vy = 0;
      }
      const want = Math.max(-5, Math.min(5, -cam.vx * 0.004));
      lean += (want - lean) * (1 - Math.exp(-8 * dt));
      if (Math.abs(lean) < 0.01) lean = 0;
      if (ptr.on) {
        ptr.sx += (ptr.x - ptr.sx) * 0.2; ptr.sy += (ptr.y - ptr.sy) * 0.2;
        if (Math.abs(ptr.x - ptr.sx) + Math.abs(ptr.y - ptr.sy) < 0.2) { ptr.sx = ptr.x; ptr.sy = ptr.y; }
      }
      const key = `${cam.x},${cam.y},${cam.z},${lean},${ptr.on && ptr.sx},${ptr.on && ptr.sy}`;
      if (dirty || key !== drawn) { drawn = key; dirty = false; render(); drawBg(); }
    }
    requestAnimationFrame(tick);
  };
  // Redraw on a theme switch (the dots change colour) and after a return to the tab
  new MutationObserver(() => { dirty = true; }).observe(root, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', () => { last = performance.now(); dirty = true; });

  // ---------- Drag ----------
  // The pointer is captured only once it has really moved: a capture from the first press would send the
  // click to the table instead of the card under it, and the card's link would never open.
  let px = 0, py = 0, pt = 0, pid = null;
  const stopFlight = () => { if (flying && !leaving && !switching) { gsap.killTweensOf(cam); flying = false; aim = null; } };
  view.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || leaving) return;
    stopFlight();
    dragging = true; moved = 0; px = e.clientX; py = e.clientY; pt = performance.now(); pid = e.pointerId;
    cam.vx = cam.vy = 0;
  });
  view.addEventListener('pointermove', (e) => {
    const r = view.getBoundingClientRect();
    ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top;
    if (!ptr.on) { ptr.on = true; ptr.sx = ptr.x; ptr.sy = ptr.y; }
    if (!dragging || flying) return;
    const now = performance.now(), dt = Math.max(1, now - pt);
    const dx = e.clientX - px, dy = e.clientY - py;
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 4 && pid !== null && !view.hasPointerCapture(pid)) { try { view.setPointerCapture(pid); } catch { /* pointer already gone */ } sec.classList.add('is-dragging'); }
    cam.x -= dx / cam.z; cam.y -= dy / cam.z;
    cam.vx = cam.vx * 0.6 + (-dx / cam.z / dt) * 1000 * 0.4;
    cam.vy = cam.vy * 0.6 + (-dy / cam.z / dt) * 1000 * 0.4;
    px = e.clientX; py = e.clientY; pt = now;
  });
  view.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' || !dragging) ptr.on = false; });
  const end = (e) => {
    if (e?.pointerType === 'touch') ptr.on = false;
    if (!dragging) return;
    dragging = false; pid = null; sec.classList.remove('is-dragging');
    if (performance.now() - pt > 80) cam.vx = cam.vy = 0;
    const cap = 2400; cam.vx = Math.max(-cap, Math.min(cap, cam.vx)); cam.vy = Math.max(-cap, Math.min(cap, cam.vy));
  };
  view.addEventListener('pointerup', end);
  view.addEventListener('pointercancel', end);
  addEventListener('blur', () => end());
  view.addEventListener('click', (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);

  // ---------- Scroll and zoom ----------
  // Two-finger scrolling (or a wheel) moves the table both ways, like dragging; shift turns a wheel sideways.
  // A pinch (the browser sends it as Ctrl + wheel) or ⌘/Ctrl + wheel zooms about the pointer.
  const zoomAt = (z, sx, sy) => {
    const [wx, wy] = toWorld(sx, sy);
    cam.z = Math.max(ZMIN, Math.min(1.35, z));
    if (Math.abs(cam.z - 1) < 0.015) cam.z = 1;
    cam.x = wx - (sx - VW / 2) / cam.z; cam.y = wy - (sy - VH / 2) / cam.z;
  };
  sec.addEventListener('wheel', (e) => {
    if (mode !== 'canvas' || !pal.hidden) return;
    e.preventDefault();
    if (leaving || switching) return;
    stopFlight();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? VH : 1;
    const r = view.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey) { zoomAt(cam.z * Math.exp(-e.deltaY * unit * 0.006), e.clientX - r.left, e.clientY - r.top); return; }
    let dx = e.deltaX * unit, dy = e.deltaY * unit;
    if (e.shiftKey && !dx) { dx = dy; dy = 0; }
    cam.vx = cam.vy = 0;
    cam.x += dx / cam.z; cam.y += dy / cam.z;
  }, { passive: false });
  // Safari reports a trackpad pinch as gesture events instead
  let gz = 1;
  sec.addEventListener('gesturestart', (e) => { if (mode !== 'canvas') return; e.preventDefault(); gz = cam.z; });
  sec.addEventListener('gesturechange', (e) => {
    if (mode !== 'canvas') return;
    e.preventDefault();
    if (leaving || switching) return;
    const r = view.getBoundingClientRect();
    zoomAt(gz * e.scale, e.clientX - r.left, e.clientY - r.top);
  });
  // Arrow keys or W A S D pan (when nothing that takes typing has focus)
  addEventListener('keydown', (e) => {
    if (mode !== 'canvas' || !pal.hidden || leaving || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, [contenteditable]')) return;
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[arrow(e)];
    if (!k) return;
    e.preventDefault();
    stopFlight();
    cam.vx = k[0] * 900; cam.vy = k[1] * 900;
  });
  // Tabbing to a card that is off screen flies to it. The browser would otherwise scroll the clipped view
  // itself to show it, which the table doesn't use: that scroll is put back.
  view.addEventListener('focusin', (e) => {
    view.scrollLeft = 0; view.scrollTop = 0;
    const c = e.target.closest('.dc-card');
    if (!c || mode !== 'canvas' || dragging) return;
    const r = c.getBoundingClientRect(), v = view.getBoundingClientRect();
    if (r.left < v.left + 40 || r.right > v.right - 40 || r.top < v.top + 150 || r.bottom > v.bottom - 40) flyToCard(c.dataset.slug, false);
  });
  view.addEventListener('scroll', () => { view.scrollLeft = 0; view.scrollTop = 0; });

  // ---------- Fly the camera ----------
  // The minimap shows the world as one tile, cover in the middle. A flight goes the way it looks there: from
  // where the camera is on the map straight to the target (bottom right to top left goes up and left), never
  // the shorter way round the wrap. Moving the camera by whole tiles first changes nothing on screen.
  const canon = (v, n) => mod(v + n / 2, n) - n / 2;
  const fly = (x, y, then) => {
    gsap.killTweensOf(cam); aim = null;
    cam.vx = cam.vy = 0;
    cam.x = canon(cam.x, WW); cam.y = canon(cam.y, WH);
    const tx = canon(x, WW), ty = canon(y, WH);
    if (still) { cam.x = tx; cam.y = ty; then?.(); return; }
    flying = true;
    const dist = Math.hypot(tx - cam.x, ty - cam.y);
    const z0 = cam.z;
    const tl = gsap.timeline({ onComplete: () => { flying = false; then?.(); } });
    tl.to(cam, { x: tx, y: ty, duration: Math.min(1.6, 0.8 + dist / 2200), ease: 'expo.inOut' }, 0);
    if (dist > 500) tl.to(cam, { z: Math.max(ZMIN, z0 * 0.76), duration: 0.6, ease: 'power2.inOut' }, 0).to(cam, { z: z0 < 0.9 ? 1 : z0, duration: 0.8, ease: 'expo.out' }, '>-0.05');
  };
  const flyToCard = (slug, flash = true) => {
    const slot = items.find((el) => el.querySelector(`[data-slug="${slug}"]`));
    if (!slot) return;
    fly(slot._x + slot._w / 2, slot._y + slot._h / 2, () => {
      if (!flash) return;
      const c = slot.firstElementChild;
      c.classList.remove('is-found'); void c.offsetWidth; c.classList.add('is-found');
    });
  };

  // ---------- Kinds: the canvas and the list each keep their own ----------
  const chosen = { canvas: null, list: null };
  let spyLock = 0;
  const chips = [...host.querySelectorAll('.dc-chips button')];
  const dots = [...host.querySelectorAll('.dc-pod--left .dc-pod__dot i')];
  const paintChips = () => {
    chips.forEach((x) => x.classList.toggle('is-on', x.dataset.cat === chosen[mode]));
    dots.forEach((d, i) => d.classList.toggle('is-on', groups[i].c.key === chosen[mode]));
  };
  const listSection = (key) => host.querySelector(`.dc-list section[data-cat="${key}"]`);
  chips.forEach((b) => b.addEventListener('click', () => {
    const key = b.dataset.cat;
    chosen[mode] = key;
    paintChips();
    if (mode === 'list') {
      spyLock = performance.now() + 5000;
      const y = listSection(key).getBoundingClientRect().top + scrollY - 150;
      scrollTo({ top: Math.max(0, y), behavior: still ? 'instant' : 'smooth' });
      return;
    }
    const label = items.find((el) => el.classList.contains('dc-label') && el.dataset.cat === key);
    fly(label._x + 250, label._y + 280);
  }));
  addEventListener('scrollend', () => { spyLock = 0; fold(); });

  // ---------- Minimap ----------
  const map = host.querySelector('.dc-map');
  const mapIn = map.querySelector('.dc-map__in');
  const mapV = map.querySelector('.dc-map__view');
  const MW = 150;
  function buildMap() {
    const MH = MW * (WH / WW);
    map.style.setProperty('--mw', `${MW}px`); map.style.setProperty('--mh', `${MH}px`);
    mapIn.innerHTML = items.map((el) => {
      const x = mod(el._x + WW / 2, WW) / WW * MW, y = mod(el._y + WH / 2, WH) / WH * MH;
      const k = el.classList.contains('dc-cover') ? 'c' : el.classList.contains('dc-label') ? 'l' : 's';
      return `<i class="is-${k}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px"></i>`;
    }).join('');
  }
  function mapView() {
    const MH = MW * (WH / WW);
    const w = (VW / cam.z) / WW * MW, h = (VH / cam.z) / WH * MH;
    const x = mod(cam.x + WW / 2, WW) / WW * MW - w / 2, y = mod(cam.y + WH / 2, WH) / WH * MH - h / 2;
    mapV.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    mapV.style.width = `${w.toFixed(1)}px`; mapV.style.height = `${h.toFixed(1)}px`;
  }
  map.addEventListener('click', (e) => {
    const r = mapIn.getBoundingClientRect();
    const MH = MW * (WH / WW);
    fly((e.clientX - r.left) / MW * WW - WW / 2, (e.clientY - r.top) / MH * WH - WH / 2);
  });

  // ---------- Search palette ----------
  const pal = host.querySelector('.dc-palette');
  const input = pal.querySelector('input');
  const results = pal.querySelector('ul');
  const placeholder = () => { input.placeholder = lang() === 'zh' ? '找一篇文章…' : 'Find a piece…'; };
  placeholder();
  langListeners.add(placeholder);
  let hits = [], hi = 0;
  const draw = () => {
    const q = input.value.trim().toLowerCase();
    hits = ARTICLES.filter((a) => !q || `${a.name} ${a.en} ${a.zh} ${kindOf(a).en} ${kindOf(a).zh}`.toLowerCase().includes(q)).slice(0, 8);
    hi = Math.min(hi, Math.max(0, hits.length - 1));
    results.innerHTML = hits.length ? hits.map((a, i) => `<li class="${i === hi ? 'is-on' : ''}" data-slug="${a.slug}"><span>${a.no}</span><b>${esc(a.name)}</b><em>${kindName(kindOf(a))}</em></li>`).join('')
      : `<li class="is-none">${bi('No piece matches', '没有匹配的文章')}</li>`;
  };
  // (reopening while it fades out keeps it open; closing puts focus back where it was)
  let hideT = 0, before = null;
  const open = () => {
    clearTimeout(hideT); before = document.activeElement;
    pods.forEach((p) => p.classList.remove('is-open'));
    pal.hidden = false; requestAnimationFrame(() => pal.classList.add('is-open')); input.value = ''; hi = 0; draw(); input.focus();
  };
  const close = () => {
    pal.classList.remove('is-open'); hideT = setTimeout(() => { pal.hidden = true; }, 250);
    if (before?.isConnected && before !== document.body) before.focus({ preventScroll: true });
  };
  const choose = (slug) => { close(); if (mode === 'list') setMode('canvas', () => flyToCard(slug)); else flyToCard(slug); };
  host.querySelector('[data-search]').addEventListener('click', open);
  addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!leaving) pal.hidden ? open() : close(); }
  });
  input.addEventListener('input', () => { hi = 0; draw(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hits.length - 1, hi + 1); draw(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); hi = Math.max(0, hi - 1); draw(); }
    if (e.key === 'Enter' && hits[hi]) choose(hits[hi].slug);
    if (e.key === 'Escape') close();
  });
  results.addEventListener('click', (e) => { const li = e.target.closest('li[data-slug]'); if (li) choose(li.dataset.slug); });
  pal.addEventListener('click', (e) => { if (e.target === pal) close(); });

  // ---------- Entrance and exit (the canvas exit shrinks in place and scatters outwards; the list exit plays its entrance backwards) ----------
  // The two bars slide in from off screen, each from its own side, and leave the same way: the left one
  // slides out to the left, the right one to the right. Leaving takes as long as arriving (IN), at an even
  // pace from the first moment, and things fade only at the very end, so it reads as a slide, not a blink.
  const canvasParts = () => items.map(inner);
  const listParts = () => [...host.querySelectorAll('.dc-list h2, .dc-row')];
  const bars = () => [...host.querySelectorAll('.dc-pod')];
  const others = () => [...host.querySelectorAll('.dc-map, .dc-hint')];
  const side = (i, el) => {
    const r = el.getBoundingClientRect();
    return el.classList.contains('dc-pod--left') ? -(r.right + 24) : innerWidth - r.left + 24;
  };
  const IN = 1.2; // the entrance, and so the exit too
  const enterBars = (delay) => {
    gsap.killTweensOf(bars());
    gsap.set(bars(), { clearProps: 'transform' }); // measure from where they rest
    gsap.fromTo(bars(), { x: side, opacity: 0.4 }, { x: 0, opacity: 1, duration: IN, ease: 'expo.out', delay, clearProps: 'transform,opacity' });
  };
  const exitBars = (tl) => tl
    .to(bars(), { x: side, duration: IN, ease: 'sine.inOut' }, 0)
    .to(bars(), { opacity: 0, duration: 0.3, ease: 'power1.in' }, IN - 0.3);
  let saved = null; // where the canvas camera was, for coming back to it
  const enterCanvas = (then) => {
    const to = saved || { x: items[0]._w / 2, y: items[0]._h / 2, z: 1 };
    gsap.killTweensOf(cam);
    aim = null; held = false; dirty = true;
    if (still) { Object.assign(cam, to); gsap.set([...canvasParts(), ...bars(), ...others()], { clearProps: 'transform,opacity' }); then?.(); return; }
    Object.assign(cam, { x: to.x - 160, y: to.y + 120, z: 0.88 * to.z });
    flying = true; aim = to;
    gsap.to(cam, { x: to.x, y: to.y, z: to.z, duration: 1.8, ease: 'expo.out', delay: 0.15, onComplete: () => { flying = false; aim = null; then?.(); } });
    // (cleared afterwards: a leftover transform keeps the covers on their own, blurrier layers)
    // (x too: the exit scatters the pieces sideways, and they must start back home, not jump there at the end)
    gsap.killTweensOf([...canvasParts(), ...others()]);
    gsap.fromTo(canvasParts(), { opacity: 0, x: 0, y: 30 }, { opacity: 1, x: 0, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.035, delay: 0.2, clearProps: 'transform,opacity' });
    gsap.fromTo(others(), { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'power2.out', delay: 0.3, clearProps: 'opacity' });
    enterBars(0.25);
  };
  const exitCanvas = (then) => {
    saved = camHome(); aim = null;
    gsap.killTweensOf(cam);
    if (still) { then?.(); return; }
    // (an entrance still playing stops here, or it would pull the pieces back while they leave)
    gsap.killTweensOf([...canvasParts(), ...others(), ...bars()]);
    flying = true;
    hold();
    // The table stays where it is and shrinks about the middle of the screen, while every piece is pushed
    // straight out from that middle, the far ones furthest, so the whole table opens outwards
    const away = (el) => {
      const item = el.parentElement;
      const dx = item._hx + item._w / 2, dy = item._hy + item._h / 2;
      const d = Math.hypot(dx, dy) || 1, push = 90 + d * 0.45;
      return [dx / d * push, dy / d * push];
    };
    const tl = gsap.timeline({ onComplete: () => { flying = false; then?.(); } });
    tl.to(cam, { z: cam.z * 0.88, duration: IN, ease: 'sine.inOut' }, 0)
      .to(canvasParts(), { x: (i, el) => away(el)[0], y: (i, el) => away(el)[1], duration: IN, ease: 'sine.inOut' }, 0)
      .to(canvasParts(), { opacity: 0, duration: 0.6, ease: 'power1.in' }, IN - 0.6)
      .to(others(), { opacity: 0, duration: 0.9, ease: 'sine.inOut' }, 0);
    exitBars(tl);
  };
  const enterList = () => {
    gsap.killTweensOf([...listParts(), host.querySelector('.dc-board')]);
    if (still) { gsap.set([...listParts(), host.querySelector('.dc-board'), ...bars()], { clearProps: 'transform,opacity' }); return; }
    gsap.fromTo(listParts(), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.04, delay: 0.05, clearProps: 'transform,opacity' });
    gsap.fromTo(host.querySelector('.dc-board'), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', clearProps: 'transform,opacity' });
    enterBars(0.1);
  };
  const exitList = (then) => {
    if (still) { then?.(); return; }
    const parts = listParts().filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
    gsap.killTweensOf([...listParts(), host.querySelector('.dc-board'), ...bars()]);
    // The rows sink and fade one after another, bottom first, while the bars slide away
    const tl = gsap.timeline({ onComplete: () => then?.() })
      .to(parts, { opacity: 0, y: 40, duration: 0.9, ease: 'sine.inOut', stagger: { amount: IN - 0.9, from: 'end' } }, 0);
    exitBars(tl);
  };

  // ---------- Canvas / list ----------
  const list = host.querySelector('.dc-list');
  let listY = 0, switching = false;
  function setMode(m, then) {
    if (m === mode || switching) { then?.(); return; }
    switching = true;
    const from = mode;
    const swap = () => {
      if (from === 'list') listY = scrollY;
      mode = m;
      host.querySelectorAll('.dc-mode button').forEach((b) => b.classList.toggle('is-on', b.dataset.mode === m));
      sec.classList.toggle('is-list', m === 'list');
      list.hidden = m !== 'list';
      scrollTo({ top: m === 'list' ? listY : 0, behavior: 'instant' });
      paintChips();
      fold();
      switching = false;
      if (m === 'list') { enterList(); then?.(); } else enterCanvas(then);
    };
    if (from === 'canvas') exitCanvas(swap); else exitList(swap);
  }
  host.querySelectorAll('.dc-mode button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

  // Scrolled down the list, the two bars fold into circles (pointing at one opens it); the kind you are
  // reading is lit in the left one. At the top of the list the first kind is the one in view.
  const pods = [...host.querySelectorAll('.dc-pod')];
  // (folds a little further down than it unfolds, so a reader resting near the line doesn't set it flapping)
  let unfoldT = 0;
  function fold() {
    const was = sec.classList.contains('is-compact');
    const compact = mode === 'list' && scrollY > (was ? 30 : 80);
    if (was && !compact) {
      sec.classList.add('is-unfolding');
      clearTimeout(unfoldT); unfoldT = setTimeout(() => sec.classList.remove('is-unfolding'), 1100);
    } else if (compact) sec.classList.remove('is-unfolding');
    sec.classList.toggle('is-compact', compact);
    if (!compact) pods.forEach((p) => p.classList.remove('is-open'));
    if (mode !== 'list' || performance.now() < spyLock) return;
    const secs = [...host.querySelectorAll('.dc-list section')];
    let here = secs[0]?.dataset.cat ?? null;
    secs.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight * 0.4) here = el.dataset.cat; });
    // At the very bottom the last kinds can't reach the top of the screen: the last one counts as reached
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) here = secs[secs.length - 1].dataset.cat;
    if (here !== chosen.list) { chosen.list = here; paintChips(); }
  }
  addEventListener('scroll', fold, { passive: true });
  pods.forEach((p) => p.querySelector('.dc-pod__dot').addEventListener('click', (e) => { e.stopPropagation(); p.classList.toggle('is-open'); }));
  document.addEventListener('click', (e) => pods.forEach((p) => { if (!p.contains(e.target)) p.classList.remove('is-open'); }));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') pods.forEach((p) => p.classList.remove('is-open')); });

  // Where the reader was (view, list position, camera, kinds), kept for this tab, so coming back to the page
  // with Back puts them where they left even when the browser had to load it again
  const KEY = 'labHome';
  const remember = () => {
    try { sessionStorage[KEY] = JSON.stringify({ mode, listY: mode === 'list' ? scrollY : listY, saved: mode === 'canvas' && !switching ? camHome() : saved, chosen }); } catch { /* storage off */ }
  };

  // ---------- Leaving: any link out of the page first plays the exit ----------
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
    e.preventDefault();
    if (leaving) return;
    leaving = true;
    pods.forEach((p) => p.classList.remove('is-open'));
    remember();
    if (switching) { location.href = url.href; return; }
    let gone = false;
    const go = () => { if (gone || !leaving) return; gone = true; clearTimeout(late); location.href = url.href; };
    const late = setTimeout(go, 2500); // never strand the reader on a half-played exit
    if (mode === 'canvas') exitCanvas(go); else exitList(go);
  });
  // Back from an article with the page kept whole (back/forward cache): play the entrance again
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    leaving = false; switching = false; dirty = true;
    dragging = false; ptr.on = false; sec.classList.remove('is-dragging'); cam.vx = cam.vy = 0;
    if (mode === 'canvas') enterCanvas(); else enterList();
  });
  // Leaving some other way (the address bar, a link in another tab's history): keep the place too. Not
  // while an exit plays: its camera is already on its way out, and the click kept the place before that.
  addEventListener('pagehide', () => { if (!leaving) remember(); });

  // ---------- Start ----------
  // Measure again whenever sizes can change: the window, the web fonts arriving, the other language's text
  new ResizeObserver(() => {
    if (!view.offsetWidth) return; // hidden while the list is shown
    place(); dirty = true;
  }).observe(view);
  document.fonts?.ready.then(() => { if (view.offsetWidth) { place(); dirty = true; } });
  langListeners.add(() => { if (view.offsetWidth) { place(); dirty = true; } });

  place();
  // Back to this page after it was dropped from memory: same view, same place
  let back = null;
  try { if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') back = JSON.parse(sessionStorage[KEY] || 'null'); } catch { /* storage off */ }
  if (back) { saved = back.saved || null; Object.assign(chosen, back.chosen || {}); listY = back.listY || 0; }
  if (back?.mode === 'list') {
    mode = 'list';
    host.querySelectorAll('.dc-mode button').forEach((b) => b.classList.toggle('is-on', b.dataset.mode === 'list'));
    sec.classList.add('is-list'); list.hidden = false;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    scrollTo({ top: listY, behavior: 'instant' });
    paintChips(); fold();
    enterList();
  } else {
    paintChips();
    enterCanvas();
  }
  requestAnimationFrame(tick);
}
