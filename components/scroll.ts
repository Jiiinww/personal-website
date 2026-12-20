import type Lenis from 'lenis';

// The homepage scrolls through Lenis (App.tsx). A browser smooth scroll (scrollTo / scrollIntoView with
// behavior: 'smooth') started while Lenis is still gliding after the wheel is undone by Lenis on its next frame,
// so a click on "About me" or "Hi!" just after scrolling went nowhere. Every scroll from code goes through here.
let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null) => { lenis = l; };

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Glide (or jump) to a height, an element's top, or the end of the page; onDone runs once it is there. */
export const glideTo = (target: number | HTMLElement | 'bottom', onDone?: () => void, jump = false) => {
  const instant = jump || still();
  if (lenis) {
    lenis.scrollTo(target, { force: true, immediate: instant, onComplete: () => onDone?.() });
    return;
  }
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const top = target === 'bottom' ? max : typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: Math.max(0, Math.min(max, top)), behavior: instant ? 'instant' : 'smooth' });
  if (onDone) window.setTimeout(onDone, instant ? 0 : 900);
};
