// Hero for the Xiaowei piece (styles in hero.css).
// - Xiaowei's face: two green ovals, as on its WeChat icon. They follow the pointer, blink now and then,
//   and squint while it works. Click them to run the errands again.
// - The eight errands from the "one sentence, eight things" test, in the order asked. They all start
//   working, then settle where they really settled: failures first (its own progress report started
//   with what failed), the message as a confirm card waiting for a tap, the reminder done.
//   The clock runs the real 4 min 20 s, sped up.
// - Leave the tab and the title says what Xiaowei said when I left WeChat mid-task; come back and
//   unfinished errands show as interrupted.

const hero = document.querySelector('.hero--xw');
const sky = hero?.querySelector('.hero__sky');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Chrome may prerender this page (the Lab list prerenders a piece you hover): scripts run before anyone sees it.
// Anything that plays once on arrival waits until the page is really shown.
const whenShown = (fn) => (document.prerendering ? document.addEventListener('prerenderingchange', () => fn(), { once: true }) : fn());
const touch = matchMedia('(hover: none)').matches;

const ICONS = {
  latte: '<path d="M5 9.5h11v4.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.3a2.4 2.4 0 0 1 0 4.8H16"/><path d="M8.6 3.6c-.9 1.1.9 1.9 0 3M12.2 3.6c-.9 1.1.9 1.9 0 3"/>',
  taxi: '<path d="M3.5 16.5v-4l2.2-5h12.6l2.2 5v4z"/><path d="M3.5 12.5h17"/><circle cx="7.5" cy="16.8" r="1.7"/><circle cx="16.5" cy="16.8" r="1.7"/><path d="M10 7.5V5h4v2.5"/>',
  message: '<path d="M4 5.5h16v10.5H10.5L6.5 19.5V16H4z"/><path d="M8 10.8h.01M12 10.8h.01M16 10.8h.01"/>',
  parcel: '<path d="M4 8l8-4 8 4v8.5l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8.5M8 6l8 4"/>',
  reminder: '<circle cx="12" cy="13" r="6.5"/><path d="M12 9.5V13l2.4 1.6M4.8 6.2l2.6-2.2M19.2 6.2l-2.6-2.2"/>',
  font: '<text x="2.5" y="17">A</text><text x="13" y="17" style="font-size:10px">a</text><path d="M3 20.5h18" style="opacity:.5"/>',
  packet: '<rect x="6" y="3.5" width="12" height="17" rx="1.6"/><path d="M6 8.6c3 2.6 9 2.6 12 0"/><circle cx="12" cy="11.2" r="1.7"/>',
  weather: '<circle cx="8.5" cy="8.5" r="2.6"/><path d="M8.5 3.2v1M3.2 8.5h1M4.8 4.8l.7.7M12.2 4.8l-.7.7"/><path d="M8.2 19h9a3.2 3.2 0 0 0 .2-6.4 4.6 4.6 0 0 0-8.8 1.4 2.5 2.5 0 0 0-.4 5z"/>',
};
const TICK = '<svg viewBox="0 0 10 10"><path class="ok" d="M2 5.3l2 2 4-4.6"/></svg>';
const CROSS = '<svg viewBox="0 0 10 10"><path class="no" d="M3 3l4 4M7 3l-4 4"/></svg>';

