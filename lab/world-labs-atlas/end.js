// The foot of the Atlas piece (styles in end.css): the hero's room again, small, seen from the end of it.
// Left of the seam it is splats, right of it mesh and collision boxes; the seam follows the pointer (and
// drifts by itself when nobody is pointing). In the back wall the doorway is lit: the top of the page is
// through there. Click the room and you walk to the door and through it; the light fills the
// screen and you come out at the top. As in the hero, one thing in the
// room is circled red: it was not in the photos, and each time it is a different one.
// An illustration, not an Atlas export. The room and the made-up things are the hero's (hero.js).
import { mountEnd, goTop, both, still, watchSeen } from '../end.js';

const RX = 4, RY = 3, RZ0 = 1, RZ1 = 10;
const DOOR = [0.55, 1.45, 2.1]; // x from, x to, height: the doorway in the back wall
const SEEN = [
  { b: [[-4, 0, 4.5, -2.1, 0.32, 6.8], [-4, 0.32, 4.6, -2.15, 0.55, 6.75], [-3.9, 0.55, 4.7, -3.35, 0.68, 6.6], [-4, 0, 4.5, -3.88, 1.15, 6.8]], c: ['#6b5845', '#e9e4da', '#f4f1ea', '#5e4d3d'] },
  { b: [[-4, 1.0, 8.6, -3.97, 2.3, 9.7]], c: ['#a9c3d3'] },
  { b: [[-4, 1.45, 5.0, -3.97, 1.95, 5.55], [-4, 1.55, 5.9, -3.97, 1.9, 6.3]], c: ['#3a332c', '#b58a5a'] },
  { b: [[-2.5, 0, 9.4, -1.1, 0.95, 10]], c: ['#7a5f48'] },
  { b: [[-1.6, 0, 4.2, 1.4, 0.015, 7.2]], c: ['#7d8a8f'], flat: true },
  { b: [[2.65, 0.72, 3.0, 4, 0.77, 5.2], [2.7, 0, 3.05, 2.77, 0.72, 3.12], [2.7, 0, 5.08, 2.77, 0.72, 5.15], [3.9, 0, 3.05, 3.97, 0.72, 3.12], [3.9, 0, 5.08, 3.97, 0.72, 5.15]], c: ['#a07e5d', '#3b3835', '#3b3835', '#3b3835', '#3b3835'] },
  { b: [[3.35, 0.77, 3.5, 3.7, 1.0, 3.72], [3.0, 0.77, 4.2, 3.09, 1.08, 4.29], [3.15, 0.77, 4.55, 3.7, 0.8, 4.9]], c: ['#b8442f', '#c9dde6', '#2a2a2a'] },
  { b: [[2.0, 0.42, 3.75, 2.55, 0.47, 4.3], [2.0, 0.47, 3.75, 2.06, 1.0, 4.3], [2.03, 0, 3.78, 2.07, 0.42, 3.82], [2.48, 0, 4.23, 2.52, 0.42, 4.27]], c: ['#3e4a52', '#3e4a52', '#26292c', '#26292c'] },
];
// What it made up, as in the hero (the stranger stays up there: he needs the whole room to walk through)
const MADE = [
  { k: 'tv', b: [[3.92, 0.62, 5.8, 4, 1.18, 7.0]], c: ['#161616'], n: ['A TV', '一台电视'] },
  { k: 'lamp', b: [[-3.6, 1.95, 3.75, -2.8, 2.0, 3.85]], c: ['#ffd18a'], n: ['A strip lamp, hanging from nothing', '一根悬空的灯条'] },
  { k: 'jacket', b: [[1.95, 0.5, 3.72, 2.13, 1.06, 4.33], [2.05, 0.47, 3.78, 2.4, 0.53, 4.25]], c: ['#2f3b4e', '#34425a'], n: ['A jacket on the chair', '椅子上的外套'] },
  { k: 'fridges', b: [[-2.65, 0, 2.7, -2.0, 1.7, 3.3], [-1.95, 0, 2.8, -1.45, 1.1, 3.3]], c: ['#d9dcdc', '#bfc4c4'], n: ['Two fridges', '两台冰箱'] },
  { k: 'table', b: [[-4, 0, 6.9, -3.45, 0.24, 7.45]], c: ['#8c6e51'], n: ['A bedside table, far too low', '矮了一截的床头柜'] },
];
const HUES = ['#e0645a', '#e3a33b', '#5fae6e', '#4f8fd6', '#9b6bd1', '#d36aa8', '#46b3b0'];
const HOME = [0, 1.45, -0.6];
const THROUGH = [1.0, 1.05, 9.75]; // where the walk ends: in the doorway
const WALK = 1500; // ms

