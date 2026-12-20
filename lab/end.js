// The foot of every Lab piece: a small toy that takes you back to the top. Each piece builds its own in
// lab/<slug>/end.js (styles in lab/<slug>/end.css), drawn from its hero, on top of what is here:
// - mountEnd() puts the block between the article and the "All entries / Home" links.
// - goTop() is the trip up: one eased scroll (any wheel, touch or key stops it). The hero is left exactly as
//   it was (no second entrance, no restart: nothing flashes); only the keyboard focus moves to the title.

export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const both = (en, zh) => `<span data-l="en" lang="en">${en}</span><span data-l="zh" lang="zh-CN">${zh}</span>`;
export const lang = () => (document.documentElement.dataset.lang === 'zh' ? 'zh' : 'en');

// key: the piece's two-letter prefix. hint: one line under the toy, [en, zh], saying what to do.
export const mountEnd = (key, hint) => {
  const end = document.createElement('section');
  end.className = `end end--${key}`;
  end.setAttribute('aria-labelledby', `end-${key}`);
  end.innerHTML = `<p class="end__kick" id="end-${key}">${both('Back to the top', '回到开头')}</p>
    <div class="end__toy"></div>
    <p class="end__hint">${both(hint[0], hint[1])}</p>`;
  const foot = document.querySelector('.post__end');
  if (foot) foot.before(end);
  else document.querySelector('main')?.append(end);
  return { end, toy: end.querySelector('.end__toy') };
};

// Call `fn` once, the first time the block is mostly on screen (used for each toy's one hint of how it moves).
export const onSeen = (el, fn, threshold = 0.6) => {
  const io = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); }
  }, { threshold });
  io.observe(el);
};

// Is the element on screen (or near it)? `cb(on)` on every change.
export const watchSeen = (el, cb, rootMargin = '200px') => {
  new IntersectionObserver((es) => cb(es[es.length - 1].isIntersecting), { rootMargin }).observe(el);
};

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const STOP_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
let trip = 0;

// Arrived: the keyboard starts at the top too. Focus only; nothing on screen changes
const land = () => {
  const name = document.querySelector('.hero .hero__name');
  if (name) {
    name.tabIndex = -1;
    name.focus({ preventScroll: true });
  }
};

// Scroll to the top. `instant`: jump (for toys that cover the screen while the page moves).
// Resolves on arrival, or as soon as the reader takes over the scroll.
export const goTop = ({ instant = false } = {}) => new Promise((resolve) => {
  const id = ++trip;
  const from = scrollY;
  if (instant || still || from < 2) {
    scrollTo({ top: 0, behavior: 'instant' });
    land();
    resolve(true);
    return;
  }
  // Longer pages take a little longer, never so long that it drags
  const dur = Math.min(1700, 650 + Math.sqrt(from) * 6.5);
  const t0 = performance.now();
  const stop = (e) => {
    if (e.type === 'keydown' && (e.repeat || !STOP_KEYS.has(e.key))) return;
    trip++;
  };
  const off = () => ['wheel', 'touchstart', 'keydown'].forEach((t) => removeEventListener(t, stop));
  ['wheel', 'touchstart', 'keydown'].forEach((t) => addEventListener(t, stop, { passive: true }));
  const step = (now) => {
    if (id !== trip) { off(); resolve(false); return; }
    const t = Math.min(1, (now - t0) / dur);
    scrollTo({ top: from * (1 - ease(t)), behavior: 'instant' });
    if (t < 1) requestAnimationFrame(step);
    else { off(); land(); resolve(true); }
  };
  requestAnimationFrame(step);
});
