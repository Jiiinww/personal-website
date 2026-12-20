// Lab pages: theme and language switches.
import '../shared/quiet-links.js'; // no link URL in the window's corner on hover
import { arrow } from '../shared/keys.js'; // arrows and WASD move the same
import './spot.js'; // after a jump, what it led to goes red for a while
const root = document.documentElement;

// ---- Theme: same localStorage key and fallback as the homepage ----
const themeButton = document.querySelector('[data-theme-toggle]');
// The same icons as the homepage switch: a moon in light mode, a sun in dark mode
const MOON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M7 1.1a6.9 6.9 0 1 0 7.8 9.6 5.6 5.6 0 0 1-7.8-9.6z"/></svg>';
const SUN = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3.3" fill="currentColor"/><path stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M8 .9v1.6M8 13.5v1.6M.9 8h1.6M13.5 8h1.6M3 3l1.1 1.1M11.9 11.9L13 13M3 13l1.1-1.1M11.9 4.1L13 3"/></svg>';
const paintTheme = () => {
  if (!themeButton) return;
  const dark = root.classList.contains('dark');
  themeButton.innerHTML = dark ? SUN : MOON;
  themeButton.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
};
themeButton?.addEventListener('click', () => {
  const dark = !root.classList.contains('dark');
  root.classList.toggle('dark', dark);
  try {
    localStorage.theme = dark ? 'dark' : 'light';
  } catch {
    /* private mode: the choice just won't persist */
  }
  paintTheme();
});
paintTheme();

// ---- Language: English by default, 中文 on request ----
// The <head> script has already set <html data-lang> before first paint (from ?lang= or the saved
// choice). Elements marked data-l="en" / data-l="zh" are shown only in their language (see lab.css).
const LANG_ATTR = { en: 'en', zh: 'zh-CN' };
const langToggle = document.querySelector('[data-lang-toggle]');

const paintLang = () => {
  const lang = root.dataset.lang === 'zh' ? 'zh' : 'en';
  root.lang = LANG_ATTR[lang];
  const title = root.dataset[lang === 'zh' ? 'titleZh' : 'titleEn'];
  if (title) document.title = title;
  langToggle?.setAttribute('aria-label', lang === 'en' ? '切换到中文' : 'Switch to English');
};

const setLang = (lang) => {
  // Keep the reader on the same section: the two versions use the ids `x` and `zh-x`.
  const hash = location.hash.replace(/^#(zh-)?/, '');
  // ...and at the same relative depth, since the two versions differ in length.
  const depth = window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  root.classList.add('lang-swapped'); // see lab.css: the newly shown copy skips the page-load delay
  root.dataset.lang = lang;
  try {
    localStorage.labLang = lang;
  } catch {
    /* private mode */
  }
  const url = new URL(location.href);
  if (lang === 'en') url.searchParams.delete('lang');
  else url.searchParams.set('lang', lang);
  url.hash = hash ? (lang === 'zh' ? `zh-${hash}` : hash) : '';
  history.replaceState(null, '', url);
  paintLang();
  window.scrollTo({ top: depth * Math.max(0, document.documentElement.scrollHeight - window.innerHeight), behavior: 'instant' });
};

langToggle?.addEventListener('click', () => setLang(root.dataset.lang === 'zh' ? 'en' : 'zh'));
paintLang();

// ---- Charts and tables: hovering (or tabbing to) a mark shows its exact numbers; lab.css dims the rest ----
// Delegated, so it also covers marks that charts.js draws (and redraws on resize) after this runs.
{
  const tip = document.createElement('div');
  tip.className = 'chart-tip';
  tip.setAttribute('aria-hidden', 'true');
  document.body.append(tip);
  const target = (e) => e.target.closest?.('.fig [data-tip], .lib [data-tip]');
  // The visible marks of a target: bars, points, cells; the target itself when it has none
  const box = (t) => {
    const marks = [...t.querySelectorAll('.bars__bar i, .c-mark, .c-bar, .c-err')].map((m) => m.getBoundingClientRect());
    return marks.length ? { top: Math.min(...marks.map((r) => r.top)), left: Math.min(...marks.map((r) => r.left)), right: Math.max(...marks.map((r) => r.right)) } : t.getBoundingClientRect();
  };
  const show = (t, x) => {
    const b = box(t);
    tip.textContent = t.dataset.tip;
    tip.style.left = `${x ?? (b.left + b.right) / 2}px`;
    tip.style.top = `${b.top}px`;
    tip.classList.add('is-on');
  };
  const hide = () => tip.classList.remove('is-on');
  document.addEventListener('pointermove', (e) => {
    const t = target(e);
    if (t) show(t, e.clientX);
    else hide();
  });
  document.addEventListener('focusin', (e) => (target(e) ? show(target(e)) : hide()));
  document.addEventListener('focusout', hide);
  window.addEventListener('scroll', hide, { passive: true });
}

// ---- Wide tables: fade the right edge only while there is more to scroll to ----
document.querySelectorAll('.tbl-wrap').forEach((w) => {
  const paint = () => w.classList.toggle('is-more', w.scrollLeft + w.clientWidth < w.scrollWidth - 2);
  w.addEventListener('scroll', paint, { passive: true });
  new ResizeObserver(paint).observe(w);
});

// ---- Layer switchers: a row of tabs above a stack of panels (one shown at a time) ----
document.querySelectorAll('[role="tablist"]').forEach((list) => {
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const select = (tab) => tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[arrow(e)]; // or D / A
      if (!step) return;
      const next = tabs[(i + step + tabs.length) % tabs.length];
      select(next);
      next.focus();
    });
  });
});
