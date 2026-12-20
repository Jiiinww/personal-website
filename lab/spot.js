// After a jump inside a piece, show the reader what they were sent to: the words go red, swept in like a
// highlighter once they are on screen, stay for a while, and fade. One at a time; the next jump clears the last.
// Runs on every piece (lab.js imports it). What gets marked depends on the link:
// - contents list, or any other link to a heading: the heading
// - footnote number [1]: the note. The note's ↩: the sentence the number hangs on, and the number
// - a link made by a hero (a logo, a part of a diagram): the sentence that talks about it, and its row in the
//   section's table. Such a link carries
//     data-to="where"                            the section's id, without the zh- prefix
//     data-say-en="…" data-say-zh="…"            a few words of that sentence, as written in the text
//     data-row-en="Meta" data-row-zh="Meta"      the first cell of the row (leave out if there is none)
//   If the words can't be found any more (the text was edited), the heading is marked instead.
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STAY = 7000; // how long it stays red once seen, ms
const FADE = 1400; // matches .spot.is-out in lab.css
const SWEEP = 700; // the sweep across all of it, ms
const NAV = 90; // room for the bar at the top

let undo = []; // puts the text back as it was
const clear = () => { undo.forEach((f) => f()); undo = []; };

// ---------- Marking ----------
const textNodes = (el) => {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.data.trim() && !n.parentElement.closest('sup, svg, script') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
  const out = []; while (w.nextNode()) out.push(w.currentNode);
  return out;
};
// Wraps characters a to b of el's text (footnote numbers not counted); the pieces sweep one after another
const wrap = (el, a = 0, b = Infinity) => {
  const made = []; let at = 0;
  for (const n of textNodes(el)) {
    const len = n.data.length, from = Math.max(a - at, 0), to = Math.min(b - at, len);
    at += len;
    if (from >= to) continue;
    let mid = from ? n.splitText(from) : n;
    if (to - from < mid.data.length) mid.splitText(to - from);
    const s = document.createElement('span');
    s.className = 'spot';
    mid.replaceWith(s); s.append(mid);
    made.push(s);
  }
  const total = made.reduce((n, s) => n + s.textContent.length, 0) || 1; let gone = 0;
  made.forEach((s) => {
    const n = s.textContent.length;
    s.style.setProperty('--at', `${Math.round((gone / total) * SWEEP)}ms`);
    s.style.setProperty('--for', `${Math.max(120, Math.round((n / total) * SWEEP))}ms`);
    gone += n;
  });
  undo.push(() => {
    const homes = new Set(made.map((s) => s.parentNode));
    made.forEach((s) => s.replaceWith(...s.childNodes));
    homes.forEach((p) => p?.normalize());
  });
  return made;
};
const tag = (el, cls) => { el.classList.add(cls); undo.push(() => { el.classList.remove(cls, 'is-on', 'is-out'); if (!el.className) el.removeAttribute('class'); }); return el; };

// ---------- Finding ----------
const plain = (el) => textNodes(el).map((n) => n.data).join('');
// The sentence around position i: from the end of the one before it to its own end, closing quotes included
const END = /[。！？][”’」）]*|[.!?]["”’)]*(?=\s|$)|(?<=[a-z])[.!?]["”’)]*(?=[A-Z])/g; // the last one: a bold first sentence set apart by a margin, with no space
const sentence = (t, i) => {
  let a = 0, b = t.length;
  for (const m of t.matchAll(END)) { const e = m.index + m[0].length; if (e <= i) a = e; else { b = e; break; } }
  while (/\s/.test(t[a] || '')) a++;
  return [a, b];
};
const section = (h) => { const out = []; for (let e = h.nextElementSibling; e && !e.matches('h2, .notes'); e = e.nextElementSibling) out.push(e); return out; };
const inSection = (h, sel) => section(h).flatMap((e) => [...(e.matches(sel) ? [e] : []), ...e.querySelectorAll(sel)]);

// ---------- Showing ----------
// Goes red when it comes into view, not before: a row further down the section waits for the reader to get there
const eye = (g) => g[0].querySelector('th') || g[0]; // of a row, its first cell: the rest may be scrolled out of a narrow screen
const show = (groups) => {
  const timers = [];
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const g = groups.find((q) => eye(q) === e.target);
    io.unobserve(e.target);
    g.forEach((el) => el.classList.add('is-on'));
    timers.push(setTimeout(() => g.forEach((el) => el.classList.add('is-out')), STAY));
    left -= 1;
    if (!left) timers.push(setTimeout(clear, STAY + FADE + 100));
  }), { rootMargin: `-${NAV - 20}px 0px -8% 0px`, threshold: 0.25 });
  let left = groups.length;
  groups.forEach((g) => io.observe(eye(g)));
  undo.push(() => { io.disconnect(); timers.forEach(clearTimeout); });
};

