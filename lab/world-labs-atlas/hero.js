// Hero for the Atlas piece (styles in hero.css). An illustration, not an Atlas export.
// - A room, drawn twice. Left of the seam it is a cloud of soft splats, the way Atlas's video side shows a
//   place; right of it the same room is a triangle mesh with a collision box round each thing, the way its
//   3D side hands one over. The seam follows the pointer: Atlas sits in the middle.
// - Three camera markers stand where "my photos" were taken. Things circled in red were not in any photo:
//   the TV, the lamp hanging from nothing, the stranger who walks through the wall... Each visit makes up
//   different ones, as Frameboy did. "Go in again", or leave the tab and come back.
// - W A S D (or the arrows) walks, Frameboy style: the picture drops to 432 lines and the session stops at 60 seconds.

import { arrow, released } from '../../shared/keys.js';

const hero = document.querySelector('.hero--wl');
const sky = hero?.querySelector('.hero__sky');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Chrome may prerender this page (the Lab list prerenders a piece you hover): scripts run before anyone sees it.
// Anything that plays once on arrival waits until the page is really shown.
const whenShown = (fn) => (document.prerendering ? document.addEventListener('prerenderingchange', () => fn(), { once: true }) : fn());
const touch = matchMedia('(hover: none)').matches;
const both = (en, zh) => `<span data-l="en" lang="en">${en}</span><span data-l="zh" lang="zh-CN">${zh}</span>`;

// ---------- The room, in metres: x right, y up, z away from the camera ----------
const RX = 4, RY = 3, RZ0 = 1, RZ1 = 10;
const DOOR = [0.55, 1.45, 2.1]; // x from, x to, height: a doorway in the back wall

// A thing is a few boxes [x0, y0, z0, x1, y1, z1] and a colour per box.
const SEEN = [
  { k: 'bed', b: [[-4, 0, 4.5, -2.1, 0.32, 6.8], [-4, 0.32, 4.6, -2.15, 0.55, 6.75], [-3.9, 0.55, 4.7, -3.35, 0.68, 6.6], [-4, 0, 4.5, -3.88, 1.15, 6.8]], c: ['#6b5845', '#e9e4da', '#f4f1ea', '#5e4d3d'] },
  { k: 'window', b: [[-4, 1.0, 8.6, -3.97, 2.3, 9.7]], c: ['#a9c3d3'] },
  { k: 'frames', b: [[-4, 1.45, 5.0, -3.97, 1.95, 5.55], [-4, 1.55, 5.9, -3.97, 1.9, 6.3]], c: ['#3a332c', '#b58a5a'] },
  { k: 'dresser', b: [[-2.5, 0, 9.4, -1.1, 0.95, 10]], c: ['#7a5f48'] },
  { k: 'rug', b: [[-1.6, 0, 4.2, 1.4, 0.015, 7.2]], c: ['#7d8a8f'] },
  { k: 'desk', b: [[2.65, 0.72, 3.0, 4, 0.77, 5.2], [2.7, 0, 3.05, 2.77, 0.72, 3.12], [2.7, 0, 5.08, 2.77, 0.72, 5.15], [3.9, 0, 3.05, 3.97, 0.72, 3.12], [3.9, 0, 5.08, 3.97, 0.72, 5.15]], c: ['#a07e5d', '#3b3835', '#3b3835', '#3b3835', '#3b3835'] },
  { k: 'desk-things', b: [[3.35, 0.77, 3.5, 3.7, 1.0, 3.72], [3.0, 0.77, 4.2, 3.09, 1.08, 4.29], [3.15, 0.77, 4.55, 3.7, 0.8, 4.9]], c: ['#b8442f', '#c9dde6', '#2a2a2a'] },
  { k: 'chair', b: [[2.0, 0.42, 3.75, 2.55, 0.47, 4.3], [2.0, 0.47, 3.75, 2.06, 1.0, 4.3], [2.03, 0, 3.78, 2.07, 0.42, 3.82], [2.48, 0, 4.23, 2.52, 0.42, 4.27]], c: ['#3e4a52', '#3e4a52', '#26292c', '#26292c'] },
];