// In the order I asked. `s`: where it settled. `at`: when it settles, in seconds of the sped-up run.
// `p`: how far round a failed ring stops. Outcomes are from the test record (see "One sentence, eight things").
const JOBS = [
  { k: 'latte', s: 'fail', at: 2.0, p: 40, en: ['Latte', 'Stuck in the mini program'], zh: ['拿铁', '卡在小程序里'] },
  { k: 'taxi', s: 'fail', at: 2.6, p: 25, en: ['Taxi', 'Stuck in the mini program'], zh: ['打车', '卡在小程序里'] },
  { k: 'message', s: 'half', at: 4.4, en: ['Message', 'Wrote it and put up a confirm card'], zh: ['发消息', '消息写好了，出了确认卡'] },
  { k: 'parcel', s: 'fail', at: 3.1, p: 15, en: ['Parcel', 'Asked me for the tracking number'], zh: ['查快递', '要我给单号'] },
  { k: 'reminder', s: 'done', at: 5.0, en: ['Reminder', 'Set; it went off at 8 the next morning'], zh: ['提醒', '设好了，第二天 8 点准时响'] },
  { k: 'font', s: 'fail', at: 3.5, p: 55, en: ['Font', 'Told me where the setting is'], zh: ['字体', '告诉我去哪改'] },
  { k: 'packet', s: 'fail', at: 3.9, p: 30, en: ['Red packet', 'Left it for me to send'], zh: ['红包', '留给我自己发'] },
  { k: 'weather', s: 'fail', at: 1.5, p: 65, en: ['Weather', '“Tool calls have reached the limit for now”'], zh: ['天气', '“目前工具调用已达上限”'] },
];
const RUN = 5.2; // seconds the 4:20 takes on screen
const REAL = 260; // 4 min 20 s

// What the card on hover calls each state
const STATES = {
  run: ['Working', '办理中'], done: ['Done', '办成'], half: ['Ready, waiting for my tap', '备好了，等我点'],
  fail: ['Not done', '没办成'], cut: ['Interrupted', '已中断'],
};
// Wide layout: the errands sit on a staggered grid in the zone right of the contents, never closer than this
const CELL_W = 68;
const CELL_H = 76;

const both = (en, zh) => `<span data-l="en" lang="en">${en}</span><span data-l="zh" lang="zh-CN">${zh}</span>`;

