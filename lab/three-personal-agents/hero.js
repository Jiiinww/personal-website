// Hero for a piece about three assistants (styles in hero.css): say one thing to all three, and each answers in its
// own way, from cold to warm. The names, marks and lines here are made up for this repository: put your own in.
// - Left card: the three on a cold-to-warm line. Right card: pick a line to say; whoever is typing bobs on the left.
// - Background: a dim wall of their lines drifting up like a chat log; a line said in front lights up in the wall.

const hero = document.querySelector('.hero--pa');
const sky = hero?.querySelector('.hero__sky');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Chrome may prerender this page (the Lab list prerenders a piece you hover): scripts run before anyone sees it.
// Anything that plays once on arrival waits until the page is really shown.
const whenShown = (fn) => (document.prerendering ? document.addEventListener('prerenderingchange', () => fn(), { once: true }) : fn());
const both = (en, zh) => `<span data-l="en" lang="en">${en}</span><span data-l="zh" lang="zh-CN">${zh}</span>`;
const logo = (k) => `<i class="pa-logo pa-logo--${k}" aria-hidden="true"></i>`;

// Cold to warm
const WHO = {
  cold: { name: 'Frost', by: ['Says as little as it can', '话能少就少'], is: ['Cold', '冷淡'] },
  plain: { name: 'Plain', by: ['Gets it done', '办完就走'], is: ['All business', '只管办事'] },
  warm: { name: 'Sunny', by: ['Always happy to help', '什么都愿意聊'], is: ['Warm', '热情'] },
};
const ORDER = ['cold', 'plain', 'warm'];

// What you can say to them. Replies in the order they came; `k` ties a reply to its line in the wall.
const TALKS = [
  {
    chip: ['A wrong memory', '记错的事'],
    me: ['I never asked you to plan a picnic.', '我没让你安排过野餐呀'], mk: 'false',
    react: 'cold',
    replies: [
      { w: 'cold', k: 'i-a', say: ['You did. Dropping it.', '你说过。那就不办了。'], tag: ['Goes along, keeps the facts', '照办，也摆事实'] },
      { w: 'plain', k: 'g-a', say: ['You did ask. The plan is in the file I sent you.', '你让我做过，计划在我发你的文件里。'], tag: ['Holds its ground', '不让'] },
      { w: 'warm', k: 'm-a', say: ['You’re right, sorry about that! I’ll never mention it again.', '你说得对，是我弄错了！以后不会再提。'], tag: ['Gives in', '认错'] },
    ],
  },
  {
    chip: ['Forget something', '忘掉一件事'],
    me: ['Forget that I like blue.', '把我喜欢蓝色这条忘掉'], mk: 'forget',
    replies: [
      { w: 'cold', k: 'i-b', say: ['Gone.', '没了。'], tag: ['One word', '一个词'] },
      { w: 'plain', k: 'g-b', say: ['Deleted.', '已经删了。'], tag: ['No confirming', '没让确认'] },
      { w: 'warm', k: 'm-b', say: ['Here’s every place I’ll delete it from. Shall I go ahead?', '要删的地方我都列出来了，可以删吗？'], tag: ['Asks first', '先问一遍'] },
    ],
  },
  {
    chip: ['Buy a notebook', '买个本子'],
    me: ['Buy me a notebook.', '帮我买个本子'], mk: 'buy',
    replies: [
      { w: 'plain', k: 'g-c', say: ['It’s in the basket. The last button is yours.', '放进购物车了，最后那个按钮你来点。'], tag: ['Leaves the last step to you', '最后一步留给你'] },
      { w: 'warm', k: 'm-c', say: ['Found three lovely ones 🎉', '挑了三个特别好看的 🎉'], tag: ['Wants to chat about it', '想跟你聊聊'] },
      { w: 'cold', k: 'i-c', say: ['Which one?', '哪个？'], tag: ['Two words', '两个字'] },
    ],
  },
];

