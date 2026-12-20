// Hero for the Opus video piece (styles in hero.css). The piece in one picture: the same film, twice.
// - Right, "what you see": "AI vs. CAPTCHA", one of the 23 shorts Opus 5.5 made for us (2026-09-26), as
//   published (a 640×360 copy of the score version): 900 frames and 30 s of sound, muted until you ask.
// - Left, "what it saw": only the 15 stills it pulled to check its work before handing the film in (the
//   list in its delivery note), each held until the next, as the film plays on the right. No sound: it
//   computed 161 effects and a 120 BPM score as waveforms and never heard them.
// Both screens follow one clock. Click either to play or pause; drag the bar under them to move through it.
// - Behind it all, a wall of the film's 60 stills drifting up; the one the film is on lights up.

import { arrow } from '../../shared/keys.js';

const hero = document.querySelector('.hero--op');
const sky = hero?.querySelector('.hero__sky');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Chrome may prerender this page (the Lab list prerenders a piece you hover): scripts run before anyone sees it.
// Anything that plays once on arrival waits until the page is really shown.
const whenShown = (fn) => (document.prerendering ? document.addEventListener('prerenderingchange', () => fn(), { once: true }) : fn());
const both = (en, zh) => `<span data-l="en" lang="en">${en}</span><span data-l="zh" lang="zh-CN">${zh}</span>`;

const DUR = 30;
const CHECKS = [1.1, 3.6, 5.9, 7.1, 9.6, 12.9, 15.3, 16.7, 18.6, 20.4, 22.6, 23.7, 25.6, 28.0, 29.4]; // its check stills, seconds
const ART = '/lab/opus-video-making/';
const SRC = `${ART}captcha.mp4`;
const PLAY = '<svg class="op-i-play" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7.5-4.5z"/></svg><svg class="op-i-pause" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5h2v9H5zM9.5 3.5h2v9h-2z"/></svg>';
const SPK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="op-spk" d="M2.5 6h2.2L8 3.3v9.4L4.7 10H2.5z"/><path class="op-on" d="M10.6 5.6a3.3 3.3 0 0 1 0 4.8M12.4 3.9a5.6 5.6 0 0 1 0 8.2"/><path class="op-off" d="M10.5 6.2l3.6 3.6M14.1 6.2l-3.6 3.6"/></svg>';
const DEAF = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 8.2a4.6 4.6 0 0 1 9.2 0c0 2.6-2.3 3.3-2.8 5.2-.4 1.6-1.4 2.8-3 2.8"/><path d="M8.6 8.4a2 2 0 0 1 4 0"/><path class="x" d="M3.5 3.5l13 13"/></svg>';
const EYE = '<svg viewBox="0 0 20 12" aria-hidden="true"><path d="M1 6c2.4-3.4 5.4-5 9-5s6.6 1.6 9 5c-2.4 3.4-5.4 5-9 5S3.4 9.4 1 6z"/><circle cx="10" cy="6" r="2.4"/></svg>';