const { end, toy } = mountEnd('wl', [
  'Click the room to walk through the lit door at the back. It comes out at the top. The thing circled red was not in my photos.',
  '点一下房间，就走进最里面那扇亮着的门，门后就是开头。红圈里那样东西，我的照片里没有。',
]);
toy.classList.add('wl-end');
toy.innerHTML = `
  <button type="button" class="wl-end__room" aria-label="Walk through the door, back to the top">
    <canvas class="wl-end__cv" aria-hidden="true"></canvas>
    <span class="wl-end__door" aria-hidden="true">${both('The top', '开头')}<i>↑</i></span>
    <span class="wl-end__made" aria-hidden="true"><b></b><span>${both('Not in my photos', '照片里没有')}</span></span>
    <span class="wl-end__side is-l" aria-hidden="true">${both('Video', '视频')}</span>
    <span class="wl-end__side is-r" aria-hidden="true">3D</span>
  </button>`;
const room = toy.querySelector('.wl-end__room');
const cv = toy.querySelector('canvas');
const ctx = cv.getContext('2d');
const doorTag = toy.querySelector('.wl-end__door');
const madeTag = toy.querySelector('.wl-end__made');
const madeName = madeTag.querySelector('b');

// ---------- The scene, built once ----------
const rnd = (a, b) => a + Math.random() * (b - a);
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const pts = []; // [x, y, z, radius (m), css colour, owner]  owner: -1 the room, else the index into `things`
const things = []; // { boxes, all (bounding box), hue, made, k }
const splat = (x, y, z, r, col, o) => { const [R, G, B] = hexRgb(col); const j = rnd(0.86, 1.1); pts.push([x, y, z, r * rnd(0.7, 1.3), `rgba(${Math.min(255, R * j) | 0},${Math.min(255, G * j) | 0},${Math.min(255, B * j) | 0},0.85)`, o]); };
const addBox = ([x0, y0, z0, x1, y1, z1], col, dens, o) => {
  const faces = [[[x0, y0, z0], [x1 - x0, 0, 0], [0, y1 - y0, 0]], [[x0, y0, z1], [x1 - x0, 0, 0], [0, y1 - y0, 0]], [[x0, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0]],
    [[x1, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0]], [[x0, y1, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0]], [[x0, y0, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0]]];
  for (const [p, u, v] of faces) {
    const n = Math.max(2, Math.round(Math.hypot(...u) * Math.hypot(...v) * dens));
    for (let i = 0; i < n; i++) { const s = Math.random(), t = Math.random(); splat(p[0] + u[0] * s + v[0] * t, p[1] + u[1] * s + v[1] * t, p[2] + u[2] * s + v[2] * t, 0.035, col, o); }
  }
};
const shell = (fn, n, r, col) => { for (let i = 0; i < n; i++) { const q = fn(); if (q) splat(q[0], q[1], q[2], r, col, -1); } };
shell(() => [rnd(-RX, RX), 0, rnd(RZ0, RZ1)], 1100, 0.075, '#8a6a4c');
shell(() => [rnd(-RX, RX), RY, rnd(RZ0, RZ1)], 420, 0.09, '#d8d2c8');
shell(() => [-RX, rnd(0, RY), rnd(RZ0, RZ1)], 460, 0.085, '#cfc8bc');
shell(() => [RX, rnd(0, RY), rnd(RZ0, RZ1)], 460, 0.085, '#cfc8bc');
shell(() => { const x = rnd(-RX, RX), y = rnd(0, RY); return x > DOOR[0] && x < DOOR[1] && y < DOOR[2] ? null : [x, y, RZ1]; }, 520, 0.09, '#c4bcaf');
const bound = (bs) => bs.reduce((q, b) => [Math.min(q[0], b[0]), Math.min(q[1], b[1]), Math.min(q[2], b[2]), Math.max(q[3], b[3]), Math.max(q[4], b[4]), Math.max(q[5], b[5])], [99, 99, 99, -99, -99, -99]);
[...SEEN, ...MADE].forEach((m, i) => {
  const o = things.length;
  things.push({ boxes: m.b, all: bound(m.b), hue: HUES[i % HUES.length], made: i >= SEEN.length, k: m.k, flat: m.flat });
  m.b.forEach((bx, j) => addBox(bx, m.c[j], 70, o));
});
pts.sort((a, b) => b[2] - a[2]); // far to near: the walk only goes forward, so this order holds

