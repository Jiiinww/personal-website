// The waves behind the homepage and the Lab pages: the simulation and the drawing, with no DOM in it, so the
// same code runs in a worker (worker.ts, on an OffscreenCanvas) or, where that is not available, on the page.
//
// The look is the original's exactly (same grid, rings, gaps, noise and cursor spring; checked pixel for
// pixel against it); only the work is arranged differently, because this runs on every frame:
// - What never changes for a point (its distance and angle from the centre, its noise, hence its sharpness,
//   amplitude and centre mask) is worked out once when the grid is built, not on every frame.
// - Points live in flat typed arrays: no objects made per point or per segment, so nothing for the garbage
//   collector to stop for.
// - A crest too small to see (under 0.01 px) skips Math.pow; a point the cursor has let go of stops being
//   simulated once it is still; the cursor's push is skipped while the mouse is not moving.
// - A run of points nothing has moved is a straight piece of its grid line: drawn as one segment, not dozens.
// - At most ~60 updates a second: the waves move with the clock, so a 120 Hz screen shows the same motion
//   for half the work, and the cursor spring behaves the same on every screen.

// --- CONFIGURATION ---
const config = {
  // Automatic Wave Settings
  waveSpeed: 0.002,
  waveFreq: 0.025,
  waveAmplitude: 30, 

  // Base sharpness (will be modulated by noise now)
  waveSharpness: 15, 

  // Wave Life Settings (Randomized disappearance)
  minWaveLife: 200,      // Minimum distance a wave travels before disappearing
  maxWaveLife: 1600,     // Maximum distance (some will go off screen)
  waveLifeFade: 500,     // Distance over which the wave fades out smoothly

  // Ring Gap Settings (New: Broken line aesthetic)
  ringGapMaxChance: 0.15, // Up to 15% of a ring can be missing (varies per ring)

  // Grid Settings
  xGap: 12,              
  yGap: 12,

  // Mouse Interaction Settings
  mouseRadius: 100,      
  mouseStrength: 0.0005,
  friction: 0.9,
  tension: 0.01
};

// --- NOISE CLASS ---
class Noise {
  grad3: { x: number; y: number; z: number }[];
  perm: number[];
  gradP: { x: number; y: number; z: number }[];

  constructor(seed = 0) {
    this.grad3 = [
      { x: 1, y: 1, z: 0 }, { x: -1, y: 1, z: 0 }, { x: 1, y: -1, z: 0 }, { x: -1, y: -1, z: 0 },
      { x: 1, y: 0, z: 1 }, { x: -1, y: 0, z: 1 }, { x: 1, y: 0, z: -1 }, { x: -1, y: 0, z: -1 },
      { x: 0, y: 1, z: 1 }, { x: 0, y: -1, z: 1 }, { x: 0, y: 1, z: -1 }, { x: 0, y: -1, z: -1 }
    ];
    this.perm = new Array(512);
    this.gradP = new Array(512);
    this.seed(seed);
  }

  seed(seed: number) {
    if (seed > 0 && seed < 1) seed *= 65536;
    seed = Math.floor(seed);
    if (seed < 256) seed |= seed << 8;
    for (let i = 0; i < 256; i++) {
      let v;
      if (i & 1) v = (151 ^ (seed & 255));
      else v = (160 ^ ((seed >> 8) & 255));
      this.perm[i] = this.perm[i + 256] = v;
      this.gradP[i] = this.gradP[i + 256] = this.grad3[v % 12];
    }
  }

  dot(g: { x: number; y: number }, x: number, y: number) {
    return g.x * x + g.y * y;
  }

  // Standard 2D Simplex Noise
  simplex2(xin: number, yin: number) {
    let n0, n1, n2;
    const F2 = 0.5 * (Math.sqrt(3.0) - 1.0);
    const s = (xin + yin) * F2;
    const i = Math.floor(xin + s);
    const j = Math.floor(yin + s);
    const G2 = (3.0 - Math.sqrt(3.0)) / 6.0;
    const t = (i + j) * G2;
    const X0 = i - t;
    const Y0 = j - t;
    const x0 = xin - X0;
    const y0 = yin - Y0;
    
    let i1, j1;
    if (x0 > y0) { i1 = 1; j1 = 0; }
    else { i1 = 0; j1 = 1; }
    
    const x1 = x0 - i1 + G2;
    const y1 = y0 - j1 + G2;
    const x2 = x0 - 1.0 + 2.0 * G2;
    const y2 = y0 - 1.0 + 2.0 * G2;
    
    const ii = i & 255;
    const jj = j & 255;
    const gi0 = this.perm[ii + this.perm[jj]] % 12;
    const gi1 = this.perm[ii + i1 + this.perm[jj + j1]] % 12;
    const gi2 = this.perm[ii + 1 + this.perm[jj + 1]] % 12;
    
    let t0 = 0.5 - x0 * x0 - y0 * y0;
    if (t0 < 0) n0 = 0.0;
    else {
      t0 *= t0;
      n0 = t0 * t0 * this.dot(this.grad3[gi0], x0, y0);
    }
    
    let t1 = 0.5 - x1 * x1 - y1 * y1;
    if (t1 < 0) n1 = 0.0;
    else {
      t1 *= t1;
      n1 = t1 * t1 * this.dot(this.grad3[gi1], x1, y1);
    }
    
    let t2 = 0.5 - x2 * x2 - y2 * y2;
    if (t2 < 0) n2 = 0.0;
    else {
      t2 *= t2;
      n2 = t2 * t2 * this.dot(this.grad3[gi2], x2, y2);
    }
    
    // Scale to [-1, 1]
    return 70.0 * (n0 + n1 + n2);
  }
}

