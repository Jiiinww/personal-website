// Hero for the harness-evals piece (styles in hero.css): the loop the piece is about, drawn round the title.
// Six parts (criteria, tasks, environment, runs, scoring, report), each with the question it answers, and the
// way back: fail, find out why; pass, ship it, and real conversations become new tasks. A red pulse goes round,
// stopping at each part, which lights and says what it is there for. Click a part to go to its section.
// The parts and their questions follow figure 1 of the piece (section "Six parts, one loop").

const hero = document.querySelector('.hero--hx');
const sky = hero?.querySelector('.hero__sky');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Chrome may prerender this page (the Lab list prerenders a piece you hover): scripts run before anyone sees it.
// Anything that plays once on arrival waits until the page is really shown.
const whenShown = (fn) => (document.prerendering ? document.addEventListener('prerenderingchange', () => fn(), { once: true }) : fn());
const both = (en, zh) => `<span data-l="en" lang="en">${en}</span><span data-l="zh" lang="zh-CN">${zh}</span>`;

// a: where the part sits on the ring, degrees (0 = right, 90 = down; clockwise)
// say: a few words of the sentence a click leads to, as the text has them (lab/spot.js marks that sentence)
const PARTS = [
  { a: 160, id: 'tasks', n: ['Criteria', '标准'], q: ['What counts as doing well?', '什么算做得好？'], d: ['so it tests the right thing', '题要测对东西'], say: ['Criteria come from real traces', '标准从真实的 trace 里来'] },
  { a: 200, id: 'tasks', n: ['Tasks', '题库'], q: ['What do we test it with?', '拿什么题去测？'], d: ['so it tests the right thing', '题要测对东西'], say: ['Tasks follow from the criteria', '有了标准再出题'] },
  { a: 245, id: 'runs', n: ['Environment', '环境'], q: ['Where does it do the work?', '让它在什么地方做？'], d: ['steady scores, variables held', '分数稳 · 变量控得住'], say: ['Start every run from the same clean state', '每跑一遍都从同一个干净的状态开始'] },
  { a: 295, id: 'runs', n: ['Runs', '运行'], q: ['How many runs, what gets logged?', '做几遍，过程怎么记？'], d: ['steady scores, variables held', '分数稳 · 变量控得住'], say: ['Runs need three things', '运行要管好三件事'] },
  { a: 340, id: 'scoring', n: ['Scoring', '打分'], q: ['Who judges, and how?', '做完以后谁来判、怎么判？'], d: ['so the scores are judged right', '分要判得准'], say: ['To get scores right, use code wherever', '打分的顺序是能用代码判的先用代码判'] },
  { a: 380, id: 'report', n: ['Report', '报告'], q: ['Can this version ship?', '这一版能不能上线？'], d: ['steady scores, variables held', '分数稳 · 变量控得住'], say: ['whether you can believe the rise', '先看这个涨幅能不能信'] },
];
const SPEED = 46; // degrees a second
const DWELL = 1.1; // seconds at each part
const NS = 'http://www.w3.org/2000/svg';

