// Hero for the interest-cards piece (styles in hero.css): say a sentence, and a thing you can play turns up
// between the videos of a feed.
// - Left, how a card comes about (figure 2 of the piece): a sentence in plain words, the AI builds it, it passes
//   review and goes into the feed. The sentences are ours, written for the three cards here.
// - Right, a phone. Its feed swipes past a video and stops on a card, and the card works. Three of them:
//   1. Wait for red: the screen turns red, you tap, it gives your time. The scale under it is the 2 seconds
//      Douyin judges a card by (2-second skip rate, section "Why the platforms push them").
//   2. Five seconds: stop the clock at 5.00 without seeing it.
//   3. Days alive: a small version of the real "Days-alive calculator", which the Interest Card Helper showed with
//      15.494 million people using it on 2026-12-06 (figure 1).
// - Background: who is after it (tables 2 and 3 of the piece). The platforms and startups by their own logos, each with
//   the name it gives these things. They float around the page, and now and then one makes a move for the phone. While
//   you wait for red they edge in; the moment the card turns red they all rush it. WeChat stays where it is, as in the
//   piece: it has no feed to put them in. Each logo leads to the section about it.
//   Logos: simple-icons (CC0) for Douyin (the TikTok mark), Bilibili, Xiaohongshu, Kuaishou, YouTube, Meta and WeChat;
//   Astrocade's from its site, Loopit's from its App Store icon (both 2026-12-14).
// - One main action: tap the card. Swipe (the button, a drag up on the phone, or the arrow keys / W S) brings the next.

import { arrow } from '../../shared/keys.js';

const hero = document.querySelector('.hero--ic');
const sky = hero?.querySelector('.hero__sky');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Chrome may prerender this page (the Lab list prerenders a piece you hover): scripts run before anyone sees it.
// Anything that plays once on arrival waits until the page is really shown.
const whenShown = (fn) => (document.prerendering ? document.addEventListener('prerenderingchange', () => fn(), { once: true }) : fn());
const both = (en, zh) => `<span data-l="en" lang="en">${en}</span><span data-l="zh" lang="zh-CN">${zh}</span>`;
const zhNow = () => document.documentElement.dataset.lang === 'zh';

// ---------- Video stills, drawn in vertical lines: thin ones for the ground, thick ones where the subject is ----------
const SHAPES = [
  '<circle cx="45" cy="66" r="17"/><path d="M8 160c2-40 16-60 37-60s35 20 37 60z"/>', // someone talking to the camera
  '<path d="M0 160V118l24-34 16 20 22-40 28 46v50z"/><circle cx="66" cy="40" r="11"/>', // hills and a sun
  '<path d="M16 104h58c0 20-12 32-29 32s-29-12-29-32z"/><path d="M33 94c-7-9 7-15 0-26h5c7 11-6 17 1 26zM49 94c-7-9 7-15 0-26h5c7 11-6 17 1 26z"/>', // a bowl, steaming
  '<path d="M20 60l5-24 14 11h12l14-11 5 24c7 22-5 40-25 40S13 82 20 60zM26 160c0-34 8-50 19-50s19 16 19 50z"/>', // a cat
  '<path d="M6 160V92h18v68zM28 160V58h16v102zM48 160V78h14v82zM66 160V46h18v114z"/>', // a street of towers
];
const video = (i) => `<svg class="ic-vid" viewBox="0 0 90 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="90" height="160" fill="url(#ic-thin)"/><g fill="url(#ic-thick)">${SHAPES[i % SHAPES.length]}</g></svg>`;