// ---------- Which made-up thing is in the room this time ----------
let made = -1;
const pick = () => {
  const pool = things.map((t, i) => (t.made && i !== made ? i : -1)).filter((i) => i >= 0);
  made = pool[Math.floor(Math.random() * pool.length)];
  const m = MADE.find((x) => x.k === things[made].k);
  madeName.innerHTML = both(m.n[0], m.n[1]);
};
pick();

// ---------- Camera and drawing ----------
const cam = [...HOME];
let W = 0, H = 0, f = 1, k = 1, seam = 0.5, seamTo = 0.5, pointing = false, hover = 0, hoverTo = 0, ink = '#141413', dark = false;
let vx = 0, vy = 0, vz = 0;
const view = (x, y, z) => { vx = x - cam[0]; vy = y - cam[1]; vz = z - cam[2]; };
const sx = () => W / 2 + (f * vx) / vz, sy = () => H * 0.5 - (f * vy) / vz;
const NEAR = 0.15;
const line = (a, b) => {
  view(a[0], a[1], a[2]); let px = vx, py = vy, pz = vz;
  view(b[0], b[1], b[2]); let qx = vx, qy = vy, qz = vz;
  if (pz < NEAR && qz < NEAR) return;
  if (pz < NEAR || qz < NEAR) {
    const t = (NEAR - pz) / (qz - pz), mx = px + (qx - px) * t, my = py + (qy - py) * t;
    if (pz < NEAR) { px = mx; py = my; pz = NEAR; } else { qx = mx; qy = my; qz = NEAR; }
  }
  ctx.moveTo(W / 2 + (f * px) / pz, H * 0.5 - (f * py) / pz);
  ctx.lineTo(W / 2 + (f * qx) / qz, H * 0.5 - (f * qy) / qz);
};
const boxEdges = ([x0, y0, z0, x1, y1, z1]) => {
  const c = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([a, b]) => line(c[a], c[b]));
};
const project = (x, y, z) => { view(x, y, z); return vz > NEAR ? [sx(), sy()] : null; };

const resize = () => {
  const r = cv.parentElement.getBoundingClientRect();
  W = r.width; H = r.height;
  k = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(W * k); cv.height = Math.round(H * k);
  f = W * 0.95;
  dark = document.documentElement.classList.contains('dark');
  ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#141413';
  draw();
};

