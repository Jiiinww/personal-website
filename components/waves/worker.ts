// The waves off the page's main thread: CanvasBackground hands its canvas over (OffscreenCanvas) and then
// only passes on the window's size, the pointer and the theme. However long a frame of waves takes, the
// page itself (scrolling, clicks, the other animations) never waits for it.
import { createWaves, type Waves } from './sim';

type Msg =
  | { type: 'init'; canvas: OffscreenCanvas; w: number; h: number; dpr: number; dark: boolean; seed: number }
  | { type: 'resize'; w: number; h: number; dpr: number }
  | { type: 'pointer'; x: number; y: number }
  | { type: 'dark'; dark: boolean }
  | { type: 'rest'; on: boolean }
  | { type: 'tick'; time: number };

const scope = self as unknown as {
  requestAnimationFrame?: (cb: (t: number) => void) => number;
  postMessage: (m: unknown) => void;
  onmessage: ((e: MessageEvent<Msg>) => void) | null;
};
let waves: Waves | null = null;
let rest = (_on: boolean) => {};

scope.onmessage = (e) => {
  const m = e.data;
  if (m.type === 'init') {
    const ctx = m.canvas.getContext('2d');
    if (!ctx) { scope.postMessage({ type: 'failed' }); return; }
    waves = createWaves(m.canvas, ctx, m.seed);
    waves.dark = m.dark;
    waves.resize(m.w, m.h, m.dpr);
    // Frames from the worker's own clock where it has one (Chrome, Firefox); otherwise the page sends a
    // tick each frame (one tiny message: the page does none of the work)
    const raf = scope.requestAnimationFrame?.bind(self);
    if (raf) {
      let on = true, queued = true;
      const loop = (t: number) => { queued = on; if (!on) return; raf(loop); waves!.frame(t); };
      rest = (r) => { on = !r; if (on && !queued) { queued = true; raf(loop); } };
      raf(loop);
    }
    scope.postMessage({ type: 'ready', ownClock: !!raf });
    return;
  }
  if (!waves) return;
  if (m.type === 'resize') waves.resize(m.w, m.h, m.dpr);
  else if (m.type === 'pointer') waves.pointer(m.x, m.y);
  else if (m.type === 'dark') waves.dark = m.dark;
  else if (m.type === 'rest') rest(m.on);
  else if (m.type === 'tick') waves.frame(m.time);
};
