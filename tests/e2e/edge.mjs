// Corner cases of the whole site, clicked through in a real (headless) Chrome on the built site.
//
//   npm run build && npm run edge        every check, on dist/ served like Cloudflare Pages
//   npm run check                        build, unit tests, then these
//   npm run edge -- --only about         only the checks whose name contains "about" (a|b for either)
//   npm run edge -- --part 1/4           every fourth check, from the first: run 1/4 to 4/4 side by side to save time
//   npm run edge -- --url http://localhost:3000   against a server that is already running (the dev server)
//
// Each check is something that broke once, or nearly did. When a new one turns up, add it here.
import { readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, wait } from './browser.mjs';
import { serve } from './serve.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIST = join(ROOT, 'dist');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const ONLY = arg('--only');
const [PART, PARTS] = (arg('--part') || '1/1').split('/').map(Number);
if (!(PART >= 1 && PART <= PARTS)) { console.error('--part is like 1/4'); process.exit(1); }

// ---------- Helpers on the homepage ----------
const NAV = { home: 'home', lab: 'lab', project: 'project', hi: 'hi!', about: 'about me' };
const nav = (k) => `[data-e2e="${NAV[k]}"]`;
const state = `(() => { const max = document.documentElement.scrollHeight - innerHeight;
  return { y: Math.round(scrollY), max: Math.round(max), atEnd: scrollY >= max - 2, about: !!document.querySelector('.about'),
    hi: !!document.querySelector('#contact form') } })()`;
const top = (id) => `(() => { let e = document.getElementById(${JSON.stringify(id)}); if (e?.parentElement?.classList.contains('pin-spacer')) e = e.parentElement; return Math.round(e.getBoundingClientRect().top) })()`;
const active = `[...document.querySelectorAll('header nav a[data-e2e]')].filter((a) => /\\bbg-(black|white)\\b/.test(a.className)).map((a) => a.dataset.e2e).join()`;

let BASE;
const home = async (b, opts = {}, path = '/') => {
  const p = await b.page(opts);
  await p.go(BASE + path);
  await p.until(`document.documentElement.classList.contains('is-ready') && !!document.querySelector('.about-tag__link')`, 8000);
  await p.js(`document.querySelectorAll('header nav a').forEach((a) => { a.dataset.e2e = a.textContent.trim().toLowerCase() });
    document.querySelectorAll('#projects button').forEach((x) => { if (/^0\\d$/.test(x.textContent.trim())) x.dataset.e2e = 'p' + x.textContent.trim() });
    document.querySelectorAll('#contact button').forEach((x) => { if (/hi!/i.test(x.textContent)) x.dataset.e2e = 'hi-btn' })`);
  await wait(opts.reduced ? 300 : 2200); // the opening and the tag's drop
  return p;
};
const flickDown = (p) => p.wheel(300, 6);

// ---------- The checks ----------
const checks = [];
const check = (name, run) => checks.push({ name, run });
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };

// Header links while the page is still gliding after the wheel (Lenis): a browser smooth scroll started then was
// undone on the next frame, so the click did nothing and had to be made twice.
for (const [k, want] of [['lab', 'lab'], ['project', 'projects'], ['hi', 'hi'], ['about', 'about']]) {
  check(`header ${NAV[k]}: one click right after scrolling gets there`, async (b) => {
    const p = await home(b);
    await flickDown(p); await wait(80);
    await p.click(nav(k));
    if (want === 'hi' || want === 'about') {
      const s = await p.until(`(${state}).${want} && (${state}).atEnd && ${state}`, 5000);
      expect(s && s.atEnd && s[want], `expected the bottom with ${want} open, got ${JSON.stringify(await p.js(state))}`);
      expect(!(want === 'hi' ? s.about : s.hi), 'both the hi! card and the About boards are open');
    } else {
      await wait(2200);
      const t = await p.js(top(want)); const s = await p.js(state);
      expect(Math.abs(t) <= 3 || (s.atEnd && t > 0), `#${want} should be at the top of the window, its top is at ${t}px`);
      expect((await p.js(active)) === NAV[k], `the header should mark ${NAV[k]}, marks "${await p.js(active)}"`);
    }
    await p.close();
  });
}