if (hero && sky) {
  sky.insertAdjacentHTML('beforeend', `<svg class="ic-defs" width="0" height="0" aria-hidden="true"><defs>
    <pattern id="ic-thin" width="4.5" height="8" patternUnits="userSpaceOnUse"><rect width="0.7" height="8" fill="currentColor"/></pattern>
    <pattern id="ic-thick" width="4.5" height="8" patternUnits="userSpaceOnUse"><rect width="2.9" height="8" fill="currentColor"/></pattern></defs></svg>`);

  // ---------- Background: who is after it ----------
  const WHO = [ // logo [file, height / width], size, section, [name, what it calls it] in both languages,
    // then a few words of the sentence about it, as the text has them (lab/spot.js marks that sentence and its table row)
    [['douyin.svg', 1], 1.15, 'where', 'Douyin', 'Interest card', '抖音', '兴趣卡', 'Douyin puts the card straight into the home feed', '抖音是直接把卡放进首页推荐流'],
    [['bilibili.svg', 0.92], 1.05, 'where', 'Bilibili', 'Toy', 'B 站', 'Toy', 'Bilibili and Xiaohongshu hang them', 'B 站和小红书是把它挂在'],
    [['xiaohongshu.svg', 0.44], 1.3, 'where', 'Xiaohongshu', 'Mini Tool', '小红书', '小工具', 'Bilibili and Xiaohongshu hang them', 'B 站和小红书是把它挂在'],
    [['youtube.svg', 0.71], 1.1, 'where', 'YouTube', 'Playables', 'YouTube', 'Playables'],
    [['meta.svg', 0.67], 1.1, 'where', 'Meta', 'Pocket', 'Meta', 'Pocket'],
    [['kuaishou.svg', 1], 0.95, 'where', 'Kuaishou', 'Yoola', '快手', 'Yoola', 'In November Kuaishou opened', '快手 11 月也给一部分'],
    [['loopit.png', 1], 1.15, 'startups', 'Loopit', '', 'Loopit', '', 'So he wanted a place where people both make and play', '所以他想做一个大家既能做也能玩的地方'],
    [['astrocade.svg', 0.97], 1.05, 'startups', 'Astrocade', '', 'Astrocade', '', 'Astrocade, which Amir and Ali Sadeghian started', '开头说的 Astrocade 是'],
    [['wechat.svg', 0.84], 1.05, 'wechat', 'WeChat', 'Mini tool', '微信', '小工具', 'there is still no feed that shows them to strangers', '还是没有一个推荐流'],
  ];
  const STAYS = WHO.length - 1; // WeChat
  const field = document.createElement('div');
  field.className = 'ic-field';
  field.innerHTML = WHO.map(([[art, ar], k, to, en, en2, zh, zh2, sayEn = '', sayZh = '']) => `<a class="ic-who" data-to="${to}" data-say-en="${sayEn}" data-say-zh="${sayZh}" data-row-en="${en}" data-row-zh="${zh}" style="--art:url(/lab/logos/${art});--k:${k};--ar:${ar}"><i></i><span>${both(`${en}${en2 && ` <em>${en2}</em>`}`, `${zh}${zh2 && ` <em>${zh2}</em>`}`)}</span></a>`).join('');
  hero.append(field);
  const crowd = (() => {
    const els = [...field.children];
    const b = els.map((el, i) => ({ el, i, x: 0, y: 0, vx: 0, vy: 0, hx: 0, hy: 0, w: 0, h: 0, gx: 0, gy: 0, ph: i * 2.4, a: 0 }));
    let state = 'idle', off = true, raf = 0, last = 0, t = 0, placed = false, tryer = -1, tryT = 0, nextTry = 3.5, mid = [0, 0];
    const rnd = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
    const links = () => els.forEach((el, i) => { el.href = `#${zhNow() ? 'zh-' : ''}${WHO[i][2]}`; });
    // Homes: the open ground around the words, the sentence and the phone, as far from each other as it allows
    const place = (blocks, phoneBox, W, H) => {
      links();
      mid = [(phoneBox.left + phoneBox.right) / 2, (phoneBox.top + phoneBox.bottom) / 2];
      const taken = [];
      // (WeChat picks first, well away from the phone)
      [b[STAYS], ...b.slice(0, STAYS)].forEach((o) => {
        const w = (o.w = o.el.offsetWidth), h = (o.h = o.el.offsetHeight);
        let best = null, score = -1;
        for (let n = 0; n < 900; n++) {
          const x = w / 2 + 14 + rnd(n + o.i * 1000 + 1) * (W - w - 28), y = h / 2 + 78 + rnd(n * 1.7 + o.i * 1000 + 7) * (H - h - 130);
          let near = 1e3; // the gap to the closest block
          for (const q of blocks) near = Math.min(near, Math.max(q.left - x - w / 2, x - w / 2 - q.right, q.top - y - h / 2, y - h / 2 - q.bottom));
          if (near < 10) continue;
          let d = Math.min(x - w / 2 + 70, W - x - w / 2 + 70, 50 + near * 2.4, 230);
          if (o.i === STAYS) d = Math.min(d, Math.hypot(x - mid[0], y - mid[1]) * 0.3);
          for (const q of taken) d = Math.min(d, Math.hypot((x - q.x) * 0.9, (y - q.y) * 1.15));
          if (d > score) { score = d; best = { x, y }; }
        }
        // No room left (a narrow window): it waits out of sight behind the phone, and only comes out for the rush
        o.el.classList.toggle('is-in', !best || score < Math.max(w, h) * 0.9);
        const at = best && score >= Math.max(w, h) * 0.9 ? best : { x: mid[0], y: mid[1] };
        if (at === best) taken.push(best);
        o.hx = at.x; o.hy = at.y;
        if (!placed || still) { o.x = o.hx; o.y = o.hy; }
      });
      // Where each one grabs the phone: spread around its edge, in the order they come from
      const movers = b.filter((o) => o.i !== STAYS).sort((p, q) => Math.atan2(p.hy - mid[1], p.hx - mid[0]) - Math.atan2(q.hy - mid[1], q.hx - mid[0]));
      const pw = phoneBox.right - phoneBox.left, ph = phoneBox.bottom - phoneBox.top, round = 2 * (pw + ph);
      movers.forEach((o, n) => {
        let d = ((n + 0.5) / movers.length) * round; // from the top left corner's side, going up the left edge first
        const s0 = o.el.firstElementChild.offsetWidth * 0.3 + 9; // most of the logo shows past the edge of the phone
        let x, y;
        // angles run from the left edge (-180) over the top, right and bottom back to the left
        if (d < ph / 2) { x = phoneBox.left - s0; y = mid[1] - d; }
        else if ((d -= ph / 2) < pw) { x = phoneBox.left + d; y = phoneBox.top - s0; }
        else if ((d -= pw) < ph) { x = phoneBox.right + s0; y = phoneBox.top + d; }
        else if ((d -= ph) < pw) { x = phoneBox.right - d; y = phoneBox.bottom + s0; }
        else { d -= pw; x = phoneBox.left - s0; y = phoneBox.bottom - d; }
        o.gx = Math.max(o.w / 2 - 8, Math.min(W - o.w / 2 + 8, x)); o.gy = y + (o.h - o.el.firstElementChild.offsetHeight) / 2; // by the logo, not its name
      });
      placed = true;
      draw();
    };
    const draw = () => b.forEach((o) => { o.el.style.transform = `translate3d(${(o.x - o.w / 2).toFixed(1)}px, ${(o.y - o.h / 2).toFixed(1)}px, 0) rotate(${o.a.toFixed(2)}deg)`; });
    const frame = (now) => {
      const dt = Math.min(0.034, (now - last) / 1000); last = now; t += dt;
      if (state === 'idle' && t > nextTry) { // one of them makes a move
        tryer = (tryer + 1 + Math.floor(Math.random() * (STAYS - 1))) % STAYS; tryT = t; nextTry = t + 5 + Math.random() * 2.5;
      }
      for (const o of b) {
        const stay = o.i === STAYS;
        let tx = o.hx + Math.sin(t * 0.6 + o.ph) * 7, ty = o.hy + Math.cos(t * 0.5 + o.ph * 1.3) * 8, k = 16, c = 5.5;
        if (!stay && state === 'wait') { tx = o.hx + (o.gx - o.hx) * 0.16 + Math.sin(t * 31 + o.ph) * 0.9; ty = o.hy + (o.gy - o.hy) * 0.16 + Math.cos(t * 27 + o.ph) * 0.9; k = 30; c = 9; }
        if (!stay && state === 'go') { tx = o.gx + Math.sin(t * 23 + o.ph) * 5; ty = o.gy + Math.cos(t * 19 + o.ph) * 5; k = 120 + rnd(o.i + 3) * 90; c = 15; }
        if (state === 'idle' && o.i === tryer && t - tryT < 1.5) { const q = Math.sin(((t - tryT) / 1.5) * Math.PI) * 0.42; tx += (o.gx - o.hx) * q; ty += (o.gy - o.hy) * q; k = 34; c = 8; }
        o.vx += ((tx - o.x) * k - o.vx * c) * dt; o.vy += ((ty - o.y) * k - o.vy * c) * dt;
        o.x += o.vx * dt; o.y += o.vy * dt;
        const lean = Math.max(-16, Math.min(16, o.vx * 0.02));
        o.a += (lean - o.a) * Math.min(1, dt * 10);
      }
      draw();
      raf = off ? 0 : requestAnimationFrame(frame);
    };
    const run = () => { if (!raf && !off && !still && placed) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    return {
      place: (...a) => { place(...a); run(); },
      set: (s) => { state = s === 'wait' || s === 'go' ? s : 'idle'; nextTry = t + 4; field.classList.toggle('is-go', s === 'go'); },
      // A swipe: they are bumped up with the feed
      hop: () => { if (!still) b.forEach((o) => { o.vy -= 130 + rnd(o.i) * 70; }); },
      off: (on) => { off = on; if (on) { cancelAnimationFrame(raf); raf = 0; } else run(); },
    };
  })();

  // ---------- Foreground ----------
  const SAY = [
    ['Make a reaction game. Wait for red, then tap as fast as you can.', '做一个测反应的小游戏。先等着，等它变红马上点。'],
    ['Make a timer you can’t see. I stop it when I think it’s five seconds.', '做一个看不见的秒表。我觉得到五秒了就按停。'],
    ['I type my birthday, it tells me how many days I’ve been alive.', '我输入生日，它告诉我已经活了多少天。'],
  ];
  const stage = document.createElement('div');
  stage.className = 'ic-stage';
  stage.innerHTML = `
    <div class="ic-make">
      <p class="ic-say"><span class="ic-say__t" aria-hidden="true"></span><span class="ic-sr"></span></p>
      <ol class="ic-steps">
        <li><b>${both('Say it in a sentence', '说一句大白话')}</b></li>
        <li><b>${both('The AI builds it', 'AI 做出来')}</b><span>${both('in AI Workshop, or with the CLI', '在 AI 工坊里，或者用 CLI')}</span></li>
        <li><b>${both('Into the feed', '进推荐流')}</b><span>${both('once it passes review, among the videos', '过了审核，和视频排在一起')}</span></li>
      </ol>
    </div>
    <div class="ic-phone" role="group" aria-label="A feed with cards you can play">
      <div class="ic-screen">
        <div class="ic-strip">
          <section class="ic-page ic-page--v">${video(0)}<span class="ic-rail"><i></i><i></i><i></i></span><span class="ic-cap"><i></i><i></i></span></section>
          <section class="ic-page ic-page--c" data-k="red">
            <button type="button" class="ic-play"><span class="ic-chip">${both('Interest card', '兴趣卡')}</span><span class="ic-msg" aria-live="polite"></span></button>
          </section>
          <section class="ic-page ic-page--v">${video(3)}<span class="ic-rail"><i></i><i></i><i></i></span><span class="ic-cap"><i></i><i></i></span></section>
          <section class="ic-page ic-page--c" data-k="five">
            <button type="button" class="ic-play"><span class="ic-chip">${both('Interest card', '兴趣卡')}</span><span class="ic-msg" aria-live="polite"></span></button>
          </section>
          <section class="ic-page ic-page--v">${video(1)}<span class="ic-rail"><i></i><i></i><i></i></span><span class="ic-cap"><i></i><i></i></span></section>
          <section class="ic-page ic-page--c" data-k="days">
            <div class="ic-play is-static"><span class="ic-chip">${both('Interest card', '兴趣卡')}</span><span class="ic-msg">
              <label class="ic-l" for="ic-born">${both('Your birthday', '你的生日')}</label>
              <input type="date" id="ic-born" min="1900-01-01">
              <span class="ic-days" aria-live="polite"></span></span></div>
          </section>
          <section class="ic-page ic-page--v">${video(0)}<span class="ic-rail"><i></i><i></i><i></i></span><span class="ic-cap"><i></i><i></i></span></section>
        </div>
      </div>
      <button type="button" class="ic-next"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10.5v-9M2 5.2 6 1.3l4 3.9"/></svg>${both('Swipe for the next one', '划到下一张')}</button>
    </div>`;
  hero.append(stage);
  const make = stage.querySelector('.ic-make'), phone = stage.querySelector('.ic-phone');
  const screen = stage.querySelector('.ic-screen'), strip = stage.querySelector('.ic-strip');
  const steps = [...stage.querySelectorAll('.ic-steps li')];
  const said = stage.querySelector('.ic-say__t'), saidSr = stage.querySelector('.ic-sr');
  const pages = [...strip.children];
  const cardPages = pages.filter((p) => p.dataset.k);

  // ---------- Card 1: wait for red ----------
  const red = cardPages[0], redBtn = red.querySelector('.ic-play'), redMsg = red.querySelector('.ic-msg');
  let redState = '', timer = 0, shownAt = 0, best = 0;
  const setRed = (s, html) => {
    redState = s; red.dataset.s = s; redMsg.innerHTML = html;
    hero.classList.toggle('is-go', s === 'go');
    crowd.set(s);
  };
  const redIdle = () => { clearTimeout(timer); setRed('idle', `<b class="ic-big">${both('Wait<br>for red', '等它<br>变红')}</b><span class="ic-go">${both('Tap to start', '点一下开始')}</span>`); };
  const redWait = () => {
    clearTimeout(timer);
    setRed('wait', `<b class="ic-big">${both('Not yet', '先别点')}</b>`);
    timer = setTimeout(() => {
      setRed('go', `<b class="ic-big">${both('Tap!', '点！')}</b>`);
      // The clock starts when the red is on screen, not when it was asked for
      requestAnimationFrame(() => { shownAt = performance.now(); });
    }, 1100 + Math.random() * 2200);
  };
  const redTap = (at) => {
    if (redState === 'wait') { clearTimeout(timer); setRed('early', `<b class="ic-big">${both('Too soon', '点早了')}</b><span class="ic-go">${both('Try again', '再来一次')}</span>`); return; }
    if (redState !== 'go') { redWait(); return; }
    const ms = Math.max(1, Math.round(at - shownAt));
    const first = !best;
    best = best ? Math.min(best, ms) : ms;
    const s = (ms / 1000).toFixed(2);
    setRed('done', `<b class="ic-num">${ms}<small>ms</small></b>
      <span class="ic-scale" style="--at:${Math.min(100, ms / 20).toFixed(1)}%"><i></i><em>0</em><em>${both('2 s', '2 秒')}</em></span>
      <span class="ic-note">${both(`Douyin checks if you leave within 2 seconds. You tapped in ${s}.`, `抖音看的是 2 秒内你走没走。你 ${s} 秒就点了。`)}</span>
      <span class="ic-go">${both('Again', '再来一次')}${first ? '' : `<i>${both(`best ${best}`, `最快 ${best}`)}</i>`}</span>`);
  };

  // ---------- Card 2: five seconds ----------
  const five = cardPages[1], fiveBtn = five.querySelector('.ic-play'), fiveMsg = five.querySelector('.ic-msg');
  let fiveAt = 0;
  const fiveIdle = () => { fiveAt = 0; five.dataset.s = 'idle'; fiveMsg.innerHTML = `<b class="ic-big">${both('Stop at<br>5 seconds', '停在<br>5 秒')}</b><span class="ic-go">${both('Tap to start', '点一下开始')}</span>`; };
  const fiveTap = (at) => {
    if (!fiveAt) { fiveAt = at; five.dataset.s = 'run'; fiveMsg.innerHTML = `<b class="ic-big">${both('Counting', '在走了')}</b><span class="ic-go">${both('Tap at 5', '到 5 秒就点')}</span>`; return; }
    const t = (at - fiveAt) / 1000, off = t - 5, d = Math.abs(off).toFixed(2);
    fiveAt = 0; five.dataset.s = 'done';
    fiveMsg.innerHTML = `<b class="ic-num">${t.toFixed(2)}<small>s</small></b>
      <span class="ic-note">${d === '0.00' ? both('Right on five.', '正好五秒。') : off < 0 ? both(`${d} s early.`, `早了 ${d} 秒。`) : both(`${d} s late.`, `晚了 ${d} 秒。`)}</span><span class="ic-go">${both('Again', '再来一次')}</span>`;
  };

  // ---------- Card 3: days alive ----------
  const born = stage.querySelector('#ic-born'), days = stage.querySelector('.ic-days');
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const showDays = () => {
    const [y, m, d] = (born.value || '').split('-').map(Number);
    const now = new Date();
    const num = y >= 1900 ? Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(y, m - 1, d)) / 864e5) : -1;
    days.innerHTML = num < 0
      ? `<span class="ic-note">${both('The real one shows 15.494 million people using it.', '抖音里的原版显示有 1,549.4 万人在用。')}</span>`
      : `<b class="ic-num">${num.toLocaleString('en-US')}</b><span class="ic-note">${both('days, counting from that one', '天，从那天算到今天')}</span>`;
  };
  born.max = iso(new Date());
  born.addEventListener('input', showDays);
  redIdle(); fiveIdle(); showDays();

  // ---------- The sentence, typed; the three steps, one after another ----------
  let typing = 0;
  const type = (k, done) => {
    const id = ++typing;
    const text = [...SAY[k][zhNow() ? 1 : 0]];
    saidSr.textContent = text.join('');
    const step = (i) => steps.forEach((s, j) => { s.classList.toggle('is-on', j <= i); s.classList.toggle('is-now', j === i); });
    if (still) { said.textContent = text.join(''); step(2); done?.(); return; }
    said.textContent = '';
    step(0);
    let i = 0;
    const tick = () => {
      if (id !== typing) return;
      said.textContent = text.slice(0, ++i).join('');
      if (i < text.length) { setTimeout(tick, zhNow() ? 58 : 24); return; }
      setTimeout(() => { if (id === typing) step(1); }, 320);
      setTimeout(() => { if (id === typing) { step(2); done?.(); } }, 1150);
    };
    tick();
  };

  // ---------- The feed: one swipe passes a video and stops on the next card ----------
  let at = 0, cur = 0, moving = false;
  const goPage = (i, quick) => { at = i; strip.classList.toggle('is-quick', !!quick); strip.style.setProperty('--p', i); pages.forEach((p, j) => { p.inert = j !== i; }); };
  const later = (ms) => new Promise((r) => setTimeout(r, still ? 0 : ms));
  const next = async () => {
    if (moving) return;
    moving = true;
    redIdle(); fiveIdle();
    cur = (cur + 1) % cardPages.length;
    goPage(at + 1);
    crowd.hop();
    type(cur, async () => {
      goPage(at + 1 >= pages.length ? 1 : at + 1);
      crowd.hop();
      await later(650);
      moving = false;
    });
    // The last video is the first one again: once it is in place, jump back to it unseen
    if (at === pages.length - 1) { await later(720); goPage(0, true); void strip.offsetHeight; }
  };
  goPage(0, true);

  // ---------- Hands ----------
  // The two timed cards answer on the way down (pointerdown), so the time is the finger's and not the click's.
  // A drag up on the phone is a swipe, unless the card is in the middle of something.
  let y0 = 0, down = false, swiped = false;
  const busy = () => redState === 'wait' || redState === 'go' || !!fiveAt;
  screen.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    down = true; swiped = false; y0 = e.clientY;
    if (at === 1 && (redState === 'wait' || redState === 'go')) { redTap(performance.now()); swiped = true; }
    if (at === 3 && fiveAt) { fiveTap(performance.now()); swiped = true; }
  });
  addEventListener('pointermove', (e) => {
    if (!down || swiped || busy() || moving) return;
    const dy = Math.min(0, e.clientY - y0);
    strip.style.setProperty('--d', `${dy * 0.6}px`);
    if (dy < -46) { swiped = true; down = false; strip.style.setProperty('--d', '0px'); next(); }
  }, { passive: true });
  const up = () => { if (down) { down = false; strip.style.setProperty('--d', '0px'); } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const tap = (fn) => (e) => {
    if (e.detail !== 0 && swiped) return; // the press already did it, or it was a swipe
    if (!moving) fn(performance.now());
  };
  redBtn.addEventListener('click', tap(redTap));
  fiveBtn.addEventListener('click', tap(fiveTap));
  // Keys also count on the way down; the click they would send on release is dropped
  [[redBtn, redTap], [fiveBtn, fiveTap]].forEach(([b, fn]) => {
    b.addEventListener('keydown', (e) => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat && !moving) fn(performance.now()); });
    b.addEventListener('keyup', (e) => { if (e.key === ' ') e.preventDefault(); });
  });
  stage.querySelector('.ic-next').addEventListener('click', next);
  phone.addEventListener('keydown', (e) => {
    const k = arrow(e);
    if (k === 'ArrowUp' || k === 'ArrowDown') { if (e.target === born) return; e.preventDefault(); if (!busy()) next(); }
  });

  // ---------- Layout ----------
  // Wide: the sentence left of the contents and the phone right of them, centred on the first screen, higher than the
  // contents when the title leaves room. Narrower: both between the links and the contents, which move down.
  const layout = () => {
    const vis = (el) => el && el.getBoundingClientRect().width > 0;
    const toc = [...hero.querySelectorAll('.toc')].find(vis), watch = hero.querySelector('.hero__watch');
    if (!toc || !watch) return;
    const box = (el) => { let x = 0, y = 0, e = el; while (e && e !== hero) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { left: x, top: y, right: x + el.offsetWidth, bottom: y + el.offsetHeight }; };
    watch.style.marginBottom = '';
    hero.style.minHeight = '';
    stage.style.removeProperty('--w');
    const W = hero.offsetWidth, H = Math.min(hero.offsetHeight, innerHeight);
    const T = box(toc), Wt = box(watch);
    // How far the words above the contents reach from the middle (their own width, not their block's)
    const reach = Math.max(...[...hero.querySelectorAll('.hero__date, .hero__name, .hero__title, .hero__watch')].map((el) => {
      const r = document.createRange(); r.selectNodeContents(el);
      return Math.max(...[...r.getClientRects()].filter((q) => q.width).map((q) => Math.abs(q.left + q.width / 2 - innerWidth / 2) + q.width / 2), 0);
    }));
    hero.classList.remove('is-side', 'is-top', 'is-one');
    const zone = Math.min(T.left, W - T.right) - 48;
    const side = zone >= 226;
    if (side) {
      hero.classList.add('is-side');
      const mw = Math.min(300, zone - 8);
      make.style.width = `${mw}px`;
      const put = (el, cx) => {
        const w = el.offsetWidth, h = el.offsetHeight, half = Math.abs(cx - W / 2) - w / 2;
        const free = half > reach + 22;
        const lowest = hero.offsetHeight - h - 20;
        const mid = free ? (H - h) / 2 + 34 : Wt.bottom + 22;
        el.style.left = `${Math.round(cx - w / 2)}px`;
        el.style.top = `${Math.round(Math.max(free ? 84 : Wt.bottom + 22, Math.min(mid, lowest)))}px`;
        // Under the title and too tall for the hero: the hero grows, the phone never leaves its side
        return free ? 0 : Wt.bottom + 22 + h + 20;
      };
      // Pulled in a little from the edges, towards the contents
      const gapL = T.left - 40 - mw / 2, gapR = T.right + 40 + phone.offsetWidth / 2;
      const need = Math.max(put(make, Math.min(gapL, T.left * 0.5)), put(phone, Math.max(gapR, W - (W - T.right) * 0.5)));
      if (need > hero.offsetHeight) { hero.style.minHeight = `${need}px`; put(phone, phone.offsetLeft + phone.offsetWidth / 2); }
    }
    if (!side) {
      hero.classList.remove('is-side');
      hero.classList.add('is-top');
      const one = W < 520;
      hero.classList.toggle('is-one', one);
      const gap = one ? 14 : 26, top = Wt.bottom + 24;
      make.style.width = one ? `${Math.min(340, W - 48)}px` : `${Math.min(280, W - 48 - gap - phone.offsetWidth)}px`;
      const mh = make.offsetHeight, ph = phone.offsetHeight, pw = phone.offsetWidth, mw = make.offsetWidth;
      if (one) {
        make.style.left = `${Math.round((W - mw) / 2)}px`; make.style.top = `${top}px`;
        phone.style.left = `${Math.round((W - pw) / 2)}px`; phone.style.top = `${top + mh + gap}px`;
        watch.style.marginBottom = `${mh + gap + ph + 50}px`;
      } else {
        const x = (W - mw - gap - pw) / 2, h = Math.max(mh, ph);
        make.style.left = `${Math.round(x)}px`; make.style.top = `${Math.round(top + (h - mh) / 2)}px`;
        phone.style.left = `${Math.round(x + mw + gap)}px`; phone.style.top = `${Math.round(top + (h - ph) / 2)}px`;
        watch.style.marginBottom = `${h + 50}px`;
      }
    }
    // What the logos keep clear of, then where they go
    const tight = [...hero.querySelectorAll('.hero__date, .hero__name, .hero__title, .hero__watch')].map((el) => {
      const q = document.createRange(); q.selectNodeContents(el);
      const half = Math.max(0, ...[...q.getClientRects()].filter((c) => c.width).map((c) => Math.abs(c.left + c.width / 2 - innerWidth / 2) + c.width / 2)), e = box(el);
      return { left: W / 2 - half, right: W / 2 + half, top: e.top, bottom: e.top + el.offsetHeight };
    });
    const s0 = box(screen);
    crowd.place([...tight, box(toc), box(make), box(phone)], s0, W, hero.offsetHeight);
  };
  let lr = 0;
  const layoutSoon = () => { if (!lr) lr = requestAnimationFrame(() => { lr = 0; layout(); }); };
  layout();
  addEventListener('resize', layoutSoon, { passive: true });
  document.fonts?.ready.then(layoutSoon);
  let langWas = zhNow();
  new MutationObserver(() => {
    layoutSoon();
    // The sentence is typed in one language: switching writes it again, whole
    if (langWas !== zhNow()) { langWas = zhNow(); if (said.textContent) { typing++; said.textContent = saidSr.textContent = SAY[cur][langWas ? 1 : 0]; steps.forEach((s, j) => { s.classList.add('is-on'); s.classList.toggle('is-now', j === 2); }); if (moving || at === 0) { goPage(cur * 2 + 1); moving = false; } } }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang', 'class'] });
  setTimeout(layoutSoon, 2300);

  // ---------- Off screen or in another tab: the logos stop, and a round that was on is called off ----------
  let visible = true;
  const pause = () => {
    const off = !visible || document.hidden;
    crowd.off(off);
    if (off && (redState === 'wait' || redState === 'go')) redIdle();
    if (off && fiveAt) fiveIdle();
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; pause(); }, { threshold: 0.05 }).observe(hero);
  document.addEventListener('visibilitychange', pause);

  // Once the words are in, it shows itself: the sentence, the steps, and the feed stopping on the card
  whenShown(() => setTimeout(() => { moving = true; type(0, () => { goPage(1); crowd.hop(); setTimeout(() => { moving = false; hero.classList.add('is-ready'); }, still ? 0 : 700); }); }, still ? 0 : 1500));
}