// What it made up. `en`/`zh`: name and what happened, from the article. Visits 1–3 are fixed (the ones the
// article tells); after that each visit picks again.
const MADE = [
  { k: 'tv', b: [[3.92, 0.62, 5.8, 4, 1.18, 7.0]], c: ['#161616'],
    en: ['A TV', 'Not in my photos of the desk. On the next visit it was gone.'], zh: ['一台电视', '我拍书桌的照片里没有。下一次进来，它没了。'] },
  { k: 'lamp', b: [[-3.6, 1.95, 3.75, -2.8, 2.0, 3.85]], c: ['#ffd18a'], glow: true,
    en: ['A strip lamp', 'Hanging in mid-air, with nothing holding it up.'], zh: ['一根灯条', '悬在半空，什么都没吊着它。'] },
  { k: 'jacket', b: [[1.95, 0.5, 3.72, 2.13, 1.06, 4.33], [2.05, 0.47, 3.78, 2.4, 0.53, 4.25]], c: ['#2f3b4e', '#34425a'],
    en: ['A jacket', 'I walked away and came back: it was on the chair. It wasn’t the first time.'], zh: ['一件外套', '走开再回来，椅子上多了它。第一次看时没有。'] },
  { k: 'fridges', b: [[-2.65, 0, 2.7, -2.0, 1.7, 3.3], [-1.95, 0, 2.8, -1.45, 1.1, 3.3]], c: ['#d9dcdc', '#bfc4c4'],
    en: ['Two fridges', 'From one photo of a room: two of them, different sizes.'], zh: ['两台冰箱', '一张房间照片生成的：两台，一大一小。'] },
  { k: 'table', b: [[-4, 0, 6.9, -3.45, 0.24, 7.45]], c: ['#8c6e51'],
    en: ['A bedside table', 'Far too low for the bed.'], zh: ['一个床头柜', '比床矮了一大截。'] },
  { k: 'stranger', b: [[-0.11, 0, -0.07, -0.02, 0.86, 0.07], [0.02, 0, -0.07, 0.11, 0.86, 0.07], [-0.19, 0.86, -0.1, 0.19, 1.48, 0.1], [-0.1, 1.5, -0.1, 0.1, 1.72, 0.1], [-0.12, 1.7, -0.13, 0.12, 1.78, 0.13]],
    c: ['#2a2f3a', '#2a2f3a', '#4a4a4a', '#c99a7a', '#111111'], walker: true,
    en: ['A stranger', 'Came in through a doorway, crossed the room and walked out through the wall.'], zh: ['一个陌生人', '从门口进来，穿过房间，直接走进了墙里。'] },
];
const VISITS = [['tv', 'jacket'], ['lamp', 'stranger'], ['fridges', 'table', 'tv']];
// The three "photos": where each was taken from, and what it looked at (the desk)
const SHOTS = [[1.45, 1.32, 1.9], [2.15, 1.2, 1.65], [2.85, 1.38, 2.0]];
const AIM = [3.4, 0.85, 4.1];
// Collision boxes take a colour each, as in the Blender view of Figure 6
const HUES = ['#e0645a', '#e3a33b', '#5fae6e', '#4f8fd6', '#9b6bd1', '#d36aa8', '#46b3b0'];
const SESSION = 60; // Frameboy stops after a minute
const LINES = 432; // and streams 768×432
const SPLAT_MAX = 6; // px: splats right in front of the camera stay small, so the room reads as points, not a blur