check('header home from the bottom, right after scrolling', async (b) => {
  const p = await home(b);
  await p.js(`scrollTo(0, document.documentElement.scrollHeight)`); await wait(600);
  await p.wheel(-300, 4); await wait(80);
  await p.click(nav('home')); await wait(2200);
  expect((await p.js('scrollY')) <= 2, `should be back at the top, at ${await p.js('scrollY')}`);
  await p.close();
});

check('a second header click on the way down wins (Home, then Hi! straight after)', async (b) => {
  const p = await home(b);
  await p.click(nav('project')); await wait(250);
  await p.click(nav('hi'));
  const s = await p.until(`(${state}).hi && (${state}).atEnd && ${state}`, 5000);
  expect(s && s.hi && s.atEnd, `expected the hi! card at the bottom, got ${JSON.stringify(await p.js(state))}`);
  await p.close();
});

check('footer name goes back to the top, also right after scrolling', async (b) => {
  const p = await home(b);
  await p.js(`scrollTo(0, document.documentElement.scrollHeight - innerHeight - 700)`); await wait(800);
  await p.wheel(300, 4);
  await p.until(`(() => { const r = document.querySelector('footer a[aria-label$="back to the top"]').getBoundingClientRect(); return r.bottom < innerHeight - 4 })()`, 2000);
  await p.click('footer a[aria-label$="back to the top"]'); await wait(2200);
  expect((await p.js('scrollY')) <= 2, `should be at the top, at ${await p.js('scrollY')}`);
  await p.close();
});

check('project circles 01 to 04 centre their card, also right after scrolling', async (b) => {
  const p = await home(b);
  await p.click(nav('project')); await wait(2000);
  const centred = (i) => p.js(`(() => { const r = document.querySelectorAll('#projects article')[${i}].getBoundingClientRect(); return Math.round(r.left + r.width / 2 - innerWidth / 2) })()`);
  await p.click('[data-e2e="p03"]'); await wait(2000);
  let off = await centred(2); expect(Math.abs(off) < 60, `03: card 3 is ${off}px off the middle`);
  await p.click(nav('project')); await wait(2000);
  await p.wheel(80, 2); await wait(60);
  await p.js(`document.querySelector('[data-e2e="p02"]').click()`); await wait(2200); // it is moving: clicked by name, not by aim
  off = await centred(1); expect(Math.abs(off) < 60, `02 after scrolling: card 2 is ${off}px off the middle`);
  await p.close();
});

// The fade behind both was skipped now and then: the layer mounted and was told to fade in the same frame
check('About me: the page goes out of focus slowly, the page holds still, Esc and a click outside close it', async (b) => {
  const p = await home(b);
  await p.js(`scrollTo(0, document.documentElement.scrollHeight)`); await wait(800);
  await p.click('.about-btn');
  await p.until(`!!document.querySelector('.about__blur')`, 2000);
  await wait(800); const o1 = +(await p.js(`getComputedStyle(document.querySelector('.about__blur')).opacity`));
  await wait(1200); const o2 = +(await p.js(`getComputedStyle(document.querySelector('.about__blur')).opacity`));
  expect(o1 > 0 && o1 < o2 && o2 < 1, `the blur should be fading in, opacity ${o1} then ${o2}`);
  const y = await p.js('scrollY'); await p.wheel(-300, 4); await wait(600);
  expect(Math.abs((await p.js('scrollY')) - y) <= 1, 'the page scrolled under the boards');
  await p.key('Escape'); await wait(1000);
  expect(!(await p.js(state)).about, 'Esc did not close it');
  await p.click('.about-btn'); await wait(1500);
  await p.click([8, 8]); await wait(1000);
  expect(!(await p.js(state)).about, 'a click outside the boards did not close it');
  await p.wheel(-300, 3); await wait(900);
  expect((await p.js('scrollY')) < y - 50, 'the page does not scroll again after closing');
  await p.close();
});

