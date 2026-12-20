// Hero for the voice-input piece (styles in hero.css).
// - A strip of waveform across the hero plays the first sentence of clip 3, read aloud, Chinese with English names in it.
// - Six input boxes, ranked by total score, "type" what each app really wrote for that sentence.
//   WeType and Doubao write while the line is still playing; the other four only show a little level bar
//   jumping, then paste the whole line after you stop, after their measured median delay (Table 2).
//   Words they got wrong are marked in red.
// - Hover a box for its score and what happened. Click the strip to play the line again.
// - Sound is off on arrival. The speaker switch only shows once the clip file is really there;
//   turning it on plays the line again with sound, and the playhead follows the audio's own clock.

const hero = document.querySelector('.hero--vo');
const sky = hero?.querySelector('.hero__sky');
// Where the voice starts and stops along the strip
const V0 = 0.08, V1 = 0.92;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Chrome may prerender this page (the Lab list prerenders a piece you hover): scripts run before anyone sees it.
// Anything that plays once on arrival waits until the page is really shown.
const whenShown = (fn) => (document.prerendering ? document.addEventListener('prerenderingchange', () => fn(), { once: true }) : fn());
const both = (en, zh) => `<span data-l="en" lang="en">${en}</span><span data-l="zh" lang="zh-CN">${zh}</span>`;

const SAID = '今天先用 Claude Code 把粗剪做完，然后让 Codex 把标题过一遍';
// Output split into [text, wrong?] pieces, as each app wrote it. `clip`: its score on clip 3 (0–2).
// `live`: writes while you talk. `lag`: stop to last word, median of 15 short clips, seconds (Table 2).
const APPS = [
  { k: 'wetype', logo: 'wetype.png', name: ['WeType', '微信输入法'], total: 80.7, live: true, lag: 0.35, clip: 2, out: [['今天先用 Claude Code 把粗剪做完 然后让 Codex 把标题过一遍']],
    note: ['Every word right, written as I spoke.', '一字不差，边说边出。'] },
  { k: 'doubao', logo: 'doubao.png', name: ['Doubao Input', '豆包输入法'], total: 77.1, live: true, lag: 0.65, clip: 1, out: [['今天先用'], ['claude', 1], ['把'], ['粗检', 1], ['做完，然后让codex把标题过一遍。']],
    note: ['Dropped the “Code” in Claude Code, and wrote 粗剪 (rough cut) as 粗检.', '把 Claude Code 写成 claude，漏了 Code；“粗剪”写成了“粗检”。'] },
  { k: 'wispr', logo: 'wispr.png', name: ['Wispr Flow', 'Wispr Flow'], total: 64.3, live: false, lag: 0.48, clip: 1, out: [['今天先用 Claude Code 把'], ['初剪', 1], ['做完，然后让 Codex 把标题过一遍。']],
    note: ['One slip: 粗剪 (rough cut) became 初剪 (first cut).', '只错一处：“粗剪”写成了“初剪”。'] },
  { k: 'chatgpt', logo: 'chatgpt.png', name: ['ChatGPT', 'ChatGPT'], total: 62.5, live: false, lag: 1.65, clip: 1, out: [['今天先用'], ['Cloud', 1], [' Code把'], ['初剪', 1], ['做完然后让Codex把标题过一遍']],
    note: ['Heard Claude as “Cloud”, and wrote 初剪 for 粗剪. The slowest to arrive.', '把 Claude 听成 Cloud，“粗剪”写成“初剪”；出得也最慢。'] },
  { k: 'typeless', logo: 'typeless.png', name: ['Typeless', 'Typeless'], total: 54.0, live: false, lag: 1.38, clip: 2, out: [['今天先用 Claude Code 把粗剪做完，然后让 Codex 把标题过一遍。']],
    note: ['Right on this clip. It has no raw mode, and its rewriting cost it elsewhere.', '这段全对；它没有原样模式，别的段被它改写扣了分。'] },
  { k: 'betterwispr', logo: 'betterwispr.svg', name: ['BetterWispr', 'BetterWispr'], total: 48.9, live: false, lag: 1.10, clip: 1, out: [['今天先用'], ['Cloud', 1], [' Code把'], ['粗简', 1], ['做完然后让Codex把标题过一遍']],
    note: ['Claude became “Cloud” and 粗剪 became 粗简; later in the clip, Anthropic became “Enthropic”.', '把 Claude 听成 Cloud，“粗剪”写成“粗简”；同一段后面 Anthropic 拼成了 Enthropic。'] },
];
let PLAY = 4.19; // seconds the sentence lasts: the length of clip3-line.mp3 (and its real length once the file loads)
const AUDIO = ''; // put a recording of the sentence in public/ and its path here: the sound switch then appears
const LIVE_LAG = 0.25; // how far behind the voice the live apps' text runs, as a share of a second

