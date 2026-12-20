// The foot of the Opus piece (styles in end.css): the page as a film. The screen shows the "AI vs. CAPTCHA"
// still for where you are on the page (its 60 stills, one every 0.5 s, the same sheet as the hero's wall),
// so reading down the piece plays the film, and at the end it is on its last still. Under it, a bar with a
// tick at each section. Drag along it to look through the piece, let go to go there; "Rewind" runs it
// back to the start, VHS style, and the page goes up. It can't hear the rewind either.
import { mountEnd, goTop, both, still, watchSeen } from '../end.js';
import { arrow } from '../../shared/keys.js';

const ART = '/lab/opus-video-making/';
const COLS = 10, ROWS = 6, DUR = 30; // the stills sheet: 10 × 6, 0.5 s apart; the film is 30 s
const F0 = 1, F1 = 58; // the first and last still are black (fade in, fade out): the page runs from the CAPTCHA box to the end title
const DEAF = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 8.2a4.6 4.6 0 0 1 9.2 0c0 2.6-2.3 3.3-2.8 5.2-.4 1.6-1.4 2.8-3 2.8"/><path d="M8.6 8.4a2 2 0 0 1 4 0"/><path class="x" d="M3.5 3.5l13 13"/></svg>';
const REW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.5v9L2 8zM14.5 3.5v9l-6-4.5z"/></svg>';

const { end, toy } = mountEnd('op', [
  'Reading down the piece plays the film, one still for each point on the page. Drag the bar to jump to a section, or rewind to the start.',
  '往下读，这支片就跟着播，页面上每一处对应一张静帧。拖进度条跳到任意一节，按倒带回到开头。',
]);
toy.classList.add('op-end');
toy.innerHTML = `
  <div class="op-end__scr" aria-hidden="true">
    <i class="op-end__img"></i><i class="op-end__scan"></i>
    <span class="op-end__osd"><span class="op-end__osd-play">▶ PLAY</span><span class="op-end__osd-rew">◀◀ REW</span></span>
    <span class="op-end__where"></span>
    <span class="op-end__deaf">${DEAF}${both('Can’t hear this either', '倒带声它也听不见')}</span>
  </div>
  <div class="op-end__bar" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-label="Position in the piece">
    <i class="op-end__fill"></i><span class="op-end__ticks"></span><i class="op-end__head"></i>
  </div>
  <div class="op-end__row">
    <button type="button" class="op-end__rew">${REW}${both('Rewind to the start', '倒带回开头')}</button>
    <span class="op-end__tc"><b>0:00</b> / 0:${DUR}</span>
  </div>`;

const $ = (s) => toy.querySelector(s);
const img = $('.op-end__img'), where = $('.op-end__where'), bar = $('.op-end__bar'), ticksEl = $('.op-end__ticks');
const fill = $('.op-end__fill'), head = $('.op-end__head'), tcEl = $('.op-end__tc b'), rew = $('.op-end__rew');

// ---------- The page's sections, as points along the bar ----------
let marks = []; // { p, n, en, zh } for the sections of the language on screen
const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
const topOf = (el) => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };
const measure = () => {
  const lang = document.documentElement.dataset.lang === 'zh' ? 'zh' : 'en';
  const heads = [...document.querySelectorAll(`.sheet[data-l='${lang}'] > h2`)];
  const m = maxScroll();
  marks = heads.map((h, i) => ({ p: Math.min(1, Math.max(0, (topOf(h) - 90) / m)), n: i + 1, t: h.textContent.trim() }));
  ticksEl.innerHTML = marks.map((k) => `<i style="left:${(k.p * 100).toFixed(2)}%"></i>`).join('');
};
const markAt = (p) => { let k = null; for (const x of marks) if (x.p <= p + 0.002) k = x; return k; };