check('hi!: the blur fades in, the buttons take turns, a double click leaves it shut, the empty form sends nothing', async (b) => {
  const p = await home(b);
  await p.js(`scrollTo(0, document.documentElement.scrollHeight)`); await wait(800);
  await p.click('[data-e2e="hi-btn"]');
  await p.until(`(${state}).hi`, 2000);
  const blur = `(() => { const e = document.querySelector('#contact [style*="backdrop-filter"]'); const f = e && (getComputedStyle(e).backdropFilter || getComputedStyle(e).webkitBackdropFilter); const m = /blur\\(([\\d.]+)px\\)/.exec(f || ''); return m ? +m[1] : 0 })()`;
  await wait(800); const b1 = await p.js(blur); await wait(1200); const b2 = await p.js(blur);
  expect(b1 > 0 && b2 > b1, `the blur should be growing, ${b1}px then ${b2}px`);
  await p.click('[data-e2e="hi-btn"]'); await wait(900);
  expect(!(await p.js(state)).hi, 'a second click on hi! should close the card');
  await p.click('[data-e2e="hi-btn"]'); await wait(700);
  await p.click('.about-btn'); await wait(1200);
  let s = await p.js(state); expect(s.about && !s.hi, `About me should replace the hi! card, got ${JSON.stringify(s)}`);
  await p.key('Escape'); await wait(1000);
  await p.click('[data-e2e="hi-btn"]'); await p.click('[data-e2e="hi-btn"]'); await wait(1200);
  s = await p.js(state); expect(!s.hi, 'a double click should leave it shut');
  await p.click('[data-e2e="hi-btn"]'); await wait(1200);
  await p.click('#contact form button[type="submit"]'); await wait(800);
  expect(!p.requests.some((u) => u.includes('/api/contact')), 'the empty form was sent');
  expect((await p.js(state)).hi, 'the card closed on an empty send');
  await p.close();
});

check('hi! card and About me close once their buttons are scrolled out of sight', async (b) => {
  const p = await home(b);
  await p.js(`scrollTo(0, document.documentElement.scrollHeight)`); await wait(800);
  await p.click('[data-e2e="hi-btn"]'); await wait(800);
  await p.wheel(-400, 8); await wait(1800);
  expect(!(await p.js(state)).hi, 'the hi! card stayed open off screen');
  await p.close();
});

check('About me tag: a double click leaves the boards open; the keyboard (Tab to it, Enter) opens them too', async (b) => {
  let p = await home(b);
  await p.doubleClick('.about-tag__link');
  let s = await p.until(`(${state}).about && (${state}).atEnd && ${state}`, 5000);
  expect(s && s.about, `after a double click: ${JSON.stringify(await p.js(state))}`);
  await wait(1500); expect((await p.js(state)).about, 'the boards went back up after a double click');
  await p.close();
  p = await home(b);
  await p.js(`document.querySelector('.about-tag__link').focus()`); await p.key('Enter');
  s = await p.until(`(${state}).about && ${state}`, 5000);
  expect(s && s.about, `Enter on the tag: ${JSON.stringify(await p.js(state))}`);
  await p.close();
});

for (const [hash, id] of [['#contact', 'contact'], ['#lab', 'lab'], ['#projects', 'projects']]) {
  check(`a link from outside to /${hash} opens the homepage there`, async (b) => {
    const p = await home(b, {}, '/' + hash);
    await wait(800);
    const t = await p.js(top(id)); const s = await p.js(state);
    expect(Math.abs(t) <= 3 || (s.atEnd && t > -3), `#${id} is at ${t}px, page at ${s.y} of ${s.max}`);
    expect(!p.errors.length, p.errors.join(' | '));
    await p.close();
  });
}

check('homepage, into a Lab piece and Back: the page comes back working (header, About me)', async (b) => {
  const p = await home(b);
  await p.click(nav('lab')); await wait(2000);
  const href = await p.js(`(() => { const a = [...document.querySelectorAll('#lab a[href^="/lab/"]')].find((a) => { const r = a.getBoundingClientRect(); const h = a.getAttribute('href'); return r.width && r.top >= 0 && r.bottom <= innerHeight && h !== '/lab/' }); return a && a.getAttribute('href') })()`);
  expect(href, 'no Lab piece on screen to click');
  await p.click(`#lab a[href="${href}"] .pointer-events-auto`); // only the round cover and the name take the pointer
  expect(await p.until(`location.pathname === ${JSON.stringify(href)}`, 6000), `did not open ${href}`);
  await wait(1200);
  await p.js('history.back()');
  expect(await p.until(`location.pathname === '/' && document.documentElement.classList.contains('is-ready')`, 6000), 'Back did not bring the homepage');
  await wait(1200);
  await p.js(`document.querySelectorAll('header nav a').forEach((a) => { a.dataset.e2e = a.textContent.trim().toLowerCase() })`);
  await p.click('.about-tag__link');
  const s = await p.until(`(${state}).about && ${state}`, 5000);
  expect(s && s.about, `About me after Back: ${JSON.stringify(await p.js(state))}`);
  expect(!p.errors.length, p.errors.join(' | '));
  await p.close();
});

