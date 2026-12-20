import { createWaves } from './sim';

// Puts the wave canvas into an element and keeps it going. rest(true) holds it still while nothing of it shows.
// Plain DOM, no React: the Lab pages use it too, and would otherwise load React for one canvas.
// The waves themselves (simulation and drawing) are in sim.ts. Where the browser can (OffscreenCanvas and module
// workers: current Chrome, Safari, Firefox) they run in a worker (worker.ts), so the page's own main thread never
// spends a moment on them; elsewhere, or if the worker fails to start, the same code runs here on the page.
// This file only makes the canvas and passes on the window's size, the pointer and the theme.
export interface WavesHandle { stop: () => void; rest: (on: boolean) => void }

export function mountWaves(host: HTMLElement): WavesHandle {
  const root = document.documentElement;
  const isDark = () => root.classList.contains('dark');
  const size = () => ({ w: window.innerWidth, h: window.innerHeight, dpr: window.devicePixelRatio || 1 });
  // A canvas made here, not in JSX: a canvas can be handed to a worker only once, and React (StrictMode in
  // development) may run this effect twice on the same element
  const makeCanvas = () => {
    const c = document.createElement('canvas');
    c.className = 'block w-full h-full';
    host.append(c);
    return c;
  };
  // Reads stop and rest when called: the fallback may have replaced them since
  const handle = (): WavesHandle => ({
    stop: () => { stop(); canvas.remove(); },
    rest: (on) => { if (on !== resting) { resting = on; rest(on); } },
  });
  const fitCss = (c: HTMLCanvasElement) => { c.style.width = `${window.innerWidth}px`; c.style.height = `${window.innerHeight}px`; };

  let stop = () => {};
  let resting = false, rest = (_on: boolean) => {};
  let canvas = makeCanvas();
  fitCss(canvas);

  // ---- On the page (the fallback) ----
  const onPage = () => {
    canvas.remove();
    canvas = makeCanvas();
    fitCss(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const waves = createWaves(canvas, ctx, Math.random());
    const s = size();
    waves.resize(s.w, s.h, s.dpr);
    let raf = 0;
    const loop = (t: number) => { raf = requestAnimationFrame(loop); waves.dark = isDark(); waves.frame(t); };
    rest = (on) => { cancelAnimationFrame(raf); if (!on) raf = requestAnimationFrame(loop); };
    rest(resting);
    const onResize = () => { const r = size(); fitCss(canvas); waves.resize(r.w, r.h, r.dpr); };
    const onPointer = (e: PointerEvent) => waves.pointer(e.clientX, e.clientY);
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointer);
    stop = () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointer);
    };
  };

  // ---- In a worker ----
  const canWork = typeof Worker !== 'undefined' && 'transferControlToOffscreen' in canvas;
  if (!canWork) onPage();
  else {
    let worker: Worker;
    try {
      worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    } catch {
      onPage();
      return handle();
    }
    let ready = false, gone = false, tick = 0;
    const give = () => { if (!gone) { gone = true; worker.terminate(); detach(); onPage(); } };
    const onResize = () => { const s = size(); fitCss(canvas); worker.postMessage({ type: 'resize', ...s }); };
    const onPointer = (e: PointerEvent) => worker.postMessage({ type: 'pointer', x: e.clientX, y: e.clientY });
    const themeWatch = new MutationObserver(() => worker.postMessage({ type: 'dark', dark: isDark() }));
    const detach = () => {
      cancelAnimationFrame(tick);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointer);
      themeWatch.disconnect();
    };
    worker.onmessage = (e) => {
      if (e.data?.type === 'failed') { give(); return; }
      if (e.data?.type !== 'ready') return;
      ready = true;
      // No clock in the worker (older Safari): the page sends the frame times, nothing more
      if (!e.data.ownClock) {
        const loop = (t: number) => { tick = requestAnimationFrame(loop); if (!resting) worker.postMessage({ type: 'tick', time: t }); };
        tick = requestAnimationFrame(loop);
      }
    };
    // A worker that cannot load (blocked, unsupported) before it has drawn anything: draw here instead
    worker.onerror = () => { if (!ready) give(); };
    rest = (on) => worker.postMessage({ type: 'rest', on });
    const offscreen = canvas.transferControlToOffscreen();
    const s = size();
    worker.postMessage({ type: 'init', canvas: offscreen, ...s, dark: isDark(), seed: Math.random() }, [offscreen]);
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointer);
    themeWatch.observe(root, { attributes: true, attributeFilter: ['class'] });
    stop = () => { if (!gone) { gone = true; detach(); worker.terminate(); } };
  }

  return handle();
}