const draw = () => {
  if (!W) return;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const sxp = seam * W;
  const walkT = (cam[2] - HOME[2]) / (THROUGH[2] - HOME[2]);

  // The door's light, behind everything: brighter on hover, and the whole frame as you reach it
  const d0 = project(DOOR[0], 0, RZ1), d1 = project(DOOR[1], DOOR[2], RZ1);
  if (d0 && d1) {
    const gx = (d0[0] + d1[0]) / 2, gy = (d0[1] + d1[1]) / 2, gr = Math.max(40, (d1[0] - d0[0]) * 3.2);
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    g.addColorStop(0, `rgba(255, 209, 138, ${0.32 + hover * 0.2})`);
    g.addColorStop(1, 'rgba(255, 209, 138, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // Left of the seam: splats
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, sxp, H); ctx.clip();
  for (const p of pts) {
    if (p[5] >= 0 && things[p[5]].made && p[5] !== made) continue;
    view(p[0], p[1], p[2]);
    if (vz < NEAR) continue;
    const x = sx(); if (x > sxp + 6) continue;
    // The hero's splats, scaled to this small frame: points, never blobs
    const r = Math.min(2.4, (f * p[3] * 0.42) / vz);
    ctx.fillStyle = p[4];
    ctx.beginPath(); ctx.arc(x, sy(), Math.max(0.55, r), 0, 6.2832); ctx.fill();
  }
  ctx.restore();

  // Right of the seam: the mesh, and a collision box round each thing
  ctx.save();
  ctx.beginPath(); ctx.rect(sxp, 0, W - sxp, H); ctx.clip();
  ctx.lineWidth = 1;
  ctx.strokeStyle = ink; ctx.globalAlpha = 0.18;
  ctx.beginPath();
  for (let z = 2; z < RZ1; z += 2) line([-RX, 0, z], [RX, 0, z]);
  for (let x = -2; x <= 2; x += 2) line([x, 0, RZ0], [x, 0, RZ1]);
  ctx.stroke();
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  boxEdges([-RX, 0, RZ0, RX, RY, RZ1]);
  line([DOOR[0], 0, RZ1], [DOOR[0], DOOR[2], RZ1]); line([DOOR[0], DOOR[2], RZ1], [DOOR[1], DOOR[2], RZ1]); line([DOOR[1], DOOR[2], RZ1], [DOOR[1], 0, RZ1]);
  things.forEach((t, i) => { if (t.made && i !== made) return; t.boxes.forEach(boxEdges); });
  ctx.stroke();
  ctx.setLineDash([3, 3]); ctx.globalAlpha = 0.75;
  things.forEach((t, i) => {
    if ((t.made && i !== made) || t.flat) return;
    ctx.strokeStyle = t.hue;
    ctx.beginPath();
    const [x0, y0, z0, x1, y1, z1] = t.all, e = 0.06;
    boxEdges([x0 - e, y0, z0 - e, x1 + e, y1 + e, z1 + e]);
    ctx.stroke();
  });
  ctx.restore();

  // The doorway itself: open, full of light (both sides of the seam)
  if (d0 && d1) {
    const lg = ctx.createLinearGradient(0, d1[1], 0, d0[1]);
    lg.addColorStop(0, dark ? '#fff3dd' : '#ffe3b3');
    lg.addColorStop(1, dark ? '#ffd9a0' : '#ffcf8a');
    ctx.fillStyle = lg;
    ctx.globalAlpha = 0.85 + hover * 0.15;
    ctx.fillRect(d0[0], d1[1], d1[0] - d0[0], d0[1] - d1[1]);
    ctx.globalAlpha = 1;
    // As you get there the light takes the whole frame
    if (walkT > 0.75) { ctx.fillStyle = `rgba(255, 236, 205, ${Math.min(1, (walkT - 0.75) / 0.25)})`; ctx.fillRect(0, 0, W, H); }
    doorTag.style.left = `${((d0[0] + d1[0]) / 2).toFixed(1)}px`;
    doorTag.style.top = `${(d1[1] - 6).toFixed(1)}px`;
  }

  // The seam
  ctx.strokeStyle = ink; ctx.globalAlpha = 0.55; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(sxp + 0.5, 0); ctx.lineTo(sxp + 0.5, H); ctx.stroke();
  ctx.globalAlpha = 1;

  // The red ring round the made-up thing (and its label, in HTML)
  const [x0, y0, z0, x1, y1, z1] = things[made].all;
  let l = 1e9, r = -1e9, t = 1e9, b = -1e9, ok = true;
  for (const c of [[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]]) {
    const q = project(...c);
    if (!q) { ok = false; break; }
    l = Math.min(l, q[0]); r = Math.max(r, q[0]); t = Math.min(t, q[1]); b = Math.max(b, q[1]);
  }
  ok = ok && walkT < 0.4;
  if (ok) {
    const cx = (l + r) / 2, cy = (t + b) / 2, rad = Math.max(14, Math.max(r - l, b - t) * 0.62 + 6);
    ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 6.2832); ctx.stroke();
    const half = madeTag.offsetWidth / 2 + 6; // the label stays inside the frame
    madeTag.style.left = `${Math.max(half, Math.min(W - half, cx)).toFixed(1)}px`;
    madeTag.style.top = `${(cy - rad - 6).toFixed(1)}px`;
    madeTag.classList.toggle('is-low', cy - rad < 40);
    if (madeTag.classList.contains('is-low')) madeTag.style.top = `${(cy + rad + 6).toFixed(1)}px`;
  }
  madeTag.classList.toggle('is-off', !ok);
};