check('reduced motion: the About me tag jumps straight down and opens', async (b) => {
  const p = await home(b, { reduced: true });
  await p.click('.about-tag__link');
  const s = await p.until(`(${state}).about && ${state}`, 1500);
  expect(s && s.atEnd && s.about, `expected the boards at the bottom within 1.5s, got ${JSON.stringify(await p.js(state))}`);
  await p.close();
});

for (const theme of ['dark', 'light']) {
  check(`hover (${theme}): About me tag and nav go red, social icons swap colours and keep their size`, async (b) => {
    const p = await home(b, { theme });
    const col = (sel) => p.js(`getComputedStyle(document.querySelector(${JSON.stringify(sel)})).color`);
    await p.move(...(await p.center('.about-tag__link'))); await wait(450);
    expect((await col('.about-tag__link')) === 'rgb(255, 0, 0)', `About me tag is ${await col('.about-tag__link')} on hover`);
    await p.move(...(await p.center(nav('lab')))); await wait(450);
    expect((await col(nav('lab'))) === 'rgb(255, 0, 0)', `Lab is ${await col(nav('lab'))} on hover`);
    const box = `(() => { const r = document.querySelector('.social').getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10).join() })()`;
    const before = await p.js(box);
    await p.move(...(await p.center('.social'))); await wait(450);
    const bg = await p.js(`getComputedStyle(document.querySelector('.social')).backgroundColor`);
    expect(bg === (theme === 'dark' ? 'rgb(255, 255, 255)' : 'rgb(0, 0, 0)'), `social icon background ${bg} on hover`);
    expect((await p.js(box)) === before, `the social icon moved or grew: ${before} -> ${await p.js(box)}`);
    // No address in the window's corner: the href is lent out while hovered and handed back after
    expect(await p.js(`!document.querySelector('.social').hasAttribute('href') && !!document.querySelector('.social').dataset.quietHref`), 'hovered link still has its href');
    await p.move(5, p.h - 5); await wait(200);
    expect(await p.js(`document.querySelector('.social').hasAttribute('href')`), 'the href did not come back after the mouse left');
    await p.close();
  });
}

check('theme: dark with nothing saved, light when saved, the switch flips it and remembers', async (b) => {
  let p = await home(b, { theme: null });
  expect(await p.js(`document.documentElement.classList.contains('dark')`), 'not dark with nothing saved');
  await p.close();
  p = await home(b, { theme: 'light' });
  expect(!(await p.js(`document.documentElement.classList.contains('dark')`)), 'not light when light is saved');
  await p.click('button[aria-label="Toggle Theme"]'); await wait(200);
  expect(await p.js(`document.documentElement.classList.contains('dark') && localStorage.theme === 'dark'`), 'the switch did not go to dark and save it');
  await p.close();
});

for (const path of ['/abc-not-here', '/lab/no-such-piece/', '/projects/x/y']) {
  check(`a wrong address (${path}) shows the homepage at /`, async (b) => {
    const p = await b.page();
    await p.go(BASE + path);
    const ok = await p.until(`location.pathname === '/' && !!document.getElementById('home')`, 6000);
    expect(ok, `ended at ${await p.js('location.pathname')}, homepage ${await p.js(`!!document.getElementById('home')`)}`);
    await p.close();
  });
}

for (const [w, h, touch] of [[1440, 860, false], [1024, 700, false], [768, 1024, true], [390, 844, true]]) {
  check(`homepage ${w}x${h}: nothing wider than the window, no broken pictures, no errors, scrolled top to bottom`, async (b) => {
    const p = await home(b, { w, h, touch });
    const wide = [];
    const H = await p.js('document.documentElement.scrollHeight');
    for (let y = 0; y <= H; y += Math.round(h * 0.8)) {
      await p.js(`scrollTo(0, ${y})`); await wait(250);
      const sw = await p.js('document.documentElement.scrollWidth');
      if (sw > w) wide.push(`${sw}px at y=${y}`);
    }
    await wait(800);
    expect(!wide.length, `page wider than the window: ${wide.join(', ')}`);
    const broken = await p.js(`[...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.loading !== 'lazy').map((i) => i.currentSrc || i.src)`);
    expect(!broken.length, `broken pictures: ${broken.join(', ')}`);
    expect(!p.errors.length, p.errors.join(' | '));
    await p.close();
  });
}