// ---------- Show a point of the piece ----------
let p = 1, shownFrame = -1;
const show = (q) => {
  p = Math.max(0, Math.min(1, q));
  const f = F0 + Math.round(p * (F1 - F0));
  if (f !== shownFrame) {
    shownFrame = f;
    img.style.backgroundPosition = `${((f % COLS) / (COLS - 1)) * 100}% ${(Math.floor(f / COLS) / (ROWS - 1)) * 100}%`;
  }
  const pc = `${(p * 100).toFixed(2)}%`;
  fill.style.width = pc;
  head.style.left = pc;
  const s = Math.round(p * DUR);
  tcEl.textContent = `0:${String(s).padStart(2, '0')}`;
  const k = markAt(p);
  const txt = k ? `[${k.n}] ${k.t}` : (document.documentElement.dataset.lang === 'zh' ? '[0] 开头' : '[0] The top');
  if (where.textContent !== txt) where.textContent = txt;
  bar.setAttribute('aria-valuenow', String(Math.round(p * 100)));
  bar.setAttribute('aria-valuetext', txt);
};

// Reading plays the film: the screen follows the scroll (while nobody is holding the bar)
let mode = 'live'; // live, drag, rew
let onScreen = false, raf = 0;
const follow = () => { raf = 0; if (mode === 'live') show(scrollY / maxScroll()); };
addEventListener('scroll', () => { if (onScreen && !raf) raf = requestAnimationFrame(follow); }, { passive: true });
watchSeen(end, (on) => {
  onScreen = on;
  if (on) { measure(); follow(); }
}, '800px');
// The stills sheet loads only once the foot of the page is near
watchSeen(end, (on) => { if (on && !img.style.backgroundImage) img.style.backgroundImage = `url(${ART}frames.webp)`; }, '1200px');
addEventListener('resize', () => { if (onScreen) { measure(); follow(); } });
new MutationObserver(() => { if (onScreen) { measure(); follow(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang'] });

// ---------- Rewind: the film runs back to its first still, then the page goes up ----------
const rewind = () => {
  if (mode === 'rew') return;
  mode = 'rew';
  toy.classList.add('is-rew');
  const from = p, t0 = performance.now(), ms = still ? 0 : 700 + 700 * from;
  const step = (now) => {
    const t = ms ? Math.min(1, (now - t0) / ms) : 1;
    show(from * (1 - t * t)); // speeds up as it goes, like a tape
    if (t < 1) { requestAnimationFrame(step); return; }
    setTimeout(() => goTop().then(() => { toy.classList.remove('is-rew'); mode = 'live'; }), still ? 0 : 250);
  };
  requestAnimationFrame(step);
};
rew.addEventListener('click', rewind);

// ---------- The bar: drag to look through the piece, let go to go there ----------
const at = (e) => { const b = bar.getBoundingClientRect(); return (e.clientX - b.left) / b.width; };
const seek = (q) => {
  if (q < 0.015) { rewind(); return; }
  mode = 'live';
  scrollTo({ top: q * maxScroll(), behavior: still ? 'instant' : 'smooth' });
};
bar.addEventListener('pointerdown', (e) => {
  if (mode === 'rew' || e.button !== 0) return;
  e.preventDefault();
  measure();
  mode = 'drag';
  toy.classList.add('is-drag');
  bar.setPointerCapture(e.pointerId);
  show(at(e));
});
bar.addEventListener('pointermove', (e) => { if (mode === 'drag') show(at(e)); });
const drop = () => { if (mode !== 'drag') return; toy.classList.remove('is-drag'); seek(p); };
bar.addEventListener('pointerup', drop);
bar.addEventListener('pointercancel', () => { if (mode === 'drag') { toy.classList.remove('is-drag'); mode = 'live'; follow(); } });
// Keys: arrows (or W A S D) step a section at a time (look), Enter goes there, Home rewinds
bar.addEventListener('keydown', (e) => {
  if (mode === 'rew') return;
  if (e.key === 'Home') { e.preventDefault(); rewind(); return; }
  if (e.key === 'Enter') { e.preventDefault(); seek(p); return; }
  const dir = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[arrow(e)];
  if (!dir) return;
  e.preventDefault();
  measure();
  mode = 'drag';
  const stops = [0, ...marks.map((k) => k.p), 1];
  const next = dir > 0 ? stops.find((s) => s > p + 0.001) ?? 1 : [...stops].reverse().find((s) => s < p - 0.001) ?? 0;
  show(next);
});
bar.addEventListener('blur', () => { if (mode === 'drag') { mode = 'live'; follow(); } });

show(1);