// ---------- Motion: only while something is moving, and only on screen ----------
let raf = 0, onScreen = false, mode = 'idle', t0 = 0;
const loop = (now) => {
  raf = 0;
  if (mode === 'idle') {
    if (!pointing && !still) seamTo = 0.5 + 0.16 * Math.sin(now / 2600);
    seam += (seamTo - seam) * 0.12;
    hover += (hoverTo - hover) * 0.15;
    // Leaning in a little on hover: it wants to be walked into
    cam[2] += (HOME[2] + hover * 0.5 - cam[2]) * 0.15;
  }
  draw();
  if (onScreen && (mode !== 'idle' || !still || Math.abs(seamTo - seam) > 0.001)) raf = requestAnimationFrame(loop);
};
const kick = () => { if (!raf && onScreen) raf = requestAnimationFrame(loop); };
watchSeen(end, (on) => { onScreen = on; if (on) { if (!W) resize(); kick(); } });
new ResizeObserver(() => resize()).observe(room);
new MutationObserver(resize).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

room.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const b = cv.getBoundingClientRect();
  seamTo = Math.max(0.04, Math.min(0.96, (e.clientX - b.left) / b.width));
  pointing = true;
  kick();
});
room.addEventListener('pointerenter', () => { hoverTo = 1; kick(); });
room.addEventListener('pointerleave', () => { pointing = false; hoverTo = 0; kick(); });

// ---------- Walking through ----------
const veil = document.createElement('div');
veil.className = 'wl-through';
veil.setAttribute('aria-hidden', 'true');
document.body.append(veil);
const ease = (t) => t * t * t; // slow first steps, then you are through

const through = () => {
  if (mode !== 'idle') return;
  if (still) { goTop(); return; }
  mode = 'walk';
  toy.classList.add('is-walk');
  const from = [...cam];
  t0 = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - t0) / WALK), e = ease(t);
    for (let i = 0; i < 3; i++) cam[i] = from[i] + (THROUGH[i] - from[i]) * e;
    seam += (0.5 - seam) * 0.08;
    draw();
    if (t < 1) { requestAnimationFrame(step); return; }
    // The light leaves the frame and fills the screen, the page jumps to the top behind it, the light lifts
    const b = cv.getBoundingClientRect();
    veil.style.clipPath = `inset(${b.top}px ${innerWidth - b.right}px ${innerHeight - b.bottom}px ${b.left}px round 6px)`;
    veil.classList.add('is-on');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      veil.classList.add('is-full');
      veil.style.clipPath = 'inset(0 0 0 0 round 0)';
      setTimeout(() => {
        goTop({ instant: true });
        veil.classList.add('is-out');
        setTimeout(() => {
          veil.classList.remove('is-on', 'is-full', 'is-out');
          veil.style.clipPath = '';
          // Back down here, a new room: the camera home, another thing made up
          cam.splice(0, 3, ...HOME);
          pick();
          mode = 'idle';
          toy.classList.remove('is-walk');
          draw();
        }, 900);
      }, 480);
    }));
  };
  requestAnimationFrame(step);
};
room.addEventListener('click', through);