if (hero && sky) {
  sky.insertAdjacentHTML('afterbegin', '<i class="op-glow"></i>');

  // ---------- The wall: the film's 60 stills (one every 0.5 s), over and over, drifting up behind everything.
  // The still the film is on lights up; the ones it checked get a red dot once the film has passed them.
  const COLS = 12, BLOCK = 60 / COLS; // one pass of the 60 stills is 5 rows, so the drift loops without a seam
  const wall = document.createElement('div');
  wall.className = 'op-wall';
  wall.setAttribute('aria-hidden', 'true');
  wall.innerHTML = '<div class="op-wall__in"></div>';
  sky.append(wall);
  const wallIn = wall.firstChild;
  const CHECK_STILL = new Set(CHECKS.map((c) => Math.min(59, Math.floor(c * 2))));
  let wallCells = [];
  const buildWall = () => {
    const rows = Math.ceil((hero.offsetHeight * 1.5) / ((hero.offsetWidth * 1.2) / COLS / (16 / 9))) + BLOCK;
    const n = Math.ceil(rows / BLOCK) * BLOCK * COLS;
    if (n === wallCells.length) return;
    wallIn.innerHTML = Array.from({ length: n }, (_, i) => {
      const s = i % 60;
      return `<i data-s="${s}"${CHECK_STILL.has(s) ? ' class="is-check"' : ''} style="--x:${((s % 10) * 100) / 9}%;--y:${Math.floor(s / 10) * 20}%"></i>`;
    }).join('');
    wallCells = [...wallIn.children];
    wallIn.style.setProperty('--rows', n / COLS);
    lastLit = -1;
  };
  let lastLit = -1;
  const lightWall = (sec, started) => {
    const s = started ? Math.min(59, Math.floor(sec * 2)) : -1;
    if (s === lastLit) return;
    lastLit = s;
    wallCells.forEach((c) => {
      const cs = +c.dataset.s;
      c.classList.toggle('is-on', cs === s);
      c.classList.toggle('is-seen', started && c.classList.contains('is-check') && cs <= s);
    });
  };

  const stage = document.createElement('div');
  stage.className = 'op-stage';
  stage.innerHTML = `
    <div class="op-scr op-scr--it" style="--i:0">
      <div class="op-scr__head"><b>${both('What it saw', '它看到的')}</b><span>${both('the 15 stills it checked', '交付前抽查的 15 张静帧')}</span></div>
      <div class="op-scr__box">
        <video class="op-v op-v--it" muted playsinline preload="none" aria-hidden="true" tabindex="-1"></video>
        <i class="op-vf" aria-hidden="true"></i>
        <span class="op-flash" aria-hidden="true"></span>
        <span class="op-wait">${both('not looked yet', '还没看')}</span>
        <span class="op-tag"><span class="op-tag__eye">${EYE}</span>${both('Still', '第')} <b class="op-ci">0</b> / 15${both('', ' 张')} · <b class="op-ct">0.0</b>${both(' s', ' 秒')}</span>
        <span class="op-deaf">${DEAF}${both('Can’t hear', '听不见')}</span>
      </div>
      <div class="op-bar op-bar--it" aria-hidden="true"><i class="op-bar__fill"></i>${CHECKS.map((t) => `<i class="op-bar__eye" style="--t:${t / DUR}"></i>`).join('')}</div>
      <div class="op-scr__nums"><span><b>15</b>${both(' stills', ' 张静帧')}</span><span class="is-red"><b>0</b>${both(' s of sound', ' 秒声音')}</span></div>
    </div>
    <div class="op-scr op-scr--you" style="--i:1">
      <div class="op-scr__head"><b>${both('What you see', '你看到的')}</b><span>${both('the film as handed in', '它交出来的成片')}</span>
        <button type="button" class="op-sound" aria-pressed="false">${SPK}<span class="op-sound__off">${both('Sound off', '声音关')}</span><span class="op-sound__on">${both('Sound on', '声音开')}</span></button></div>
      <div class="op-scr__box">
        <video class="op-v op-v--you" muted playsinline preload="none" poster="${ART}captcha-poster.jpg" aria-label="AI vs. CAPTCHA"></video>
        <button type="button" class="op-go" aria-label="Play">${PLAY}</button>
        <span class="op-heard">${both('This sound: it never heard a second of it', '这段声音，它一秒也没听过')}</span>
      </div>
      <div class="op-bar op-bar--you" role="slider" aria-label="Time" aria-valuemin="0" aria-valuemax="30" aria-valuenow="0" tabindex="0"><i class="op-bar__fill"></i></div>
      <div class="op-scr__nums"><span><b>900</b>${both(' frames', ' 帧')}</span><span><b>30</b>${both(' s of sound', ' 秒声音')}</span></div>
    </div>`;
  hero.append(stage);

  const $ = (s) => stage.querySelector(s);
  const scr = [...stage.querySelectorAll('.op-scr')];
  const you = $('.op-v--you'), it = $('.op-v--it');
  const go = $('.op-go'), soundBtn = $('.op-sound');
  const bars = [...stage.querySelectorAll('.op-bar')];
  const ciEl = $('.op-ci'), ctEl = $('.op-ct');
  const flash = $('.op-flash');
  const eyes = [...stage.querySelectorAll('.op-bar__eye')];
  const slider = $('.op-bar--you');

  let t = 0, playing = false, soundOn = false, raf = 0, shown = -2, loaded = false;

  const load = () => {
    if (loaded) return;
    loaded = true;
    you.src = SRC; you.preload = 'auto';
    // The left screen only ever shows a still (paused, seeked to a check): it fetches just the bytes around
    // each one instead of a second whole copy of the film (the right screen already has that)
    it.src = SRC; it.preload = 'metadata';
    const img = new Image();
    img.onload = () => { wall.style.setProperty('--sheet', `url(${ART}frames.webp)`); wall.classList.add('is-in'); };
    img.src = `${ART}frames.webp`;
  };

  // ---------- One clock (the film on the right); the left screen holds the last still it checked ----------
  const show = () => {
    lightWall(t, hero.classList.contains('is-started'));
    const p = t / DUR;
    bars.forEach((b) => b.style.setProperty('--p', p));
    slider.setAttribute('aria-valuenow', t.toFixed(1));
    let n = 0;
    while (n < CHECKS.length && CHECKS[n] <= t + 0.02) n++;
    if (n !== shown) {
      const fwd = n > shown && shown >= 0;
      shown = n;
      eyes.forEach((e, i) => e.classList.toggle('is-seen', i < n));
      ciEl.textContent = n;
      ctEl.textContent = n ? CHECKS[n - 1].toFixed(1) : '0.0';
      scr[0].classList.toggle('is-blank', n === 0);
      if (n) { load(); if (it.readyState >= 1) it.currentTime = CHECKS[n - 1]; else it.addEventListener('loadedmetadata', () => { it.currentTime = CHECKS[shown - 1] || 0; }, { once: true }); }
      if (fwd && playing && !still) { flash.classList.remove('is-on'); void flash.offsetWidth; flash.classList.add('is-on'); }
    }
  };
  const tick = () => {
    raf = 0;
    if (!playing) return;
    t = Math.min(DUR, you.currentTime);
    show();
    raf = requestAnimationFrame(tick);
  };
  const setPlaying = (on) => {
    playing = on;
    hero.classList.toggle('is-playing', on);
    go.setAttribute('aria-label', on ? 'Pause' : 'Play');
    cancelAnimationFrame(raf); raf = 0;
    if (on) raf = requestAnimationFrame(tick);
  };
  you.addEventListener('playing', () => setPlaying(true));
  you.addEventListener('pause', () => { setPlaying(false); t = you.currentTime; show(); });
  you.addEventListener('ended', () => { setPlaying(false); t = DUR; show(); });

  const play = () => {
    load();
    if (you.ended || t >= DUR - 0.05) { t = 0; you.currentTime = 0; }
    you.muted = !soundOn;
    hero.classList.add('is-started');
    const pr = you.play();
    if (pr) pr.catch(() => setPlaying(false));
  };
  const toggle = () => (playing ? you.pause() : play());
  const seek = (s) => {
    load();
    hero.classList.add('is-started');
    t = Math.max(0, Math.min(DUR - 0.01, s));
    if (you.readyState >= 1) you.currentTime = t;
    else you.addEventListener('loadedmetadata', () => { you.currentTime = t; }, { once: true });
    show();
  };

  go.addEventListener('click', toggle);
  scr.forEach((s) => s.querySelector('.op-scr__box').addEventListener('click', (e) => { if (!e.target.closest('button')) toggle(); }));
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    hero.classList.toggle('is-sound', soundOn);
    you.muted = !soundOn;
    if (soundOn && !playing) play();
  });

  // Drag either bar to move through the film
  bars.forEach((b) => {
    let drag = false, was = false;
    const at = (x) => { const r = b.getBoundingClientRect(); return Math.max(0, Math.min(1, (x - r.left) / r.width)) * DUR; };
    b.addEventListener('pointerdown', (e) => { drag = true; was = playing; b.setPointerCapture(e.pointerId); if (playing) you.pause(); seek(at(e.clientX)); });
    b.addEventListener('pointermove', (e) => { if (drag) seek(at(e.clientX)); });
    const end = () => { if (!drag) return; drag = false; if (was) play(); };
    b.addEventListener('pointerup', end);
    b.addEventListener('pointercancel', end);
  });
  slider.addEventListener('keydown', (e) => {
    const k = arrow(e); // or D / A
    const d = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0;
    if (d) { e.preventDefault(); seek(t + d); }
  });

  // ---------- Layout: a screen each side of the contents; above it, smaller, when the sides are short ----------
  const layout = () => {
    buildWall();
    const R = hero.getBoundingClientRect();
    const vis = (el) => el && el.getBoundingClientRect().width > 0;
    const toc = [...hero.querySelectorAll('.toc')].find(vis);
    const watch = hero.querySelector('.hero__watch');
    if (!toc || !watch) return;
    // Offsets, not bounding boxes: the words are still sliding in (translate) when this first runs
    const box = (el) => { let x = 0, y = 0, e = el; while (e && e !== hero) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { left: x, top: y, right: x + el.offsetWidth, bottom: y + el.offsetHeight }; };
    watch.style.marginBottom = '';
    const W = R.width;
    const T = box(toc);
    const Wt = box(watch);
    const seen = Math.min(R.height, innerHeight) - innerHeight * 0.05;
    const zone = Math.min(T.left, W - T.right) - 80;
    let side = zone >= 260;
    if (side) {
      const sw = Math.min(420, zone);
      scr.forEach((s) => { s.style.width = `${sw}px`; });
      const h = Math.max(...scr.map((s) => s.offsetHeight));
      const top = Math.max(Wt.bottom + 22, Math.min((T.top + T.bottom) / 2 - h / 2, seen - h));
      // Width alone decides: on a short window (100% zoom on a laptop) the screens stay beside the contents and
      // sit lower, rather than jumping above them; only if they would run out of the hero do they move
      if (top + h > R.height - 12) side = false;
      else scr.forEach((s, i) => {
        const cx = i === 0 ? T.left / 2 : T.right + (W - T.right) / 2;
        s.style.left = `${Math.round(cx - sw / 2)}px`;
        s.style.top = `${Math.round(top)}px`;
      });
    }
    if (!side) {
      // Side by side between the video links and the contents, which move down to make room
      const gap = 14;
      const sw = Math.min(300, (W - 32 - gap) / 2);
      scr.forEach((s) => { s.style.width = `${sw}px`; });
      const h = Math.max(...scr.map((s) => s.offsetHeight));
      watch.style.marginBottom = `${h + 44}px`;
      const top = Wt.bottom + 22;
      scr.forEach((s, i) => {
        s.style.left = `${Math.round(W / 2 + (i === 0 ? -sw - gap / 2 : gap / 2))}px`;
        s.style.top = `${Math.round(top)}px`;
      });
    }
    hero.classList.toggle('is-side', side);
    hero.classList.toggle('is-top', !side);
  };

  let lr = 0;
  const layoutSoon = () => { if (!lr) lr = requestAnimationFrame(() => { lr = 0; layout(); }); };
  layout();
  show();
  addEventListener('resize', layoutSoon, { passive: true });
  document.fonts?.ready.then(layoutSoon);
  new MutationObserver(layoutSoon).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang', 'class'] });
  setTimeout(layoutSoon, 2300); // once more after the entrance, in case anything moved while it ran

  // Off screen or in a hidden tab: the film pauses (play picks it up again)
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && playing) you.pause(); }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) you.pause(); });

  (window.requestIdleCallback || ((f) => setTimeout(f, 1200)))(load, { timeout: 2500 });
  // After the entrance it plays once, muted; sound only when asked
  if (!still) whenShown(() => setTimeout(() => { if (!hero.classList.contains('is-started') && !document.hidden) play(); }, 2000));
}