if (hero && sky) {
  // ---------- Pieces ----------
  const stage = document.createElement('div');
  stage.className = 'vo-stage';
  const strip = document.createElement('div');
  strip.className = 'vo-strip';
  strip.innerHTML = `
    <span class="vo-strip__label">${both('Clip 3 · same audio into all six', '第 3 段 · 同一段音频喂给六家')}</span>
    <canvas class="vo-strip__wave" aria-hidden="true"></canvas>
    <span class="vo-strip__ctl">
      <button type="button" class="vo-strip__sound" aria-pressed="false" hidden><svg viewBox="0 0 16 16" aria-hidden="true"><path class="vo-spk" d="M2.5 6h2.6L8.5 3v10L5.1 10H2.5z"/><path class="vo-on" d="M10.6 5.6a3.4 3.4 0 0 1 0 4.8M12.4 3.8a6 6 0 0 1 0 8.4"/><path class="vo-off" d="M10.5 6l4 4M14.5 6l-4 4"/></svg><span class="vo-strip__sound-off">${both('Sound off', '声音 关')}</span><span class="vo-strip__sound-on">${both('Sound on', '声音 开')}</span></button>
      <button type="button" class="vo-strip__play">${both('Play the line again', '再放一遍')}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7.5-4.5z"/></svg></button>
    </span>
    <span class="vo-strip__said" aria-hidden="true"><span class="vo-strip__who">${both('Said', '原话')}</span>${SAID}</span>`;
  const lanes = document.createElement('div');
  lanes.className = 'vo-lanes';
  lanes.setAttribute('aria-hidden', 'true');
  lanes.innerHTML = APPS.map((a, i) => `
    <div class="vo-lane" data-k="${a.k}" data-side="${i < 3 ? 'l' : 'r'}" style="--i:${i}">
      <span class="vo-lane__head"><b class="vo-lane__rank">${i + 1}</b><img class="vo-lane__logo" src="/lab/voice-input-six-apps/logos/${a.logo}" alt="" width="18" height="18" decoding="async"><span class="vo-lane__name">${both(a.name[0], a.name[1])}</span><span class="vo-lane__meta"></span></span>
      <span class="vo-lane__box"><span class="vo-lane__text"></span><i class="vo-lane__caret"></i><span class="vo-lane__level"><i></i><i></i><i></i><i></i><i></i></span></span>
      <span class="vo-tip">
        <span class="vo-tip__head">${both(a.name[0], a.name[1])}<span class="vo-tip__score">${both(`${a.total.toFixed(1)} · #${i + 1} of 6`, `${a.total.toFixed(1)} 分 · 第 ${i + 1}`)}</span></span>
        <span class="vo-tip__row">${a.live ? both('Writes while you talk', '边说边出字') : both('Writes after you stop', '说完才出字')} · ${both(`last word ${a.lag.toFixed(2)} s after you stop`, `停录后 ${a.lag.toFixed(2)} 秒出完`)}</span>
        <span class="vo-tip__body">${both(a.note[0], a.note[1])}</span>
        <span class="vo-tip__row vo-tip__clip">${both(`Clip 3 score: ${a.clip} of 2`, `第 3 段得分：${a.clip} / 2`)}</span>
      </span>
    </div>`).join('');
  stage.append(lanes, strip);
  hero.append(stage);
  const laneEls = [...lanes.children];
  const textEls = laneEls.map((el) => el.querySelector('.vo-lane__text'));
  const metaEls = laneEls.map((el) => el.querySelector('.vo-lane__meta'));
  const canvas = strip.querySelector('canvas');
  const ctx = canvas.getContext('2d');

  // Each app's output as characters, each knowing whether it is wrong
  const chars = APPS.map((a) => a.out.flatMap(([t, bad]) => [...t].map((c) => [c, !!bad])));
  const render = (i, n) => {
    let html = '', open = false;
    for (const [c, bad] of chars[i].slice(0, n)) {
      if (bad && !open) { html += '<mark>'; open = true; }
      if (!bad && open) { html += '</mark>'; open = false; }
      html += c === ' ' ? ' ' : c.replace('<', '&lt;');
    }
    if (open) html += '</mark>';
    textEls[i].innerHTML = html;
  };

  // ---------- The waveform: the real loudness of the sentence (clip3-line.mp3, 120 even steps, 0–99) ----------
  const ENV = [1,25,50,55,71,71,54,30,19,20,43,37,42,45,38,22,4,12,8,68,87,90,95,35,5,22,7,73,87,79,26,27,8,27,64,50,17,8,12,7,34,73,38,15,36,33,21,11,10,31,59,57,49,61,46,37,32,31,28,13,11,26,31,21,28,45,51,36,43,63,55,21,11,5,18,8,47,96,99,27,87,93,41,7,6,11,4,1,34,48,40,22,6,4,47,49,55,48,5,6,13,30,9,4,21,64,55,46,34,22,18,29,40,29,20,13,4,1,1,0];
  let bars = [];
  const makeBars = (n) => {
    let seed = 7;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // Low hiss before and after; in between, the loudest moment under each bar (square root, so quiet syllables still show)
    bars = Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1);
      if (t < V0 || t > V1) return 0.04 + r() * 0.04;
      const a = Math.floor(((t - V0) / (V1 - V0)) * ENV.length), b = Math.max(a + 1, Math.floor(((t + 1 / n - V0) / (V1 - V0)) * ENV.length));
      const peak = Math.max(...ENV.slice(Math.min(a, ENV.length - 1), Math.min(b, ENV.length)));
      return Math.max(0.06, Math.sqrt(peak / 99));
    });
  };

  let W = 0, H = 0, k = 1, narrow = false;
  let px = -1, pull = 0; // pointer x on the strip, and how much the bars near it rise
  let t0 = 0, playing = false, raf = 0, prog = 0, doneAt = 0;

  // ---------- Layout ----------
  const layout = () => {
    const R = hero.getBoundingClientRect();
    const vis = (el) => el && el.getBoundingClientRect().width > 0;
    const toc = [...hero.querySelectorAll('.toc')].find(vis);
    const watch = hero.querySelector('.hero__watch');
    if (!toc || !watch) return;
    // Offsets, not bounding boxes: the words are still sliding in (translate) when this first runs
    const box = (el) => { let x = 0, y = 0, e = el; while (e && e !== hero) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { left: R.left + x, top: R.top + y, right: R.left + x + el.offsetWidth, bottom: R.top + y + el.offsetHeight }; };
    watch.style.marginBottom = '';
    let T = box(toc);
    const Wt = box(watch);
    const zone = Math.min(T.left - R.left, R.right - T.right) - 40;
    // Level with the contents, the full height of the list. Width alone decides side by side: a short window
    // (100% zoom on a laptop) keeps the same picture as a tall one, the bottom row just sits lower.
    const top = T.top - R.top, bottom = T.bottom - R.top;
    // Answers on one line where they can: the type shrinks half a pixel at a time, down to 11.5px, for lanes lw wide.
    // Measured with every line written out in full, the way the boxes end up. Returns the tallest box.
    const fit = (lw) => {
      laneEls.forEach((el) => { el.style.width = `${lw}px`; el.style.minHeight = ''; });
      const saved = textEls.map((e) => e.innerHTML);
      APPS.forEach((_, i) => render(i, chars[i].length));
      const oneLine = (e) => { const r = e.getClientRects(); return !r.length || Math.abs(r[r.length - 1].top - r[0].top) < 2; };
      for (let fs = 13; fs >= 11.5; fs -= 0.5) {
        lanes.style.setProperty('--vo-fs', `${fs}px`);
        if (textEls.every(oneLine)) break;
      }
      const lh = Math.max(...laneEls.map((el) => el.offsetHeight));
      textEls.forEach((e, i) => { e.innerHTML = saved[i]; });
      laneEls.forEach((el) => { el.style.minHeight = `${lh}px`; });
      return lh;
    };
    // Side by side with the contents (three each side, level with it) when there is room for three rows;
    // otherwise stacked under the strip, above the contents, which move down to make room. Never left out.
    let side = zone >= 210 && bottom - top >= 3 * 58;
    let lw = 0, lh = 0, step = 0;
    if (side) {
      lw = Math.min(430, zone);
      lh = fit(lw);
      step = Math.max(lh + 12, (bottom - top) / 3);
      if (top + 2 * step + lh > R.height - 12) side = false;
    }
    narrow = !side;
    hero.classList.toggle('is-narrow', narrow);
    // The strip: in the gap between the video links and the contents, across the whole width.
    // Side by side: the wave gets what is left once the label and the "said" line (measured, they wrap
    // differently per language) have their room, between 28 and 64px. Stacked: a fixed 44px.
    strip.style.setProperty('--h', '40px');
    const rest = strip.offsetHeight - 40;
    let sh, stripTop;
    if (side) {
      const gap = T.top - Wt.bottom;
      sh = Math.max(28, Math.min(64, gap - rest - 14));
      stripTop = Wt.bottom - R.top + Math.max(4, (gap - sh - rest) / 2);
    } else {
      sh = 44;
      stripTop = Wt.bottom - R.top + 14;
    }
    strip.style.setProperty('--h', `${sh}px`);
    strip.style.top = `${stripTop}px`;
    W = strip.querySelector('.vo-strip__wave').getBoundingClientRect().width;
    H = sh;
    k = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * k);
    canvas.height = Math.round(H * k);
    makeBars(Math.max(40, Math.floor(W / 7)));
    if (side) {
      laneEls.forEach((el, i) => {
        const s2 = i < 3 ? -1 : 1, row = i % 3;
        const cx = s2 < 0 ? (T.left - R.left) / 2 : (T.right - R.left) + (R.right - T.right) / 2;
        el.style.width = `${lw}px`;
        el.style.left = `${cx - lw / 2}px`;
        el.style.top = `${top + row * step}px`;
        el.toggleAttribute('data-up', row === 2);
      });
    } else {
      // Two columns (1–3 left, 4–6 right, as side by side) where they fit, else one column in rank order
      const Wd = R.width, gapX = 14, pad = 16;
      const cols = Wd >= 600 ? 2 : 1;
      lw = Math.min(430, (Wd - 2 * pad - (cols - 1) * gapX) / cols);
      lh = fit(lw);
      const rows = 6 / cols, y0 = stripTop + strip.offsetHeight + 16;
      laneEls.forEach((el, i) => {
        const c = cols === 2 ? (i < 3 ? 0 : 1) : 0, r = cols === 2 ? i % 3 : i;
        el.style.left = `${Wd / 2 - (cols * lw + (cols - 1) * gapX) / 2 + c * (lw + gapX)}px`;
        el.style.top = `${y0 + r * (lh + 10)}px`;
        el.toggleAttribute('data-up', r === rows - 1);
      });
      // Push the contents down below the last row
      const end = y0 + rows * (lh + 10) - 10;
      watch.style.marginBottom = `${Math.ceil(end - (Wt.bottom - R.top) + 28)}px`;
    }
    draw();
  };

  // ---------- Drawing the strip ----------
  const draw = (now = performance.now()) => {
    if (!W) return;
    const light = !document.documentElement.classList.contains('dark');
    const ink = light ? '20,20,19' : '255,255,255';
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const n = bars.length, bw = W / n, head = V0 + (V1 - V0) * prog;
    for (let i = 0; i < n; i++) {
      const x = i * bw + bw / 2, t = i / (n - 1);
      let a = bars[i];
      // Bars near the pointer stand up, like a voice getting closer to the mic
      if (px >= 0) a = Math.min(1, a + pull * 0.6 * Math.exp(-(((x - px) / 46) ** 2)));
      // The bar under the playhead pulses with the voice
      if (playing && Math.abs(t - head) < 0.012) a = Math.min(1, a * (1.15 + 0.2 * Math.sin(now / 60)));
      const h = Math.max(2, a * (H - 6));
      // Heard: ink. Not yet heard: faint. Red only right behind the playhead, fading as the sound passes
      const heard = t <= head, d = head - t;
      const red = playing && heard && d < 0.06 ? 1 - d / 0.06 : 0;
      ctx.fillStyle = red > 0 ? `rgba(255,77,77,${0.35 + 0.6 * red})` : heard ? `rgba(${ink},${t > V0 && t < V1 ? 0.8 : 0.35})` : `rgba(${ink},0.22)`;
      const w = Math.max(1.5, bw * 0.42);
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x - w / 2, (H - h) / 2, w, h, w / 2) : ctx.rect(x - w / 2, (H - h) / 2, w, h);
      ctx.fill();
    }
    // The playhead
    if (prog > 0 && prog < 1) {
      ctx.fillStyle = `rgba(${ink},0.8)`;
      ctx.fillRect(Math.round(head * W), 0, 1, H);
    }
  };

  // ---------- The run ----------
  const finishAll = () => {
    APPS.forEach((a, i) => { render(i, chars[i].length); metaEls[i].textContent = `${a.lag.toFixed(2)} s`; laneEls[i].dataset.s = 'done'; });
    prog = 1; playing = false;
    hero.classList.add('is-done');
    draw();
  };
  const tick = (now) => {
    raf = 0;
    const t = (now - t0) / 1000;
    prog = Math.min(1, t / PLAY);
    playing = prog < 1;
    const after = t - PLAY; // seconds since the voice stopped
    APPS.forEach((a, i) => {
      const el = laneEls[i];
      if (a.live) {
        // Text follows the voice a beat behind; the last word lands `lag` after the stop
        const f = playing ? Math.max(0, (t - LIVE_LAG) / PLAY) : Math.min(1, 0.94 + 0.06 * (after / a.lag));
        const n = Math.round(chars[i].length * Math.min(1, f * (playing ? 0.94 : 1)));
        if (el.dataset.n !== String(n)) { el.dataset.n = n; render(i, n); }
        el.dataset.s = n >= chars[i].length ? 'done' : t > 0.15 ? 'live' : 'wait';
      } else if (after < a.lag) {
        el.dataset.s = t > 0.15 ? 'listen' : 'wait'; // just the little level bar, jumping
      } else if (el.dataset.s !== 'done') {
        render(i, chars[i].length);
        el.dataset.s = 'done';
        el.classList.remove('is-pop');
        void el.offsetWidth;
        el.classList.add('is-pop');
      }
      if (el.dataset.s === 'done' && !metaEls[i].textContent) metaEls[i].textContent = `${a.lag.toFixed(2)} s`;
    });
    draw(now);
    if (after < 1.8) raf = requestAnimationFrame(tick);
    else { doneAt = now; hero.classList.add('is-done'); }
  };
  // ---------- Sound: off until the reader turns it on ----------
  let audio = null, soundOn = false;
  const soundBtn = strip.querySelector('.vo-strip__sound');
  const play = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    hero.classList.remove('is-done');
    laneEls.forEach((el, i) => { el.dataset.s = 'wait'; el.dataset.n = '0'; textEls[i].innerHTML = ''; metaEls[i].textContent = ''; el.classList.remove('is-pop'); });
    if (audio) { audio.pause(); audio.currentTime = 0; }
    if (still && !soundOn) { finishAll(); return; }
    const go = () => { t0 = performance.now() - (soundOn && audio ? audio.currentTime * 1000 : 0); raf = requestAnimationFrame(tick); };
    if (soundOn && audio) audio.play().then(go, go); // start the picture when the sound really starts
    else go();
  };
  if (audio === null && AUDIO) {
    // Only offer sound if the file is there and really is audio (a dev server answers a missing path with a page)
    const offer = () => fetch(AUDIO, { method: 'HEAD' }).then((r) => {
      if (!r.ok || !/^audio\//.test(r.headers.get('content-type') || '')) return;
      audio = new Audio();
      audio.preload = 'metadata';
      audio.src = AUDIO;
      audio.addEventListener('loadedmetadata', () => { if (isFinite(audio.duration) && audio.duration > 0.5) PLAY = audio.duration; }, { once: true });
      soundBtn.hidden = false;
    }, () => {});
    (window.requestIdleCallback || setTimeout)(offer, { timeout: 2500 });
  }
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    if (soundOn) { audio.preload = 'auto'; play(); } // turning it on plays the line, so you hear what the six heard
    else audio.pause();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && audio) audio.pause(); });

  // ---------- Pointer on the strip ----------
  const wave = strip.querySelector('.vo-strip__wave');
  let pullRaf = 0, pullTo = 0;
  const settle = () => {
    pullRaf = 0;
    pull += (pullTo - pull) * 0.18;
    if (!raf) draw();
    if (Math.abs(pullTo - pull) > 0.01) pullRaf = requestAnimationFrame(settle);
    else if (!pullTo) px = -1;
  };
  wave.addEventListener('pointermove', (e) => {
    px = e.clientX - wave.getBoundingClientRect().left;
    pullTo = 1;
    if (!pullRaf) pullRaf = requestAnimationFrame(settle);
  });
  wave.addEventListener('pointerleave', () => { pullTo = 0; if (!pullRaf) pullRaf = requestAnimationFrame(settle); });
  wave.addEventListener('click', play);
  strip.querySelector('.vo-strip__play').addEventListener('click', play);

  // ---------- Keep in step with the page ----------
  let lr = 0;
  const layoutSoon = () => { if (!lr) lr = requestAnimationFrame(() => { lr = 0; layout(); }); };
  layout();
  addEventListener('resize', layoutSoon, { passive: true });
  document.fonts?.ready.then(layoutSoon);
  new MutationObserver(layoutSoon).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang', 'class'] });

  // Once more after the entrance, in case anything moved while it ran
  setTimeout(layoutSoon, 2300);

  // Start once the words have come in
  whenShown(() => setTimeout(play, still ? 0 : 1500));
}