if (hero && sky) {
  const stage = document.createElement('div');
  stage.className = 'hx-stage';
  stage.innerHTML = `<div class="hx-loop is-off">
    <svg class="hx-loop__svg" aria-hidden="true"><path class="hx-loop__ring"/><path class="hx-loop__back"/><g class="hx-loop__arrows"></g><path class="hx-loop__tail"/><circle class="hx-loop__dot" r="4"/></svg>
    <span class="hx-loop__title">${both('An eval is a loop: six parts', '一套测评，六个组件，连成一圈')}</span>
    <span class="hx-loop__q" aria-hidden="true"></span>
    ${PARTS.map((p, i) => `<a class="hx-node" data-i="${i}" data-to="${p.id}" data-say-en="${p.say[0]}" data-say-zh="${p.say[1]}" href="#${p.id}"><i class="hx-node__dot">${i + 1}</i><span class="hx-node__txt"><b>${both(p.n[0], p.n[1])}</b><span>${both(p.q[0], p.q[1])}</span><small>${both(p.d[0], p.d[1])}</small></span></a>`).join('')}
    <span class="hx-loop__ret">↺ ${both('Fail: find out why · Pass: ship, and real chats become new tasks', '没过：查原因 · 过了：上线，线上对话变成新题')}</span>
  </div>`;
  hero.append(stage);

  const loop = stage.querySelector('.hx-loop');
  const svg = loop.querySelector('svg');
  const ring = svg.querySelector('.hx-loop__ring'), back = svg.querySelector('.hx-loop__back');
  const arrows = svg.querySelector('.hx-loop__arrows'), tail = svg.querySelector('.hx-loop__tail'), dot = svg.querySelector('.hx-loop__dot');
  const nodes = [...loop.querySelectorAll('.hx-node')];
  const ret = loop.querySelector('.hx-loop__ret');
  const title = loop.querySelector('.hx-loop__title');
  const qEl = loop.querySelector('.hx-loop__q');

  // ---------- Geometry: an ellipse round the date, title and links ----------
  let G = null;
  const pt = (deg) => { const r = (deg * Math.PI) / 180; return [G.cx + G.rx * Math.cos(r), G.cy + G.ry * Math.sin(r)]; };
  const arcPath = (a0, a1, n = 48) => Array.from({ length: n + 1 }, (_, i) => pt(a0 + ((a1 - a0) * i) / n)).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

  let theta = 160, stop = 0, at = -1, lastT = 0, raf = 0;
  const draw = () => {
    if (!G) return;
    const [x, y] = pt(theta);
    dot.setAttribute('cx', x.toFixed(1)); dot.setAttribute('cy', y.toFixed(1));
    tail.setAttribute('d', arcPath(theta - 26, theta, 16));
  };

  const layout = () => {
    // Offsets, not bounding boxes: the words are still sliding in (translate) when this first runs
    const box = (el) => { let x = 0, y = 0, e = el; while (e && e !== hero) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { left: x, top: y, right: x + el.offsetWidth, bottom: y + el.offsetHeight }; };
    const W = hero.offsetWidth;
    const watchEl = hero.querySelector('.hero__watch');
    watchEl.style.marginBottom = '';
    const toc = [...hero.querySelectorAll('.toc')].find((t) => t.offsetParent);
    const date = box(hero.querySelector('.hero__date')), watch = box(watchEl);
    const top = Math.max(96, date.top - 96);
    const bottom = Math.min(watch.bottom + 22, toc ? box(toc).top - 10 : Infinity);
    const ry = (bottom - top) / 2;
    // Round the title where there is room; otherwise a smaller ring of its own between the video links and the
    // contents, which move down to make room. Never left out.
    const round = W >= 900 && ry >= 90;
    loop.classList.remove('is-off');
    loop.classList.toggle('is-stack', !round);
    loop.classList.toggle('is-compact', !round || W < 1100);
    if (round) G = { cx: W / 2, cy: top + ry, rx: Math.min(W / 2 - 74, 700), ry };
    else {
      const sry = W < 600 ? 74 : 86;
      G = { cx: W / 2, cy: watch.bottom + 40 + sry, rx: Math.min(W / 2 - 22, 330), ry: sry };
    }
    svg.setAttribute('width', W); svg.setAttribute('height', hero.offsetHeight);
    ring.setAttribute('d', arcPath(160, 380, 90));
    back.setAttribute('d', arcPath(20, 160, 60));
    // a small chevron between parts, pointing the way round
    arrows.innerHTML = '';
    [180, 222, 270, 318, 360, 90].forEach((a) => {
      const [x, y] = pt(a), [x2, y2] = pt(a + 1);
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', 'M-4 -4 L1 0 L-4 4');
      p.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((Math.atan2(y2 - y, x2 - x) * 180) / Math.PI).toFixed(1)})`);
      arrows.append(p);
    });
    nodes.forEach((n, i) => {
      const [x, y] = pt(PARTS[i].a);
      n.style.left = `${x}px`; n.style.top = `${y}px`;
      n.dataset.side = PARTS[i].a < 230 ? 'l' : PARTS[i].a > 320 ? 'r' : 't';
    });
    title.hidden = false;
    ret.hidden = false;
    if (round) {
      // The loop's name just inside the top of the ring, unless it would touch the date line
      ret.style.maxWidth = '';
      title.style.top = `${G.cy - G.ry + 22}px`;
      title.hidden = G.cy - G.ry + 22 + 16 > date.top - 6;
      // The way back: on the lower arc, its right end just short of the video links
      const wl = Math.min(...[...watchEl.children].map((c) => box(c).left));
      const edge = Math.min(W / 2 - 40, wl - 18);
      const c = Math.max(-1, Math.min(1, (edge - G.cx) / G.rx));
      ret.style.left = `${edge}px`;
      ret.style.top = `${G.cy + G.ry * Math.sqrt(1 - c * c)}px`;
      ret.hidden = ret.offsetWidth > edge - 60;
    } else {
      // The loop's name in the middle, the question of the part the pulse is at under it; the way back on the
      // bottom of the ring, wrapping if it must
      title.style.top = `${G.cy - 12}px`;
      qEl.style.top = `${G.cy + 10}px`;
      ret.style.left = `${G.cx}px`;
      ret.style.top = `${G.cy + G.ry}px`;
      ret.style.maxWidth = `${W - 32}px`;
      const end = G.cy + G.ry + ret.offsetHeight / 2;
      watchEl.style.marginBottom = `${Math.ceil(end - watch.bottom + 26)}px`;
    }
    draw();
    start();
  };

  // ---------- The pulse: forward through the six parts, a stop at each, then back round to the first ----------
  const arrive = (i) => {
    at = i;
    nodes.forEach((n, j) => n.classList.toggle('is-on', j === i));
    qEl.innerHTML = both(PARTS[i].q[0], PARTS[i].q[1]);
    ret.classList.remove('is-on');
    stop = DWELL;
  };
  const step = (now) => {
    raf = 0;
    if (!G || !visible || document.hidden) { lastT = 0; return; }
    const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0;
    lastT = now;
    if (stop > 0) stop -= dt;
    else {
      const next = theta + SPEED * dt;
      const i = PARTS.findIndex((p, j) => j > at && theta < p.a && next >= p.a);
      if (i >= 0) { theta = PARTS[i].a; arrive(i); }
      else {
        theta = next;
        if (at === 5 && theta > 384) { nodes.forEach((n) => n.classList.remove('is-on')); ret.classList.add('is-on'); }
        if (theta >= 520) { theta = 160; at = -1; arrive(0); }
      }
    }
    draw();
    raf = requestAnimationFrame(step);
  };
  let visible = true, begun = false;
  const start = () => { if (begun && !raf && G && !still && visible && !document.hidden) raf = requestAnimationFrame(step); };

  let lr = 0;
  const layoutSoon = () => { if (!lr) lr = requestAnimationFrame(() => { lr = 0; layout(); }); };
  layout();
  addEventListener('resize', layoutSoon, { passive: true });
  document.fonts?.ready.then(layoutSoon);
  new MutationObserver(layoutSoon).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang', 'class'] });
  setTimeout(layoutSoon, 2300); // once more after the entrance, in case anything moved while it ran
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });

  // Once the words have come in, the pulse sets off from the first part (with motion reduced it stays there)
  whenShown(() => setTimeout(() => { begun = true; theta = 160; at = -1; arrive(0); draw(); start(); }, still ? 0 : 1300));
}