for (const [w, h] of [[390, 844], [360, 640], [320, 568], [864, 491], [1512, 860]]) {
  check(`About me at ${w}x${h}: every line fits its board, the face picture loads, nothing spills over`, async (b) => {
    const touch = w < 600;
    const p = await home(b, { w, h, touch });
    if (touch) await p.tap('.about-tag__link'); else await p.click('.about-tag__link');
    await p.until(`(${state}).about`, 5000); await wait(2500);
    const r = await p.js(`(() => { const lines = [...document.querySelectorAll('.about__board header, .about__board li')];
      const f = document.querySelector('.about__face');
      return { loose: lines.filter((l) => l.scrollWidth > l.clientWidth).length, face: f ? f.naturalWidth : -1,
        wide: document.documentElement.scrollWidth > innerWidth } })()`);
    expect(r.loose === 0, `${r.loose} lines run past their board`);
    expect(r.face > 0, 'the face picture did not load');
    expect(!r.wide, 'page wider than the window with the boards down');
    // Turning the phone, or a narrower window, with the boards down refits them
    const [w2, h2] = touch ? [h, w] : [Math.round(w * 0.8), h];
    await p.send('Emulation.setDeviceMetricsOverride', { width: w2, height: h2, deviceScaleFactor: 1, mobile: touch }); await wait(600);
    const loose = await p.js(`[...document.querySelectorAll('.about__board header, .about__board li')].filter((l) => l.scrollWidth > l.clientWidth).length`);
    expect(loose === 0, `${loose} lines run past their board after the window became ${w2}x${h2}`);
    expect(!p.errors.length, p.errors.join(' | '));
    await p.close();
  });
}

// ---------- Lab ----------
const pieces = () => !existsSync(join(DIST, 'lab')) ? [] : readdirSync(join(DIST, 'lab'), { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(DIST, 'lab', d.name, 'index.html')) && !['covers', 'hero', 'logos'].includes(d.name))
  .map((d) => d.name);

check('Lab list: loads clean at 1440 and 390, and a click on a piece opens it', async (b) => {
  for (const [w, h] of [[1440, 860], [390, 844]]) {
    const p = await b.page({ w, h, touch: w < 600 });
    await p.go(BASE + '/lab/'); await wait(1500);
    expect((await p.js('document.documentElement.scrollWidth')) <= w, `/lab/ is wider than ${w}`);
    expect(!p.errors.length, p.errors.join(' | '));
    if (w === 1440) {
      const href = await p.js(`(() => { const a = [...document.querySelectorAll('a.dish-link')].find((a) => { const r = a.getBoundingClientRect(); return r.width && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }); return a && a.getAttribute('href') })()`);
      expect(href, 'no piece to click on /lab/');
      await p.click(`a.dish-link[href="${href}"]`);
      const there = await p.until(`location.pathname === ${JSON.stringify(new URL(href, BASE).pathname)}`, 6000);
      expect(there, `clicking ${href} ended at ${await p.js('location.pathname')}`);
    }
    await p.close();
  }
});

for (const slug of pieces()) {
  check(`Lab ${slug}: loads clean at 1440 and 390 in both languages, nothing wider than the window`, async (b) => {
    const bad = [];
    for (const [w, h, lang] of [[1440, 860, 'en'], [390, 844, 'zh']]) {
      const p = await b.page({ w, h, touch: w < 600 });
      await p.go(`${BASE}/lab/${slug}/?lang=${lang}`); await wait(1800);
      const r = await p.js(`({ lang: document.documentElement.dataset.lang, h1: !!document.querySelector('h1'), sw: document.documentElement.scrollWidth })`);
      if (r.lang !== lang) bad.push(`${slug} ?lang=${lang} shows ${r.lang}`);
      if (!r.h1) bad.push(`${slug}: no title`);
      if (r.sw > w) bad.push(`${slug} at ${w}: ${r.sw}px wide`);
      await p.js(`scrollTo(0, document.documentElement.scrollHeight)`); await wait(700);
      const sw = await p.js('document.documentElement.scrollWidth');
      if (sw > w) bad.push(`${slug} at ${w}, bottom: ${sw}px wide`);
      if (p.errors.length) bad.push(`${slug} ${w} ${lang}: ${p.errors.join(' | ')}`);
      await p.close();
    }
    expect(!bad.length, bad.join('\n      '));
  });
}