const RING_EPS = 0.19; // pow(0.19, 5) * 33 px (the largest amplitude) < 0.01 px: below that a crest is invisible
const REST = 1e-3; // a cursor offset and speed below this (device px) is at rest
export const MIN_FRAME = 1000 / 72; // draw at most every ~14 ms: every frame at 60 Hz, every other one at 120 Hz

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Surface = HTMLCanvasElement | OffscreenCanvas;

export interface Waves {
  /** The window's size in CSS px and its device pixel ratio: sizes the canvas and rebuilds the grid */
  resize(w: number, h: number, dpr: number): void;
  /** The pointer's position in CSS px */
  pointer(x: number, y: number): void;
  dark: boolean;
  /** One frame at this time (ms); skipped if the last one was under MIN_FRAME ago */
  frame(time: number): void;
}

export function createWaves(canvas: Surface, ctx: Ctx, seed: number): Waves {
  const noise = new Noise(seed);
  const mouse = { x: 0, y: 0, lastX: 0, lastY: 0, distance: 0, angle: 0 };
  let width = 0, height = 0, dpr = 1, cols = 0, rows = 0, n = 0;
  // Per point, fixed: base position, column and row, distance from the centre and the unit vector out to
  // it, sharpness, and amplitude times the centre mask
  let px = new Float64Array(0), py = px, dist = px, ux = px, uy = px, sharp = px, amp = px;
  let col = new Uint16Array(0), row = col;
  // Per point, live: the cursor spring (offset, speed), the drawn offset; visible, moved, spring awake
  let cx = px, cy = px, cvx = px, cvy = px, ox = px, oy = px;
  let vis = new Uint8Array(0), moved = vis, awake = vis;

  const createLines = () => {
    cols = Math.ceil((width + 200) / config.xGap) + 1;
    rows = Math.ceil((height + 30) / config.yGap) + 1;
    n = cols * rows;
    const startX = (width - (cols - 1) * config.xGap) / 2;
    const startY = (height - (rows - 1) * config.yGap) / 2;
    px = new Float64Array(n); py = new Float64Array(n); dist = new Float64Array(n);
    ux = new Float64Array(n); uy = new Float64Array(n); sharp = new Float64Array(n); amp = new Float64Array(n);
    col = new Uint16Array(n); row = new Uint16Array(n);
    cx = new Float64Array(n); cy = new Float64Array(n); cvx = new Float64Array(n); cvy = new Float64Array(n);
    ox = new Float64Array(n); oy = new Float64Array(n);
    vis = new Uint8Array(n); moved = new Uint8Array(n); awake = new Uint8Array(n);
    for (let i = 0, k = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++, k++) {
        const x = startX + config.xGap * i, y = startY + config.yGap * j;
        const dx = x - width / 2, dy = y - height / 2, d = Math.hypot(dx, dy);
        const a = Math.atan2(dy, dx);
        const v = (noise.simplex2(x * 0.0015, y * 0.0015) + 1) / 2; // natural variance
        px[k] = x; py[k] = y; col[k] = i; row[k] = j; dist[k] = d;
        ux[k] = Math.cos(a); uy[k] = Math.sin(a);
        sharp[k] = 5 + v * 20;
        amp[k] = config.waveAmplitude * (0.5 + 0.6 * v) * Math.min(1, d / 150);
      }
    }
  };

  // Each ring's own random life span and share of gaps, worked out once per ring per frame
  const ringMax: number[] = [], ringGap: number[] = [];
  const movePoints = (time: number) => {
    const t = time * config.waveSpeed, freq = config.waveFreq;
    const lifeSpan = config.maxWaveLife - config.minWaveLife, fade = config.waveLifeFade;
    const ringBase = Math.floor((-t + Math.PI / 2) / (Math.PI * 2)); // the ring at distance 0
    ringMax.length = 0; ringGap.length = 0;
    const pushing = mouse.distance > 0;
    const R = Math.max(200, mouse.distance);
    const kx = Math.cos(mouse.angle) * R * mouse.distance * config.mouseStrength;
    const ky = Math.sin(mouse.angle) * R * mouse.distance * config.mouseStrength;
    const tension = config.tension, friction = config.friction, gapMax = config.ringGapMaxChance;

    for (let k = 0; k < n; k++) {
      const d = dist[k];
      // --- AUTOMATIC WAVE ---
      const phase = d * freq - t;
      const ringID = Math.floor((phase + Math.PI / 2) / (Math.PI * 2));
      const r = ringID - ringBase;
      let maxDist = ringMax[r];
      if (maxDist === undefined) {
        const ringSeed = Math.sin(ringID * 12.9898) * 43758.5453;
        maxDist = ringMax[r] = config.minWaveLife + (ringSeed - Math.floor(ringSeed)) * lifeSpan;
        const densitySeed = Math.abs(Math.sin(ringID * 37.123) * 43758.5453);
        ringGap[r] = (densitySeed - Math.floor(densitySeed)) * gapMax;
      }
      const pointSeed = Math.abs(Math.sin(ringID * 78.233 + col[k] * 12.989 + row[k] * 37.719) * 43758.5453);
      vis[k] = pointSeed - Math.floor(pointSeed) >= ringGap[r] ? 1 : 0;

      let disp = 0;
      if (d <= maxDist) {
        const raw = (Math.sin(phase) + 1) / 2;
        if (raw >= RING_EPS) {
          const life = d > maxDist - fade ? (maxDist - d) / fade : 1;
          disp = Math.pow(raw, sharp[k]) * amp[k] * life;
        }
      }
      let x = ux[k] * disp, y = uy[k] * disp;

      // --- MOUSE INTERACTION ---
      if (pushing) {
        const mdx = px[k] - mouse.x, mdy = py[k] - mouse.y;
        if (mdx < R && mdx > -R && mdy < R && mdy > -R) {
          const mDist = Math.hypot(mdx, mdy);
          if (mDist < R) {
            const force = Math.cos(mDist * 0.001) * (1 - mDist / R);
            cvx[k] += kx * force;
            cvy[k] += ky * force;
            awake[k] = 1;
          }
        }
      }
      if (awake[k]) {
        // Restoring force (spring), then decay
        let vx = (cvx[k] - cx[k] * tension) * friction;
        let vy = (cvy[k] - cy[k] * tension) * friction;
        let sx = cx[k] + vx, sy = cy[k] + vy;
        if (Math.abs(sx) < REST && Math.abs(sy) < REST && Math.abs(vx) < REST && Math.abs(vy) < REST) {
          sx = sy = vx = vy = 0; awake[k] = 0;
        }
        cvx[k] = vx; cvy[k] = vy; cx[k] = sx; cy[k] = sy;
        x += sx; y += sy;
      }
      ox[k] = x; oy[k] = y;
      moved[k] = x !== 0 || y !== 0 ? 1 : 0;
    }
  };

  const drawLines = (dark: boolean) => {
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(20, 20, 20, 0.3)';
    ctx.lineWidth = 1;
    // Each column is one path; segment j joins point j to j + 1 when point j is visible. A segment that
    // starts at an unmoved point and goes on, unbroken, through unmoved points is one straight stretch of
    // the column, so the points inside it are skipped.
    for (let i = 0; i < cols; i++) {
      const base = i * rows, last = base + rows - 1;
      ctx.beginPath();
      let pen = false;
      for (let k = base; k < last; k++) {
        if (!vis[k]) { pen = false; continue; }
        if (!pen) { ctx.moveTo(px[k] + ox[k], py[k] + oy[k]); pen = true; }
        const m = k + 1;
        if (!moved[k] && !moved[m] && m < last && vis[m] && !moved[m + 1]) continue;
        ctx.lineTo(px[m] + ox[m], py[m] + oy[m]);
      }
      ctx.stroke();
    }
  };

  let lastDraw = -Infinity;
  const waves: Waves = {
    dark: false,
    resize(w, h, ratio) {
      dpr = ratio || 1;
      width = w * dpr; height = h * dpr;
      canvas.width = width; canvas.height = height;
      createLines();
    },
    pointer(x, y) {
      mouse.x = x * dpr;
      mouse.y = y * dpr;
    },
    frame(time) {
      if (time - lastDraw < MIN_FRAME) return;
      lastDraw = time;
      const dx = mouse.x - mouse.lastX;
      const dy = mouse.y - mouse.lastY;
      mouse.distance = Math.min(100, Math.hypot(dx, dy));
      mouse.angle = Math.atan2(dy, dx);
      mouse.lastX = mouse.x;
      mouse.lastY = mouse.y;
      movePoints(time);
      drawLines(waves.dark);
    },
  };
  return waves;
}