if (hero && sky) {
  // Background layers
  sky.insertAdjacentHTML('afterbegin', '<i class="xw-dots"></i><i class="xw-torch"><i></i></i><i class="xw-glow"></i>');

  // Face, errands, clock, notice. They live in the sky (behind the words) but take the pointer themselves.
  const eyes = document.createElement('div');
  eyes.className = 'xw-eyes';
  eyes.innerHTML = '<i class="xw-eye"><b></b></i><i class="xw-eye"><b></b></i>';
  const jobs = document.createElement('div');
  jobs.className = 'xw-jobs';
  jobs.innerHTML = JOBS.map((j, i) => `
    <i class="xw-job" data-k="${j.k}" style="--i:${i};--p:${j.p || 0};--d:${6 + (i % 3) * 1.7}s;--dl:${-i * 1.3}s">
      <span class="xw-job__dial">
        <svg viewBox="0 0 48 48"><circle class="xw-job__track" cx="24" cy="24" r="21"/><circle class="xw-job__arc" cx="24" cy="24" r="21" pathLength="100"/>
          <g class="xw-job__icon" transform="translate(12 12)">${ICONS[j.k]}</g></svg>
        <span class="xw-job__mark">${j.s === 'done' ? TICK : j.s === 'fail' ? CROSS : ''}</span>
      </span>
      <span class="xw-job__name">${both(j.en[0], j.zh[0])}</span>
      <span class="xw-tip">
        <span class="xw-tip__head">${both(j.en[0], j.zh[0])}<span class="xw-tip__state">${Object.entries(STATES).map(([k, [en, zh]]) => `<span data-st="${k}">${both(en, zh)}</span>`).join('')}</span></span>
        <span class="xw-tip__body">${both(j.en[1], j.zh[1])}</span>
      </span>
    </i>`).join('');
  const board = document.createElement('div');
  board.className = 'xw-board';
  board.innerHTML = `<span class="xw-board__time">0:00</span>
    <span class="xw-board__note">${both('Eight errands, one sentence · sped up', '一句话八件事 · 快进')}</span>
    <span class="xw-board__sum">${both('<b>1½</b> of 8 done', '八件成 <b>1.5</b> 件')}</span>`;
  const toast = document.createElement('div');
  toast.className = 'xw-toast';
  toast.innerHTML = both('Detected that you left WeChat. The current task has been interrupted; please stay in WeChat while a mini program task is running.<small>What Xiaowei told me when I switched apps. Click the eyes to start again.</small>',
    '检测到你离开了微信，当前任务已中断，小程序任务进行期间请留在微信里面。<small>我切出微信时小微原话。点眼睛重新开始。</small>');
  // On a layer of their own above the words, so a card opened over the contents covers them cleanly.
  // The layer ignores the pointer; only the eyes and the errands take it.
  const stage = document.createElement('div');
  stage.className = 'xw-stage';
  stage.setAttribute('aria-hidden', 'true');
  stage.append(eyes, jobs, board, toast);
  hero.append(stage);

  const jobEls = [...jobs.children];
  const timeEl = board.querySelector('.xw-board__time');

  // ---------- Layout: eyes in the free space left of the contents, errands to the right ----------
  let narrow = false;
  // Read once per layout, used by every pointer move: where the hero and the eyes are, in page coordinates
  const geo = { top: 0, left: 0, ex: 0, ey: 0, w: 60 };
  const torch = sky.querySelector('.xw-torch'), torchDots = torch.firstElementChild;
  const layout = () => {
    const H = hero.getBoundingClientRect();
    geo.top = H.top + scrollY; geo.left = H.left + scrollX;
    torchDots.style.setProperty('--hw', `${H.width}px`);
    torchDots.style.setProperty('--hh', `${H.height}px`);
    const vis = (el) => el && el.getBoundingClientRect().width > 0;
    const toc = [...hero.querySelectorAll('.toc')].find(vis);
    const watch = hero.querySelector('.hero__watch');
    const date = hero.querySelector('.hero__date');
    if (!toc || !watch) return;
    watch.style.marginBottom = '';
    // Wide: the eyes need room left of the contents, the errands a grid of at least two columns to the right.
    // Whether that fits depends only on the width beside the contents; the narrow layout then makes room for its row.
    let T = toc.getBoundingClientRect();
    const Wt = watch.getBoundingClientRect();
    const left = T.left - H.left, right = H.width - (T.right - H.left);
    const top = Wt.bottom - H.top + 30;
    const x0 = T.right - H.left + Math.max(32, right * 0.08), x1 = H.width - Math.max(36, right * 0.08);
    // Everything must be on the first screen: above the fade at the bottom of the hero, and above the
    // window's bottom edge, which in Safari (taller toolbar) sits higher than in Chrome
    const seen = Math.min(H.height, innerHeight) - innerHeight * 0.09 - 20;
    // Down to the bottom of the contents: width alone decides the wide layout, so a short window (100% zoom on
    // a laptop) keeps the same picture as a tall one, the lower row just sits lower
    const y0 = top + 70, y1 = T.bottom - H.top;
    // As few rows as fit: four columns if there is room, else three, else two
    let cols = 0;
    for (const c of [4, 3, 2]) if ((x1 - x0) / c >= CELL_W && Math.ceil(JOBS.length / c) * CELL_H <= y1 - y0 + 12) { cols = c; break; }
    narrow = left < 150 || cols === 0;
    hero.classList.toggle('is-narrow', narrow);
    T = toc.getBoundingClientRect();
    const bottom = T.bottom - H.top;
    const set = (el, x, y) => { el.style.left = `${x}px`; el.style.top = `${y}px`; };

    if (!narrow) {
      // Eyes: middle of the left zone, a little low, sized to it
      const w = Math.max(34, Math.min(92, left * 0.15, (bottom - top) * 0.2));
      const ex = left * 0.48, ey = Math.min(top + (bottom - top) * 0.5, seen - w);
      eyes.style.setProperty('--w', `${w}px`);
      hero.style.setProperty('--ex', `${ex}px`); geo.ex = ex; geo.ey = ey; geo.w = w;
      hero.style.setProperty('--ey', `${ey}px`);
      toast.style.top = `${ey - w * 1.15}px`;
      // Errands: a compact grid right under the clock, in the order asked; every other row is nudged
      // a little sideways so it reads loose. Cells never overlap.
      const rows = Math.ceil(JOBS.length / cols);
      const cw = (x1 - x0) / cols, ch = CELL_H;
      // The clock is centred over the grid, but never runs past the window's edge (the English note is long)
      const half = board.offsetWidth / 2;
      set(board, Math.min((x0 + x1) / 2, H.width - half - 16), top);
      jobEls.forEach((el, i) => {
        const r = Math.floor(i / cols), c = i % cols;
        const x = x0 + (c + 0.5) * cw + (r % 2 ? 0.14 : -0.06) * cw, y = y0 + (r + 0.5) * ch - 10;
        el.hidden = false;
        set(el, x, y);
        el.toggleAttribute('data-up', r >= rows / 2);
        el.dataset.edge = x + 130 > H.width ? 'r' : '';
      });
    } else {
      // Phones: eyes small, between the bar and the date; errands in one row in the gap above the contents
      const D = date.getBoundingClientRect();
      const w = 20;
      eyes.style.setProperty('--w', `${w}px`);
      // centred over the date, clear of it; the bar's logo and links are at the sides, so the middle is free
      const ex = H.width / 2, ey = Math.max(50, Math.min((D.top - H.top) - 58, (D.top - H.top) - 2 * w - 10));
      hero.style.setProperty('--ex', `${ex}px`); geo.ex = ex; geo.ey = ey; geo.w = w;
      hero.style.setProperty('--ey', `${ey}px`);
      // The row sits in the room hero.css keeps under the video links: the clock, then the eight errands
      // If the gap is too small, the contents move down: the row is never left out
      const w0 = Wt.bottom - H.top;
      let gap = (T.top - H.top) - w0;
      if (gap < 90) {
        watch.style.marginBottom = `${parseFloat(getComputedStyle(watch).marginBottom) + 90 - gap}px`;
        gap = 90;
      }
      const fits = true;
      const span = Math.min(H.width - 76, 470), step = span / (JOBS.length - 1);
      const y = w0 + Math.max(26, gap / 2 - 22); // bottom of the clock line; the dials hang 24px under it
      jobEls.forEach((el, i) => {
        el.hidden = !fits;
        set(el, (H.width - span) / 2 + step * i, y + 24);
        el.setAttribute('data-up', ''); // open upward, over the clock, not over the contents
        el.dataset.edge = i < 2 ? 'l' : i >= JOBS.length - 2 ? 'r' : '';
      });
      board.hidden = !fits;
      toast.style.top = `${w0 + 8}px`;
      set(board, H.width / 2, y);
      return;
    }
    board.hidden = false;
  };
  layout();
  // Again once the words have finished sliding in: the first pass measured them mid-slide
  setTimeout(layout, 2300);
  addEventListener('resize', layout, { passive: true });
  document.fonts?.ready.then(layout);
  // The contents list changes with the language
  new MutationObserver(layout).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang'] });

  // ---------- The run ----------
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let timers = [], raf = 0, running = false, started = 0;
  const settle = (el, j) => { el.dataset.s = j.s; };
  const finish = () => {
    running = false;
    eyes.classList.remove('is-busy');
    timeEl.textContent = fmt(REAL);
    board.classList.add('is-over');
    blink();
  };
  const run = () => {
    timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf);
    board.classList.remove('is-over');
    toast.classList.remove('is-on');
    if (still) { jobEls.forEach((el, i) => settle(el, JOBS[i])); finish(); return; }
    running = true;
    eyes.classList.add('is-busy');
    jobEls.forEach((el) => { el.dataset.s = 'run'; });
    started = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - started) / 1000 / RUN);
      timeEl.textContent = fmt(t * REAL);
      if (t < 1 && running) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    JOBS.forEach((j, i) => timers.push(setTimeout(() => { settle(jobEls[i], j); glance(jobEls[i]); }, j.at * 1000)));
    timers.push(setTimeout(finish, RUN * 1000));
  };

  // ---------- The eyes ----------
  const eyeEls = [...eyes.querySelectorAll('.xw-eye')];
  let lastMove = 0;
  const look = (x, y) => {
    // The eyes' centre from the cached layout, not from the DOM: no layout read per move
    const cx = geo.left + geo.ex - scrollX, cy = geo.top + geo.ey - scrollY, w = geo.w;
    const a = Math.atan2(y - cy, x - cx), d = Math.min(1, Math.hypot(x - cx, y - cy) / 420);
    const tx = Math.cos(a) * w * 0.34 * d, ty = Math.sin(a) * w * 0.3 * d;
    // Looking sideways, the far eye narrows a little, like a face turning
    const turn = Math.cos(a) * d;
    eyeEls[0].style.transform = `translate(${tx}px, ${ty}px) scaleX(${1 - Math.max(0, turn) * 0.1})`;
    eyeEls[1].style.transform = `translate(${tx}px, ${ty}px) scaleX(${1 - Math.max(0, -turn) * 0.1})`;
  };
  // When nobody is moving the pointer, it watches whichever errand just settled
  const glance = (el) => {
    if (performance.now() - lastMove < 1800) return;
    const r = el.getBoundingClientRect();
    look(r.left + r.width / 2, r.top + r.height / 2);
  };
  const blink = () => {
    eyes.classList.add('is-blink');
    setTimeout(() => eyes.classList.remove('is-blink'), 140);
  };

  if (!still) {
    // Pointer moves come faster than frames: keep the last one, act on it once per frame
    let px = 0, py = 0, queued = 0;
    const apply = () => {
      queued = 0;
      look(px, py);
      const tx = `${px - geo.left + scrollX}px`, ty = `${py - geo.top + scrollY}px`;
      for (const el of [torch, torchDots]) { el.style.setProperty('--tx', tx); el.style.setProperty('--ty', ty); }
    };
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      lastMove = performance.now();
      px = e.clientX; py = e.clientY;
      if (!queued) queued = requestAnimationFrame(apply);
    }, { passive: true });
    if (touch) setInterval(() => { if (!running) look(Math.random() * innerWidth, Math.random() * innerHeight * 0.7); }, 2800);
    // Blink every few seconds, sometimes twice
    const idle = () => {
      blink();
      if (Math.random() < 0.3) setTimeout(blink, 280);
      setTimeout(idle, 2400 + Math.random() * 3400);
    };
    setTimeout(idle, 3200);
  }
  eyes.addEventListener('pointerenter', () => { blink(); setTimeout(blink, 260); });
  eyes.addEventListener('click', () => { blink(); run(); });

  // ---------- Leave the page ----------
  // Leaving is either hiding the tab or leaving the browser window (switching apps: Chrome keeps the page
  // "visible" then, so the window's blur is the only sign). Whichever comes first counts; the other is ignored.
  const root = document.documentElement;
  const zh = () => root.dataset.lang === 'zh';
  const pageTitle = () => root.dataset[zh() ? 'titleZh' : 'titleEn'] || document.title; // the language on screen now, as lab.js sets it
  const leftMsg = () => (zh() ? '检测到你离开了微信…' : 'Detected that you left WeChat…');
  let away = false;
  const leave = () => {
    if (away) return;
    away = true;
    {
      document.title = leftMsg();
      if (running) {
        running = false;
        timeEl.textContent = fmt(Math.min(1, (performance.now() - started) / 1000 / RUN) * REAL);
        timers.forEach(clearTimeout); timers = [];
        cancelAnimationFrame(raf);
        eyes.classList.remove('is-busy');
        jobEls.forEach((el) => { if (el.dataset.s === 'run') el.dataset.s = 'cut'; });
        hero.dataset.cut = '1';
      }
    }
  };
  const back = () => {
    if (!away) return;
    away = false;
    document.title = pageTitle();
    if (hero.dataset.cut) {
      delete hero.dataset.cut;
      toast.classList.add('is-on');
      blink();
      setTimeout(() => toast.classList.remove('is-on'), 7000);
    }
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? leave() : back()));
  addEventListener('blur', leave);
  addEventListener('focus', back);

  // Start once the face has come in (on a page that is really being looked at)
  whenShown(() => setTimeout(run, still ? 0 : 1700));
}