const markHeading = (h) => show([wrap(h)]);
const markNote = (li) => show([wrap(li)]);
const markRef = (a) => {
  const sup = a.closest('sup'), block = a.closest('p, li, td, th, figcaption, h2, h3') || sup.parentElement;
  // Where the number hangs, counted in the block's text; just after a full stop it belongs to the sentence before
  let i = 0;
  for (const n of textNodes(block)) { if (n.compareDocumentPosition(sup) & Node.DOCUMENT_POSITION_FOLLOWING) i += n.data.length; }
  const t = plain(block), [s, e] = sentence(t, Math.max(0, t.slice(0, i).replace(/[\s。！？.!?”’」）)"]+$/, '').length - 1));
  const label = block.matches('figcaption') && block.firstElementChild?.matches('b') ? block.firstElementChild.textContent.length : 0; // “Figure 2” is not part of the sentence
  show([[...wrap(block, Math.max(s, label), e), tag(a, 'spot-ref')]]);
};

// ---------- Going there ----------
let hands = 0; // the reader has scrolled since: leave the page where they put it
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((t) => addEventListener(t, () => { hands += 1; }, { passive: true, capture: true }));
const goTo = (h, el, figure) => {
  // The heading at the top when the marked words fit on the same screen (or the table, for a row of it), else the
  // words a third of the way down
  const want = () => {
    const y = el.getBoundingClientRect();
    const top = [h, figure].map((e) => e?.getBoundingClientRect().top).find((t) => y.bottom - t < innerHeight - NAV - 60);
    return scrollY + (top === undefined ? y.top - innerHeight * 0.34 : top - NAV);
  };
  scrollTo({ top: want(), behavior: still ? 'instant' : 'smooth' });
  // Pictures that load on the way push the text down: once there, settle the rest
  const mine = hands; let done = false;
  const settle = () => { if (done) return; done = true; if (hands === mine && Math.abs(want() - scrollY) > 40) scrollTo({ top: want(), behavior: still ? 'instant' : 'smooth' }); };
  if ('onscrollend' in window) addEventListener('scrollend', settle, { once: true });
  setTimeout(settle, 2600);
  undo.push(() => { done = true; }); // another jump since: this one no longer pulls
};

const jump = (a) => {
  const zh = root.dataset.lang === 'zh', l = zh ? 'Zh' : 'En';
  const h = document.getElementById((zh ? 'zh-' : '') + a.dataset.to);
  if (!h) return false;
  clear();
  const say = a.dataset[`say${l}`], row = a.dataset[`row${l}`], groups = [];
  const p = say && inSection(h, 'p, li').find((e) => plain(e).includes(say));
  if (p) { const t = plain(p); groups.push(wrap(p, ...sentence(t, t.indexOf(say)))); }
  const tr = row && inSection(h, 'tr').find((r) => r.querySelector('th[scope="row"]')?.textContent.trim() === row);
  if (tr) groups.push([tag(tr, 'spot-row')]);
  if (!groups.length) groups.push(wrap(h));
  history.pushState(null, '', `#${h.id}`);
  goTo(h, groups[0][0], p ? null : tr?.closest('figure'));
  show(groups);
  return true;
};

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest?.('a');
  if (!a) return;
  if (a.dataset.to) { if (jump(a)) e.preventDefault(); return; }
  const href = a.getAttribute('href') ?? a.dataset.quietHref;
  if (!href || href[0] !== '#' || href.length < 2) return;
  const el = document.getElementById(decodeURIComponent(href.slice(1)));
  if (!el) return;
  // The browser makes the jump itself; mark it right after
  clear();
  requestAnimationFrame(() => {
    if (el.matches('h2, h3')) markHeading(el);
    else if (el.matches('.notes li')) markNote(el);
    else if (el.matches('sup a')) markRef(el);
  });
});
// The other language is another text: nothing stays marked in the one that was left
new MutationObserver(clear).observe(root, { attributes: true, attributeFilter: ['data-lang'] });
