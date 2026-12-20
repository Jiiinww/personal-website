// No link address in the corner. Chrome and Safari show a link's URL at the bottom left of the window while
// the mouse rests on it ("Go to #contact on this page"). They only do it for an element that has an href,
// so while a mouse is over a link its href is lent to data-quiet-href, and handed back the moment anything
// could need it: a button going down (click, Cmd-click, middle click, right click "Copy Link", dragging the
// link), a key press, or the mouse leaving. The click itself is therefore always the browser's own.
// A link reached with the keyboard keeps its href (Chrome shows its URL then too, and that is the point).
// Touch and pen are left alone (no corner URL there, and long-press previews need the href).
// Shared by the homepage (index.tsx) and every Lab page (lab/lab.js).
//
// Lending the href also hides the link from speculation rules ("moderate" prerenders a link on hover), so
// after the same 200 ms of hover the URL is handed to the browser by name, if a rule on the page covers it.

if (!window.__quietLinks) {
  window.__quietLinks = true;
  const KEY = 'quietHref';
  let lent = null; // the one link whose href is out right now

  const give = () => {
    if (!lent) return;
    if (lent.dataset[KEY] != null && !lent.hasAttribute('href')) lent.setAttribute('href', lent.dataset[KEY]);
    delete lent.dataset[KEY];
    lent = null;
    clearTimeout(dwell);
  };
  const take = (a) => {
    if (a === lent) return;
    give();
    if (a.matches(':focus-visible')) return; // reached with Tab: an anchor without href could not keep the focus
    const href = a.getAttribute('href');
    if (href == null) return;
    lent = a;
    a.dataset[KEY] = href;
    a.removeAttribute('href');
    warm(a, href);
  };

  // Mouse only, and only while no button is held (a press hands the href back and keeps it out of reach)
  const over = (e) => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const a = e.target.closest?.('a[href], a[data-quiet-href]');
    if (a) take(a);
    else give();
  };
  addEventListener('pointerover', over, true);
  addEventListener('pointermove', over, true);
  addEventListener('pointerdown', give, true);
  addEventListener('keydown', give, true);
  addEventListener('dragstart', give, true);
  addEventListener('contextmenu', give, true);
  addEventListener('pointerout', (e) => {
    if (lent && !lent.contains(e.relatedTarget)) give();
  }, true);
  // Leaving the window or the page: never leave a link without its address behind
  addEventListener('blur', give);
  addEventListener('pagehide', give);
  document.addEventListener('visibilitychange', give);

  // An anchor without href shows the arrow; keep the hand
  const css = document.createElement('style');
  css.textContent = 'a[data-quiet-href]{cursor:pointer}';
  document.head.append(css);

  // ---------- Prerender on hover, the way "moderate" would have ----------
  let dwell = 0;
  const done = new Set();
  const canSpeculate = HTMLScriptElement.supports?.('speculationrules') && 'URLPattern' in window;
  const patterns = () => [...document.querySelectorAll('script[type="speculationrules"]')].flatMap((s) => {
    try {
      const rules = JSON.parse(s.textContent);
      return (rules.prerender || []).map((r) => r.where?.href_matches).filter(Boolean);
    } catch { return []; }
  });
  const warm = (a, href) => {
    if (!canSpeculate) return;
    const url = new URL(href, location.href);
    if (url.origin !== location.origin || done.has(url.href)) return;
    if (url.pathname === location.pathname && url.search === location.search) return; // a jump on this page
    if (!patterns().some((p) => new URLPattern(p, location.href).test(url.href))) return;
    dwell = setTimeout(() => {
      if (lent !== a) return;
      done.add(url.href);
      const s = document.createElement('script');
      s.type = 'speculationrules';
      s.textContent = JSON.stringify({ prerender: [{ urls: [url.href] }] });
      document.head.append(s);
    }, 200);
  };
}