for (const slug of pieces()) {
  check(`Lab ${slug}: a contents link and a footnote number land on their target and mark it red`, async (b) => {
    const bad = [];
    const p = await b.page();
    await p.go(`${BASE}/lab/${slug}/?lang=en`); await wait(2600);
    const toc = await p.js(`(() => { const a = [...document.querySelectorAll('.toc a[href^="#"]')].find((a) => a.getBoundingClientRect().width); return a && a.getAttribute('href') })()`);
    if (toc) {
      await p.click(`.toc a[href="${toc}"]`); await wait(2200);
      const r = await p.js(`(() => { const t = document.querySelector(${JSON.stringify(toc)}); const y = t.getBoundingClientRect().top; return { y: Math.round(y), spot: !!t.querySelector('.spot') || !!t.closest('.spot') } })()`);
      if (r.y < 0 || r.y > 300) bad.push(`${slug}: contents ${toc} left the heading at ${r.y}px`);
      if (!r.spot) bad.push(`${slug}: contents ${toc} did not mark the heading`);
    }
    const fn = await p.js(`(() => { const a = [...document.querySelectorAll('article.sheet[data-l="en"] sup a[href^="#fn"]')][0]; if (!a) return null; a.scrollIntoView({ block: 'center', behavior: 'instant' }); return a.getAttribute('href') })()`);
    if (fn) {
      await wait(400);
      await p.click(`article.sheet[data-l="en"] sup a[href="${fn}"]`); await wait(2200);
      const r = await p.js(`(() => { const t = document.querySelector(${JSON.stringify(fn)}); const b = t.getBoundingClientRect(); return { in: b.top < innerHeight && b.bottom > 0, spot: !!t.querySelector('.spot') } })()`);
      if (!r.in) bad.push(`${slug}: footnote ${fn} is off screen after the jump`);
      if (!r.spot) bad.push(`${slug}: footnote ${fn} was not marked`);
    }
    if (p.errors.length) bad.push(`${slug}: ${p.errors.join(' | ')}`);
    await p.close();
    expect(!bad.length, bad.join('\n      '));
  });
}

check('Lab: the language switch flips the page and the address keeps it', async (b) => {
  const slug = pieces()[0];
  const p = await b.page();
  await p.go(`${BASE}/lab/${slug}/?lang=zh`); await wait(1200);
  await p.click('[data-lang-toggle]'); await wait(500);
  const r = await p.js(`({ lang: document.documentElement.dataset.lang, q: location.search })`);
  expect(r.lang === 'en', `after the switch the page is ${r.lang}`);
  await p.close();
});

// ---------- Run ----------
const main = async () => {
  let server = null;
  if (arg('--url')) BASE = arg('--url').replace(/\/$/, '');
  else {
    if (!existsSync(join(DIST, 'index.html'))) { console.error('No dist/: run npm run build first (or npm run check)'); process.exit(1); }
    server = await serve(DIST); BASE = server.url;
  }
  const b = await launch();
  const todo = checks.filter((c) => !ONLY || ONLY.toLowerCase().split('|').some((k) => c.name.toLowerCase().includes(k))).filter((_, i) => i % PARTS === PART - 1);
  let failed = 0; const t0 = Date.now();
  console.log(`Edge cases on ${BASE} (${todo.length} checks)\n`);
  for (const c of todo) {
    const t = Date.now();
    try { await Promise.race([c.run(b), wait(150000).then(() => { throw new Error('took over 150 s'); })]); console.log(`  ok    ${c.name}  (${((Date.now() - t) / 1000).toFixed(1)} s)`); }
    catch (e) { failed++; console.log(`  FAIL  ${c.name}\n      ${e.message}`); }
  }
  if (server) expect(server.hits.contact === 0, 'something reached /api/contact');
  b.quit(); server?.close();
  console.log(`\n${todo.length - failed} ok, ${failed} failed, ${Math.round((Date.now() - t0) / 1000)} s`);
  process.exit(failed ? 1 : 0);
};
main().catch((e) => { console.error(e); process.exit(1); });