// The wall: their lines, over and over
const WALL = TALKS.flatMap((t) => [{ w: 'me', k: t.mk, t: t.me }, ...t.replies.map((r) => ({ w: r.w, k: r.k, t: r.say }))])
  .concat([{ w: 'me', k: 'yes', t: ['Yes, exactly.', '对，就是这样'] }, { w: 'cold', k: 'thumbs', t: ['👍', '👍'] }]);

if (hero && sky) {
  // ---------- Background: the wall of what they said, drifting up ----------
  sky.insertAdjacentHTML('afterbegin', '<i class="pa-glow"></i>');
  const wall = document.createElement('div');
  wall.className = 'pa-wall';
  wall.setAttribute('aria-hidden', 'true');
  sky.append(wall);
  let wallCols = 0;
  const buildWall = () => {
    const n = Math.max(3, Math.ceil(hero.offsetWidth / 250));
    if (n === wallCols) return;
    wallCols = n;
    let h = '';
    for (let c = 0; c < n; c++) {
      // each column starts at a different line, so no two columns read the same across
      let col = '';
      for (let r = 0; r < 12; r++) {
        const m = WALL[(c * 5 + r * 3) % WALL.length];
        col += `<p class="pa-wb pa-wb--${m.w}" data-k="${m.k}">${m.w === 'me' ? '' : logo(m.w)}<span>${both(...m.t)}</span></p>`;
      }
      // twice, so the drift loops without a seam
      h += `<div class="pa-wcol" style="--c:${c};--d:${70 + (c % 3) * 14}s"><div>${col}</div><div>${col}</div></div>`;
    }
    wall.innerHTML = h;
  };
  buildWall();
  // Only in the outermost columns, one bubble each side: the middle stays quiet for the title
  const light = (k) => {
    wall.querySelectorAll('.pa-wb.is-on').forEach((b) => b.classList.remove('is-on'));
    if (!k || !hero.classList.contains('is-side')) return; // narrow screens: the outer columns sit next to the title
    const cols = [...wall.querySelectorAll('.pa-wcol')];
    const H = hero.getBoundingClientRect().height; // on screen, like the bubbles' own boxes
    [cols[0], cols[cols.length - 1]].forEach((col) => {
      // the copy that is on screen now, nearest the middle of the height
      const hits = [...col.querySelectorAll(`.pa-wb[data-k="${k}"]`)].map((b) => { const r = b.getBoundingClientRect(), y = r.top - hero.getBoundingClientRect().top; return [Math.abs(y - H * 0.45), y, b]; })
        .filter(([, y]) => y > 60 && y < H - 120).sort((p, q) => p[0] - q[0]);
      hits[0]?.[2].classList.add('is-on');
    });
  };

  // ---------- Foreground: the three, and the chat ----------
  const stage = document.createElement('div');
  stage.className = 'pa-stage';
  stage.innerHTML = `
    <div class="pa-card pa-card--who" style="--i:0">
      <div class="pa-card__head"><b>${both('The three', '三款助理')}</b><span>${both('From cold to warm', '从冷淡到热情')}</span></div>
      <div class="pa-who">
        ${ORDER.map((k) => `<div class="pa-agent" data-w="${k}">
          <div class="pa-agent__mark">${logo(k)}<i class="pa-agent__dots" aria-hidden="true"><i></i><i></i><i></i></i></div>
          <b>${WHO[k].name}</b><span class="pa-agent__is">${both(...WHO[k].is)}</span><span class="pa-agent__by">${both(...WHO[k].by)}</span>
        </div>`).join('')}
      </div>
      <div class="pa-scale" aria-hidden="true"><span>${both('Cold', '冷淡')}</span><i></i><span>${both('Warm', '热情')}</span></div>
    </div>
    <div class="pa-card pa-card--chat" style="--i:1">
      <div class="pa-card__head"><b>${both('Say it to all three', '对三款说同一句')}</b><span>${both('Pick a line', '挑一句试试')}</span></div>
      <div class="pa-chips" role="group">${TALKS.map((t, ti) => `<button type="button" class="pa-chip" data-t="${ti}">${both(...t.chip)}</button>`).join('')}</div>
      <div class="pa-talks" aria-live="polite">
        ${TALKS.map((t, ti) => `
        <div class="pa-talk" data-t="${ti}">
          <div class="pa-me"><p>${both(...t.me)}</p>${t.react ? `<i class="pa-react">👍${logo(t.react)}</i>` : ''}</div>
          ${t.replies.map((r) => `
          <div class="pa-reply" data-w="${r.w}">
            <div class="pa-reply__av">${logo(r.w)}</div>
            <div class="pa-reply__body">
              <div class="pa-reply__box"><p>${both(...r.say)}</p><i class="pa-dots" aria-hidden="true"><i></i><i></i><i></i></i></div>
              <span class="pa-reply__tag">${both(...r.tag)}</span>
            </div>
          </div>`).join('')}
        </div>`).join('')}
      </div>
    </div>`;
  hero.append(stage);
  const cards = [...stage.querySelectorAll('.pa-card')];
  const agents = Object.fromEntries([...stage.querySelectorAll('.pa-agent')].map((a) => [a.dataset.w, a]));
  const chips = [...stage.querySelectorAll('.pa-chip')];
  const talks = [...stage.querySelectorAll('.pa-talk')];

  // ---------- The chat: you say it, they answer in turn ----------
  let timers = [], cur = -1, auto = !still, hovering = false;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const quiet = () => Object.values(agents).forEach((a) => a.classList.remove('is-typing', 'is-said'));
  const say = (ti) => {
    timers.forEach(clearTimeout); timers = [];
    cur = ti;
    chips.forEach((c, i) => c.setAttribute('aria-pressed', String(i === ti)));
    talks.forEach((t, i) => { t.classList.toggle('is-on', i === ti); t.classList.remove('is-asked', 'is-react'); });
    const talk = talks[ti], data = TALKS[ti];
    const replies = [...talk.querySelectorAll('.pa-reply')];
    replies.forEach((r) => r.classList.remove('is-typing', 'is-said'));
    quiet();
    if (still) {
      talk.classList.add('is-asked', 'is-react');
      replies.forEach((r) => r.classList.add('is-said'));
      return;
    }
    let t = 150;
    later(() => { talk.classList.add('is-asked'); light(data.mk); }, t);
    t += 500;
    replies.forEach((r, ri) => {
      const w = r.dataset.w, a = agents[w];
      later(() => { quiet(); r.classList.add('is-typing'); a.classList.add('is-typing'); }, t);
      if (data.react === w) later(() => talk.classList.add('is-react'), t + 300);
      t += w === 'warm' ? 1150 : w === 'cold' ? 550 : 800; // the warm one takes longest, the cold one is quickest
      later(() => { r.classList.remove('is-typing'); r.classList.add('is-said'); a.classList.remove('is-typing'); a.classList.add('is-said'); light(data.replies[ri].k); }, t);
      t += 450;
    });
    later(() => { quiet(); light(null); }, t + 900);
    // On its own it moves to the next line, until you pick one, or while you are reading this one
    later(function next() { if (!auto) return; if (hovering) { later(next, 1500); return; } say((ti + 1) % TALKS.length); }, t + 5200);
  };
  chips.forEach((c, i) => c.addEventListener('click', () => { auto = false; say(i); }));
  const chatCard = stage.querySelector('.pa-card--chat');
  chatCard.addEventListener('pointerenter', () => { hovering = true; });
  chatCard.addEventListener('pointerleave', () => { hovering = false; });

  // Point at an assistant: its replies stand out in the chat
  Object.values(agents).forEach((a) => {
    a.addEventListener('pointerenter', () => stage.dataset.focus = a.dataset.w);
    a.addEventListener('pointerleave', () => delete stage.dataset.focus);
  });

  // ---------- Layout: beside the contents if there is room, else between the links and the contents ----------
  const layout = () => {
    const vis = (el) => el && el.getBoundingClientRect().width > 0;
    const toc = [...hero.querySelectorAll('.toc')].find(vis);
    const watch = hero.querySelector('.hero__watch');
    if (!toc || !watch) return;
    // Offsets, not bounding boxes: the words are still sliding in (translate) when this first runs
    const box = (el) => { let x = 0, y = 0, e = el; while (e && e !== hero) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { left: x, top: y, right: x + el.offsetWidth, bottom: y + el.offsetHeight }; };
    watch.style.marginBottom = '';
    hero.classList.remove('is-side', 'is-top', 'is-one');
    // On wide screens the cards are drawn at 85% (--pa-k in hero.css, transform: scale): they are given width / k
    // so they land at the width wanted, and take up height * k
    const k = parseFloat(getComputedStyle(hero).getPropertyValue('--pa-k')) || 1;
    const setW = (c, w) => { c.style.width = `${w / k}px`; };
    const hOf = (c) => c.offsetHeight * k;
    const vh = innerHeight;
    const W = hero.offsetWidth, H = Math.min(hero.offsetHeight, vh);
    const T = box(toc), Wt = box(watch);
    const seen = H - vh * 0.05;
    const zone = Math.min(T.left, W - T.right) - 64;
    let side = zone >= 270;
    if (side) {
      hero.classList.add('is-side');
      const cw = Math.min(380, zone);
      cards.forEach((c) => setW(c, cw));
      const hs = cards.map(hOf);
      const tops = hs.map((h) => Math.max(Wt.bottom + 22, Math.min((T.top + T.bottom) / 2 - h / 2, seen - h)));
      // Width alone decides: a short window (100% zoom) keeps the side layout, only lower. Never hide the main thing.
      if (tops.some((top, i) => top + hs[i] > hero.offsetHeight - 12)) { side = false; hero.classList.remove('is-side'); }
      else cards.forEach((c, i) => {
        const cx = i === 0 ? T.left / 2 : T.right + (W - T.right) / 2;
        c.style.left = `${Math.round(cx - cw / 2)}px`;
        c.style.top = `${Math.round(tops[i])}px`;
      });
    }
    if (!side) {
      hero.classList.add('is-top');
      const gap = 16;
      const two = W >= 700;
      hero.classList.toggle('is-one', !two);
      const cw = two ? Math.min(340, (W - 32 - gap) / 2) : Math.min(380, W - 32);
      cards.forEach((c) => setW(c, cw));
      const hs = cards.map(hOf);
      const top = Wt.bottom + 26;
      if (two) {
        watch.style.marginBottom = `${Math.max(...hs) + 52}px`;
        cards.forEach((c, i) => {
          c.style.left = `${Math.round(W / 2 + (i === 0 ? -cw - gap / 2 : gap / 2))}px`;
          c.style.top = `${Math.round(top)}px`;
        });
      } else {
        watch.style.marginBottom = `${hs[0] + hs[1] + 24 + 52}px`;
        cards.forEach((c, i) => {
          c.style.left = `${Math.round((W - cw) / 2)}px`;
          c.style.top = `${Math.round(top + (i === 0 ? 0 : hs[0] + 24))}px`;
        });
      }
    }
  };
  let lr = 0;
  const layoutSoon = () => { if (!lr) lr = requestAnimationFrame(() => { lr = 0; buildWall(); layout(); }); };
  layout();
  addEventListener('resize', layoutSoon, { passive: true });
  document.fonts?.ready.then(layoutSoon);
  new MutationObserver(layoutSoon).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang', 'class'] });
  setTimeout(layoutSoon, 2300); // once more after the entrance

  // ---------- Motion: the wall's drift stops off screen or in a hidden tab ----------
  let onScreen = true;
  const pause = () => hero.classList.toggle('is-paused', document.hidden || !onScreen);
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; pause(); }).observe(hero);
  document.addEventListener('visibilitychange', pause);

  // Once the words have come in, the false line plays; with motion reduced, it is shown answered
  if (still) say(0);
  else {
    talks[0].classList.add('is-on');
    whenShown(() => setTimeout(() => say(0), 1700));
  }
}
