// Lab pages are static HTML; this mounts the homepage's wave canvas behind them.
// The canvas sits behind the opening screen, which covers it. So it is
// fetched after the first scroll, or (where some of it shows from the start) when the browser is idle;
// never before the words and the opening animation.
const mount = document.getElementById('waves');
if (mount && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let started = false;
  const go = () => {
    if (started) return;
    started = true;
    removeEventListener('scroll', go);
    import('../components/waves/mount').then((m) => {
      const waves = m.mountWaves(mount.appendChild(document.createElement('div')));
      // On a phone the article fills the window from edge to edge: the waves rest while it does
      const sheets = document.querySelectorAll('.sheet');
      if (!sheets.length) return;
      let queued = false;
      const look = () => {
        queued = false;
        waves.rest([...sheets].some((s) => { const b = s.getBoundingClientRect(); return b.width > 0 && b.left <= 0 && b.right >= innerWidth && b.top <= 0 && b.bottom >= innerHeight; }));
      };
      const soon = () => { if (!queued) { queued = true; requestAnimationFrame(look); } };
      addEventListener('scroll', soon, { passive: true });
      addEventListener('resize', soon);
      look();
    });
  };
  addEventListener('scroll', go, { passive: true, once: true });
  // Where the opening screen fills the window (the articles) the waves are wholly hidden until a scroll,
  // so they wait for it: nothing runs behind the opening animation. Elsewhere, the browser's first idle moment.
  const hero = document.querySelector('.hero');
  const covered = !!hero && hero.getBoundingClientRect().bottom >= innerHeight && scrollY === 0;
  if (!covered) {
    const idle = (window as Window & { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (idle) idle(go, { timeout: 3500 });
    else setTimeout(go, 2500);
  }
}