if (hero && sky) {
  // ---------- Layers ----------
  const canvas = document.createElement('canvas');
  canvas.className = 'wl-scene';
  sky.prepend(canvas);
  sky.insertAdjacentHTML('beforeend', '<i class="wl-veil"></i>');

  const stage = document.createElement('div');
  stage.className = 'wl-stage';
  const rings = document.createElement('div');
  rings.className = 'wl-rings';
  rings.setAttribute('aria-hidden', 'true');
  rings.innerHTML = MADE.map((m) => `
    <i class="wl-ring" data-k="${m.k}"><b></b>
      <span class="wl-tip"><span class="wl-tip__head">${both(m.en[0], m.zh[0])}<span class="wl-tip__state">${both('Not in my photos', '照片里没有')}</span></span>
      <span class="wl-tip__body">${both(m.en[1], m.zh[1])}</span></span>
    </i>`).join('');
  const axis = document.createElement('div');
  axis.className = 'wl-axis';
  axis.setAttribute('aria-hidden', 'true');
  axis.innerHTML = `<span class="wl-axis__l">${both('Video generation', '视频生成')}</span><b>Atlas</b><span class="wl-axis__r">${both('3D generation', '3D 生成')}</span>`;
  const board = document.createElement('div');
  board.className = 'wl-board';
  board.innerHTML = `
    <span class="wl-board__visit">${both('Visit <b>1</b>', '第 <b>1</b> 次进入')}</span>
    <span class="wl-board__note">${both('Same photos, new guesses', '照片没变，猜的变了')}</span>
    <span class="wl-board__legend"><i></i>${both('Not in my photos: it made them up', '红圈：照片里没有，是它编的')}</span>
    <button type="button" class="wl-board__again">${both('Go in again', '再进去一次')}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.5v2.8h-2.8"/></svg></button>
    <span class="wl-board__keys"><span class="wl-keys" aria-hidden="true"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span class="wl-board__walk">${both('to walk · 60 s · 432p', '走动 · 限 60 秒 · 432p')}</span><span class="wl-board__clock"></span></span>
    <span class="wl-board__fine">${both('An illustration, not an Atlas export', '示意图，不是 Atlas 导出的')}</span>`;
  const toast = document.createElement('div');
  toast.className = 'wl-toast';
  toast.setAttribute('role', 'status');
  stage.append(rings, axis, board, toast);
  hero.append(stage);
  const ringEls = [...rings.children];
  const visitNum = board.querySelector('.wl-board__visit b');
  const visitNumZh = board.querySelectorAll('.wl-board__visit b')[1];
  const clockEl = board.querySelector('.wl-board__clock');

  // ---------- Points ----------
  // Every surface becomes splats (for the left side). Walls sparse and large, things dense and small.
  // Built once into flat typed arrays, uploaded to the GPU once; per frame the CPU only sends the camera.
  const owners = []; // { k, made?, a (shown 0..1), to (target), boxes, hue, pos }
  const pts = []; // [x, y, z, ox, oy, oz, r, g, b, radius, owner, delay, gain]
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const push = (x, y, z, rgb, j, r, o, d, fly, gain) => {
    const dir = [rnd(-1, 1), rnd(-0.4, 1), rnd(-1, 1)];
    pts.push([x, y, z, dir[0] * rnd(1, fly), dir[1] * rnd(1, fly * 0.75), dir[2] * rnd(1, fly),
      Math.min(1, rgb[0] * j), Math.min(1, rgb[1] * j), Math.min(1, rgb[2] * j), r, o, d, gain]);
  };
  const addBox = (o, bx, col, dens, r, gain) => {
    const [x0, y0, z0, x1, y1, z1] = bx;
    const faces = [
      [[x0, y0, z0], [x1 - x0, 0, 0], [0, y1 - y0, 0]], [[x0, y0, z1], [x1 - x0, 0, 0], [0, y1 - y0, 0]],
      [[x0, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0]], [[x1, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0]],
      [[x0, y1, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0]], [[x0, y0, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0]],
    ];
    const rgb = hex(col);
    for (const [p, u, v] of faces) {
      const n = Math.max(2, Math.round(Math.hypot(...u) * Math.hypot(...v) * dens));
      for (let i = 0; i < n; i++) {
        const s = Math.random(), t = Math.random();
        push(p[0] + u[0] * s + v[0] * t, p[1] + u[1] * s + v[1] * t, p[2] + u[2] * s + v[2] * t, rgb, rnd(0.86, 1.1), r * rnd(0.7, 1.3), o, Math.random() * 0.5, 4, gain);
      }
    }
  };
  const build = () => {
    // The shell: floor, ceiling, walls, the doorway left open
    owners.push({ k: 'room', a: 0, to: 1, boxes: [] });
    const shell = (fn, n, r, col) => { const rgb = hex(col); for (let i = 0; i < n; i++) { const q = fn(); if (q) push(q[0], q[1], q[2], rgb, rnd(0.88, 1.08), r * rnd(0.7, 1.4), 0, Math.random() * 0.6, 3, 0.7); } };
    shell(() => [rnd(-RX, RX), 0, rnd(RZ0, RZ1)], 2200, 0.075, '#8a6a4c');
    shell(() => [rnd(-RX, RX), RY, rnd(RZ0, RZ1)], 900, 0.09, '#d8d2c8');
    shell(() => [-RX, rnd(0, RY), rnd(RZ0, RZ1)], 950, 0.085, '#cfc8bc');
    shell(() => [RX, rnd(0, RY), rnd(RZ0, RZ1)], 950, 0.085, '#cfc8bc');
    shell(() => { const x = rnd(-RX, RX), y = rnd(0, RY); return x > DOOR[0] && x < DOOR[1] && y < DOOR[2] ? null : [x, y, RZ1]; }, 900, 0.09, '#c4bcaf');
    shell(() => [rnd(DOOR[0], DOOR[1]), rnd(0, DOOR[2]), RZ1 + 0.4], 120, 0.08, '#2a2622');
    const thing = (m, made) => {
      const o = owners.length;
      owners.push({ k: m.k, made, m, a: 0, to: made ? 0 : 1, boxes: m.b, hue: HUES[o % HUES.length], pos: [0, 0, 0],
        all: m.b.reduce((q, b) => [Math.min(q[0], b[0]), Math.min(q[1], b[1]), Math.min(q[2], b[2]), Math.max(q[3], b[3]), Math.max(q[4], b[4]), Math.max(q[5], b[5])], [9, 9, 99, -9, -9, -99]) });
      // A glowing thing gets bigger, brighter splats
      m.b.forEach((bx, i) => addBox(o, bx, m.c[i], m.walker ? 260 : 150, (m.walker ? 0.03 : 0.034) * (m.glow ? 1.6 : 1), m.glow ? 1.17 : 0.9));
    };
    SEEN.forEach((m) => thing(m, false));
    MADE.forEach((m) => thing(m, true));
    // Far to near once, by depth into the room: the camera always looks down the room, so this is the
    // draw order the blending needs, without sorting anything per frame
    pts.sort((a, b) => b[2] - a[2]);
  };

  // ---------- GPU splats ----------
  // One draw call for every splat. The vertex shader does the camera, the fly-in and the stranger's walk;
  // the fragment shader the soft round falloff and the seam (nothing right of it).
  const VS = `
attribute vec3 aPos, aOff, aCol;
attribute vec4 aMisc; // radius, owner, delay, gain
uniform vec3 uCam, uMan;
uniform vec4 uRot;
uniform vec2 uC, uSize;
uniform float uF, uK, uMax, uDim, uManOwn, uManHide, uWall, uBase;
uniform float uA[${SEEN.length + MADE.length + 1}];
varying vec4 vCol;
void main() {
  int o = int(aMisc.y + 0.5);
  float a = 0.0;
  for (int i = 0; i < ${SEEN.length + MADE.length + 1}; i++) { if (i == o) a = uA[i]; }
  vec3 p = aPos;
  if (abs(aMisc.y - uManOwn) < 0.5) { p += uMan; if (uManHide > 0.5 || p.x > uWall) a = 0.0; }
  float g = clamp(a * 1.5 - aMisc.z, 0.0, 1.0);
  g = 1.0 - (1.0 - g) * (1.0 - g) * (1.0 - g);
  gl_PointSize = 0.0;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  if (g <= 0.0) return;
  vec3 d = p + aOff * (1.0 - g) - uCam;
  float x1 = d.x * uRot.x - d.z * uRot.y, z1 = d.x * uRot.y + d.z * uRot.x;
  float y2 = d.y * uRot.z - z1 * uRot.w, z2 = d.y * uRot.w + z1 * uRot.z;
  if (z2 < 0.2) return;
  vec2 s = vec2(uC.x + uF * x1 / z2, uC.y - uF * y2 / z2);
  gl_Position = vec4(s.x / uSize.x * 2.0 - 1.0, 1.0 - s.y / uSize.y * 2.0, 0.0, 1.0);
  gl_PointSize = min(uMax, uF * aMisc.x / z2) * 2.0 * uK;
  vCol = vec4(aCol * uDim, min(1.0, g * uBase * aMisc.w));
}`;
  const FS = `
precision mediump float;
varying vec4 vCol;
uniform float uSeam;
void main() {
  if (gl_FragCoord.x > uSeam) discard;
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(q, q);
  if (r2 > 1.0) discard;
  float a = vCol.a * exp(-r2 * 3.4);
  gl_FragColor = vec4(vCol.rgb * a, a);
}`;
  let gl = null, U = {}, count = 0, manIndex = 0;
  const setupGL = () => {
    gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return; }
    gl.useProgram(prog);
    // Interleaved: pos 3, off 3, col 3, misc 4 = 13 floats a splat
    count = pts.length;
    const data = new Float32Array(count * 13);
    pts.forEach((p, i) => data.set(p, i * 13));
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const attr = (name, size, at) => { const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 52, at * 4); };
    attr('aPos', 3, 0); attr('aOff', 3, 3); attr('aCol', 3, 6); attr('aMisc', 4, 9);
    ['uCam', 'uMan', 'uRot', 'uC', 'uSize', 'uF', 'uK', 'uMax', 'uDim', 'uManOwn', 'uManHide', 'uWall', 'uBase', 'uA', 'uSeam'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1f(U.uManOwn, manIndex);
    gl.uniform1f(U.uWall, RX - 0.02);
    gl.uniform1f(U.uMax, SPLAT_MAX);
    if (!setupGL.wired) {
      setupGL.wired = true;
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; });
      // Chrome can take the context away from a background tab; when it gives it back, rebuild, or the splats stay gone
      canvas.addEventListener('webglcontextrestored', () => { setupGL(); kick(); });
    }
  };
  const aBuf = new Float32Array(SEEN.length + MADE.length + 1);

  // ---------- Mesh (2D canvas, right of the seam) ----------
  const mesh = document.createElement('canvas');
  mesh.className = 'wl-scene wl-scene--mesh';
  canvas.after(mesh);
  const ctx = mesh.getContext('2d');

  // ---------- Camera ----------
  const HOME = [0, 1.45, -0.6];
  const cam = { x: HOME[0], y: HOME[1], z: HOME[2], yaw: 0, pitch: 0 };
  let W = 0, Hh = 0, Hv = 0, f = 600, cx = 0, cy = 0, k = 1, heroTop = 0;
  let cs = 1, sn = 0, cp = 1, sp = 0;
  const NEAR = 0.2;
  // Projection without allocating: results land in these
  let vx = 0, vy = 0, vz = 0;
  const view = (x, y, z) => {
    const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
    vx = dx * cs - dz * sn;
    const z1 = dx * sn + dz * cs;
    vy = dy * cp - z1 * sp;
    vz = dy * sp + z1 * cp;
  };
  const line = (a, b, ox = 0, oy = 0, oz = 0) => {
    view(a[0] + ox, a[1] + oy, a[2] + oz);
    let px = vx, py = vy, pz = vz;
    view(b[0] + ox, b[1] + oy, b[2] + oz);
    let qx = vx, qy = vy, qz = vz;
    if (pz < NEAR && qz < NEAR) return;
    if (pz < NEAR || qz < NEAR) {
      const t = (NEAR - pz) / (qz - pz), mx2 = px + (qx - px) * t, my2 = py + (qy - py) * t;
      if (pz < NEAR) { px = mx2; py = my2; pz = NEAR; } else { qx = mx2; qy = my2; qz = NEAR; }
    }
    ctx.moveTo(cx + (f * px) / pz, cy - (f * py) / pz);
    ctx.lineTo(cx + (f * qx) / qz, cy - (f * qy) / qz);
  };

  // ---------- State ----------
  let seam = 0, seamTo = 0, mx = 0.5, my = 0.5, yawS = 0, pitchS = 0;
  let pointerSeen = false, visit = 0, born = performance.now(), ready = false;
  let walking = false, walkLeft = SESSION;
  const keys = new Set();
  let words = [], narrow = false, boardLeft = 0, axisPill = 0, axisLw = 0, axisRw = 0;
  const axisL = axis.querySelector('.wl-axis__l'), axisR = axis.querySelector('.wl-axis__r');

  const owner = (key) => owners.find((o) => o.k === key);
  const goVisit = (n) => {
    visit = n;
    const pick = n < VISITS.length ? VISITS[n] : (() => {
      const pool = MADE.map((m) => m.k).sort(() => Math.random() - 0.5);
      return pool.slice(0, 2 + (Math.random() < 0.5 ? 1 : 0));
    })();
    owners.forEach((o) => { if (o.made) { o.to = pick.includes(o.k) ? 1 : 0; if (o.to && o.a < 0.05) o.born = performance.now(); } });
    if (still) owners.forEach((o) => { o.a = o.to; });
    const txt = String(n + 1);
    visitNum.textContent = txt;
    visitNumZh.textContent = txt;
    board.classList.remove('is-tick');
    void board.offsetWidth;
    board.classList.add('is-tick');
    kick();
  };

  // ---------- Layout (read once per change, never per frame) ----------
  const resize = () => {
    // Narrow (or the contents too far left): the board goes in a row under the video links, the contents move
    // down to make room. Offsets, not bounding boxes: the words may still be sliding in (translate).
    const off = (el) => { let x = 0, y = 0, e = el; while (e && e !== hero) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { l: x, t: y, b: y + el.offsetHeight }; };
    const watchEl = hero.querySelector('.hero__watch');
    watchEl.style.marginBottom = '';
    const tocEl = [...hero.querySelectorAll('.toc')].find((t) => t.offsetWidth > 0);
    narrow = (tocEl ? off(tocEl).l - 14 : 0) < 190 || hero.offsetWidth < 900;
    hero.classList.toggle('is-narrow', narrow);
    if (narrow) {
      board.classList.add('is-compact');
      board.style.left = `${Math.round((hero.offsetWidth - board.offsetWidth) / 2)}px`;
      board.style.top = `${off(watchEl).b + 18}px`;
      watchEl.style.marginBottom = `${board.offsetHeight + 36}px`;
    } else board.style.left = '';
    const H = hero.getBoundingClientRect();
    W = H.width; Hh = H.height; Hv = Math.min(Hh, innerHeight);
    heroTop = H.top + scrollY;
    f = Math.max(W * 0.5, Hv * 0.82, 640); // never zoomed out so far that the things end up behind the words
    cx = W / 2; cy = Hv * 0.47;
    k = walking ? LINES / Hv : Math.min(devicePixelRatio || 1, 1.5);
    for (const c of [canvas, mesh]) {
      c.width = Math.round(W * k);
      c.height = Math.round(Hh * k);
      c.style.width = `${W}px`;
      c.style.height = `${Hh}px`;
    }
    // The words: rings are never placed over them
    const vis = (el) => el && el.getBoundingClientRect().width > 0;
    const parts = [hero.querySelector('.hero__date'), hero.querySelector('.hero__name'), hero.querySelector('.hero__title'), hero.querySelector('.hero__watch'), ...hero.querySelectorAll('.toc')].filter(vis).map((el) => el.getBoundingClientRect());
    words = parts.map((r) => ({ l: r.left - H.left - 14, r: r.right - H.left + 14, t: r.top - H.top - 10, b: r.bottom - H.top + 10 }));
    // The axis label sits between the bar and the date; the board in the top right corner, under the bar
    const date = hero.querySelector('.hero__date').getBoundingClientRect();
    const ay = Math.max(78, (date.top - H.top) * 0.62);
    axis.style.top = `${ay}px`;
    if (!narrow) board.style.top = `${ay - 6}px`;
    // On smaller screens the board keeps only the count, the legend and the button, so it leaves the corner free
    board.classList.toggle('is-compact', narrow || W < 1240 || Hv < 760);
    // If the corner is too tight for it (the title runs under it), the board goes under the video links instead
    if (!narrow) {
      const B = board.getBoundingClientRect(), hit = parts.slice(0, 4).some((r) => B.left < r.right + 12 && B.bottom > r.top && B.top < r.bottom);
      if (hit) board.style.top = `${parts[3].bottom - H.top + 26}px`;
    }
    axisPill = axis.querySelector('b').offsetWidth + 24; axisLw = axisL.offsetWidth; axisRw = axisR.offsetWidth;
    boardLeft = narrow ? W : board.getBoundingClientRect().left - H.left;
    // The board is a rect the rings keep off, too
    { const B = board.getBoundingClientRect(); words.push({ l: B.left - H.left - 10, r: B.right - H.left + 10, t: B.top - H.top - 10, b: B.bottom - H.top + 10 }); }
    if (!pointerSeen) seamTo = W * 0.5;
    // Notes ("a new visit", "time's up") go with the board: under it when it sits in the corner, over it
    // when it sits above the contents (narrow), never on the contents themselves
    toast.classList.add('is-placed');
    toast.classList.toggle('is-right', !narrow);
    // Right-aligned by its right edge (a left edge at the far right would leave it no room to be wide);
    // over the board, at least as wide as the board so none of it shows round the sides
    toast.style.top = `${narrow ? board.offsetTop : board.offsetTop + board.offsetHeight + 10}px`;
    toast.style.left = narrow ? `${board.offsetLeft + board.offsetWidth / 2}px` : 'auto';
    toast.style.right = narrow ? '' : `${board.offsetParent.offsetWidth - board.offsetLeft - board.offsetWidth}px`;
    toast.style.minWidth = narrow ? `${board.offsetWidth}px` : '';
    toast.style.minHeight = narrow ? `${board.offsetHeight}px` : '';
    kick();
  };
  // Many resize events, one layout per frame
  let rz = 0;
  const resizeSoon = () => { if (!rz) rz = requestAnimationFrame(() => { rz = 0; resize(); }); };

  // ---------- Input ----------
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || !W) return;
    const y = e.clientY + scrollY - heroTop; // from cached numbers: no layout read per event
    if (y < 0 || y > Hh) return;
    pointerSeen = true;
    mx = e.clientX / W;
    my = y / Hv;
    seamTo = e.clientX;
    kick();
  }, { passive: true });
  board.querySelector('.wl-board__again').addEventListener('click', () => goVisit(visit + 1));
  // Leave and come back: a new visit, and a new guess, said out loud so the change doesn't look like a glitch.
  // Leaving is hiding the tab or leaving the browser window (Chrome keeps a page "visible" when you switch
  // apps). Only a real absence counts: a quick flick between tabs, or a prerendered page being shown, doesn't.
  let awayAt = 0;
  const leave = () => { if (!awayAt) awayAt = performance.now(); };
  const back = () => {
    if (!awayAt) return;
    const gone = performance.now() - awayAt;
    awayAt = 0;
    if (!ready || gone < 1500) return;
    goVisit(visit + 1);
    if (onScreen) say('You left and came back: that counts as going in again. Same photos, new guesses.', '离开再回来，算又进了一次。照片没变，它编的换了。');
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? leave() : back()));
  addEventListener('blur', leave);
  addEventListener('focus', back);

  const say = (en, zh) => {
    toast.innerHTML = both(en, zh);
    toast.classList.add('is-on');
    clearTimeout(say.t);
    say.t = setTimeout(() => toast.classList.remove('is-on'), 3800);
  };
  const endWalk = (timeUp) => {
    walking = false;
    keys.clear();
    hero.classList.remove('is-walking');
    clockEl.textContent = '';
    resize();
    if (timeUp) say('Frameboy session over: 60 seconds is the limit.', 'Frameboy 一次最多 60 秒，时间到了。');
  };
  // W A S D or the arrows (shared/keys.js). An arrow is left alone when what has focus uses arrows itself
  // (a slider, tabs, a field), and taken from the page (no scrolling) when it walks.
  const OWN_ARROWS = 'input, select, textarea, [contenteditable], [role="slider"], [role="tab"], [role="listbox"], [role="menu"]';
  addEventListener('keydown', (e) => {
    const key = arrow(e);
    if (!key || e.metaKey || e.ctrlKey || e.altKey || narrow || still || !ready) return;
    if (e.key === key && e.target.closest?.(OWN_ARROWS)) return;
    if (scrollY > heroTop + Hh - innerHeight * 0.5) return; // only while the hero is on screen
    if (e.key === key) e.preventDefault();
    keys.add(key);
    if (!walking) { walking = true; walkLeft = SESSION; hero.classList.add('is-walking'); resize(); }
    kick();
  });
  addEventListener('keyup', (e) => keys.delete(released(e)));
  addEventListener('blur', () => keys.clear());

  // ---------- Drawing ----------
  const CORNERS = [[0, 1, 2], [3, 1, 2], [3, 4, 2], [0, 4, 2], [0, 1, 5], [3, 1, 5], [3, 4, 5], [0, 4, 5]];
  const corners = (bx, d = 0) => CORNERS.map(([i, j, l]) => [bx[i] + (i < 3 ? -d : d), bx[j] + (j < 3 ? -d : d), bx[l] + (l < 3 ? -d : d)]);
  const EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  const TRIS = EDGES.concat([[0, 2], [4, 6], [0, 7], [1, 6], [3, 6], [0, 5]]);
  // Each box's corners and collision box are worked out once, not per frame
  const prep = () => owners.forEach((o) => { o.c8 = o.boxes.map((b) => corners(b)); o.cb = o.all && corners(o.all, 0.04); });
  // The shell's triangle grid, as a list of segments
  const GRID = [];
  for (let z = RZ0; z <= RZ1; z += 1) GRID.push([[-RX, 0, z], [RX, 0, z]], [[-RX, RY, z], [RX, RY, z]], [[-RX, 0, z], [-RX, RY, z]], [[RX, 0, z], [RX, RY, z]]);
  for (let x = -RX; x <= RX; x += 1) GRID.push([[x, 0, RZ0], [x, 0, RZ1]], [[x, RY, RZ0], [x, RY, RZ1]], [[x, 0, RZ1], [x, RY, RZ1]]);
  for (let y = 0; y <= RY; y += 1) GRID.push([[-RX, y, RZ0], [-RX, y, RZ1]], [[RX, y, RZ0], [RX, y, RZ1]], [[-RX, y, RZ1], [RX, y, RZ1]]);
  for (let z = RZ0; z < RZ1; z += 1) for (let x = -RX; x < RX; x += 1) GRID.push([[x, 0, z], [x + 1, 0, z + 1]]);
  for (let z = RZ0; z < RZ1; z += 1) for (let y = 0; y < RY; y += 1) GRID.push([[-RX, y, z], [-RX, y + 1, z + 1]], [[RX, y, z], [RX, y + 1, z + 1]]);
  for (let x = -RX; x < RX; x += 1) for (let y = 0; y < RY; y += 1) GRID.push([[x, y, RZ1], [x + 1, y + 1, RZ1]]);
  // The three photo cameras, as segments
  const SHOT_LINES = [];
  SHOTS.forEach((s) => {
    const d = [AIM[0] - s[0], AIM[1] - s[1], AIM[2] - s[2]], L = Math.hypot(...d);
    const fw = d.map((v) => v / L), h = Math.hypot(fw[2], fw[0]), rt = [fw[2] / h, 0, -fw[0] / h];
    const up = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]];
    const c = [0, 1, 2].map((i) => s[i] + fw[i] * 0.32);
    const q = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [0, 1, 2].map((i) => c[i] + rt[i] * 0.17 * a + up[i] * 0.12 * b));
    q.forEach((v, i) => SHOT_LINES.push([s, v], [v, q[(i + 1) % 4]]));
  });

  const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  let last = performance.now(), raf = 0, onScreen = true;
  const ringState = ringEls.map(() => ({ on: false, x: 0, y: 0, r: 0 }));

  const frame = (now) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const light = !document.documentElement.classList.contains('dark');
    const age = (now - born) / 1000;
    let busy = age < 3.2 || walking; // the opening, and walking, always draw

    // Pointer, seam, walking
    if (!pointerSeen && age > 1.6) {
      const auto = touch || narrow;
      seamTo = auto ? W * (0.5 + 0.22 * Math.sin((age - 1.6) * 0.45)) : W * 0.5;
      if (auto && !still) busy = true;
    }
    if (age > 1.3 || still) seam += (seamTo - seam) * (still ? 1 : Math.min(1, dt * 7));
    yawS += ((mx - 0.5) * 0.2 - yawS) * Math.min(1, dt * 3);
    pitchS += ((my - 0.5) * -0.06 - pitchS) * Math.min(1, dt * 3);
    if (Math.abs(seamTo - seam) > 0.3 || Math.abs((mx - 0.5) * 0.2 - yawS) > 0.0005 || Math.abs((my - 0.5) * -0.06 - pitchS) > 0.0005) busy = true;
    if (walking) {
      walkLeft -= dt;
      const fw = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0), st = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      const yaw = cam.yaw, v = 1.7 * dt;
      cam.x = Math.max(-3.5, Math.min(3.5, cam.x + (Math.sin(yaw) * fw + Math.cos(yaw) * st) * v));
      cam.z = Math.max(-0.8, Math.min(9.2, cam.z + (Math.cos(yaw) * fw - Math.sin(yaw) * st) * v));
      const left = `0:${String(Math.max(0, Math.ceil(walkLeft))).padStart(2, '0')} · 768×432`;
      if (clockEl.textContent !== left) clockEl.textContent = left;
      if (walkLeft <= 0) endWalk(true);
    } else if (Math.abs(cam.x - HOME[0]) + Math.abs(cam.z - HOME[2]) > 0.001) {
      cam.x += (HOME[0] - cam.x) * Math.min(1, dt * 1.6);
      cam.z += (HOME[2] - cam.z) * Math.min(1, dt * 1.6);
      busy = true;
    }
    cam.yaw = yawS;
    cam.pitch = pitchS;
    cs = Math.cos(cam.yaw); sn = Math.sin(cam.yaw); cp = Math.cos(cam.pitch); sp = Math.sin(cam.pitch);

    // Things fading in and out between visits
    owners.forEach((o, i) => {
      if (o.a !== o.to) { busy = true; o.a += Math.sign(o.to - o.a) * Math.min(Math.abs(o.to - o.a), dt * (o.to ? 0.9 : 1.8)); }
      if (still) o.a = o.to;
      aBuf[i] = o.a;
    });
    // The stranger walks in from the doorway and out through the right-hand wall, then again
    const man = owners[manIndex];
    let bob = 0;
    if (man.a > 0) {
      const t = still ? 0.12 : ((now - (man.born || 0)) / 1000 % 11) / 7;
      const u = Math.min(1, t);
      man.pos = [1.0 + (4.9 - 1.0) * u, 0, 10.1 + (6.4 - 10.1) * u];
      man.gone = t >= 1; // out through the wall: hidden until he loops
      bob = still ? 0 : Math.abs(Math.sin(now / 260)) * 0.03;
      if (!still) busy = true;
    }

    // Splats, on the GPU
    if (gl) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3f(U.uCam, cam.x, cam.y, cam.z);
      gl.uniform4f(U.uRot, cs, sn, cp, sp);
      gl.uniform2f(U.uC, cx, cy);
      gl.uniform2f(U.uSize, W, Hh);
      gl.uniform1f(U.uF, f);
      gl.uniform1f(U.uK, k);
      gl.uniform1f(U.uDim, light ? 1 : 0.78);
      gl.uniform1f(U.uBase, light ? 0.8 : 0.7);
      gl.uniform1fv(U.uA, aBuf);
      gl.uniform3f(U.uMan, man.pos[0], bob, man.pos[2]);
      gl.uniform1f(U.uManHide, man.gone ? 1 : 0);
      gl.uniform1f(U.uSeam, seam * k);
      gl.drawArrays(gl.POINTS, 0, count);
    }

    // Mesh: right of the seam. The shell as a triangulated grid, each thing as triangles plus its collision box
    const ink = light ? '20,20,19' : '255,255,255';
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, W, Hh);
    ctx.save();
    ctx.beginPath();
    ctx.rect(seam, 0, W - seam, Hh);
    ctx.clip();
    ctx.lineWidth = 1;
    const ga = ease(owners[0].a);
    ctx.strokeStyle = `rgba(${ink},${0.13 * ga})`;
    ctx.beginPath();
    for (const [a, b] of GRID) line(a, b);
    ctx.stroke();
    for (let oi = 1; oi < owners.length; oi++) {
      const o = owners[oi];
      if (o.a < 0.02 || o.gone) continue;
      const [ox, , oz] = o.k === 'stranger' ? o.pos : [0, 0, 0];
      if (o.k === 'stranger' && ox > RX) continue;
      const a = ease(o.a);
      ctx.strokeStyle = `rgba(${ink},${0.55 * a})`;
      ctx.beginPath();
      for (const c of o.c8) for (const [i, j] of TRIS) line(c[i], c[j], ox, 0, oz);
      ctx.stroke();
      // One collision box per thing, round all its parts
      ctx.strokeStyle = o.hue;
      ctx.globalAlpha = 0.85 * a;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (const [i, j] of EDGES) line(o.cb[i], o.cb[j], ox, 0, oz);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // The three photo cameras, on both sides
    ctx.strokeStyle = `rgba(${ink},${0.7 * ga})`;
    ctx.beginPath();
    for (const [a, b] of SHOT_LINES) line(a, b);
    ctx.stroke();
    // The seam itself
    if (seam > 1 && seam < W - 1) {
      const sg = ctx.createLinearGradient(0, 0, 0, Hv);
      sg.addColorStop(0, `rgba(${ink},0)`);
      sg.addColorStop(0.15, `rgba(${ink},0.55)`);
      sg.addColorStop(0.85, `rgba(${ink},0.35)`);
      sg.addColorStop(1, `rgba(${ink},0)`);
      ctx.fillStyle = sg;
      ctx.fillRect(Math.round(seam), 0, 1, Hv);
    }
    // The labels each side of the pill drop out where they would run off the edge or under the board
    axis.style.translate = `calc(${seam}px - 50%) 0`;
    const room = narrow ? W - 16 : boardLeft - 14;
    axis.classList.toggle('is-on', seam > 60 && seam < room - axisPill / 2);
    axisL.classList.toggle('is-off', seam - axisPill / 2 - axisLw < 16);
    axisR.classList.toggle('is-off', seam + axisPill / 2 + axisRw > room);

    // Rings round the made-up things, kept off the words. DOM written only when something moved.
    ringEls.forEach((el, i) => {
      const o = owners[SEEN.length + 1 + i], st = ringState[i];
      let show = o.to === 1 && o.a > 0.6 && !o.gone; // leaving this visit: the ring goes at once, with the count
      if (show) {
        const [ox, , oz] = o.k === 'stranger' ? o.pos : [0, 0, 0];
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, behind = false;
        for (const c of o.cb) {
          view(c[0] + ox, c[1], c[2] + oz);
          if (vz < NEAR) { behind = true; break; }
          const sx = cx + (f * vx) / vz, sy = cy - (f * vy) / vz;
          x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
        }
        const rx = (x0 + x1) / 2, ry = (y0 + y1) / 2, rr = Math.max(24, Math.min(80, Math.max(x1 - x0, y1 - y0) * 0.4 + 8));
        const onWords = words.some((w) => rx + rr * 0.75 > w.l && rx - rr * 0.75 < w.r && ry + rr * 0.75 > w.t && ry - rr * 0.75 < w.b);
        show = !behind && !onWords && rx > rr && rx < W - rr && ry > 60 && ry < Hv - 40;
        if (show && (Math.abs(rx - st.x) > 0.25 || Math.abs(ry - st.y) > 0.25 || Math.abs(rr - st.r) > 0.5)) {
          st.x = rx; st.y = ry; st.r = rr;
          el.style.translate = `${rx}px ${ry}px`;
          el.style.setProperty('--r', `${rr}px`);
          el.dataset.side = rx > W * 0.6 ? 'r' : rx < W * 0.4 ? 'l' : '';
          el.toggleAttribute('data-up', ry > Hv * 0.55);
        }
      }
      if (show !== st.on) { st.on = show; el.classList.toggle('is-on', show); }
    });

    // Nothing moving: stop, and wait for the pointer, a key, a visit or a resize to start again
    if (busy && onScreen && !document.hidden) raf = requestAnimationFrame(frame);
  };
  function kick() { if (ready && !raf && onScreen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  // Build after the page has painted, so the words show first and the points never hold them up
  const start = () => {
    build();
    manIndex = owners.findIndex((o) => o.k === 'stranger');
    prep();
    setupGL();
    ready = true;
    born = performance.now();
    resize();
    seam = W; // starts all splats; the seam slides in after the room has gathered
    goVisit(0);
    if (still) seam = seamTo;
    // Again once the words have finished sliding in: the first pass measured them mid-slide
    setTimeout(resizeSoon, 2300);
    addEventListener('resize', resizeSoon, { passive: true });
    document.fonts?.ready.then(resizeSoon);
    new MutationObserver(resizeSoon).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang'] });
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; kick(); }).observe(hero);
    document.addEventListener('visibilitychange', kick);
    new MutationObserver(kick).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    kick();
  };
  whenShown(() => (window.requestIdleCallback || ((fn) => setTimeout(fn, 1)))(start, { timeout: 400 }));
}
