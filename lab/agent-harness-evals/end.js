// The foot of the harness piece (styles in end.css): the loop from the top of the page, small.
// The red dot has stopped at Report, where the piece ends. Drag it on along the dashed way back; when it
// reaches Criteria, step 1, the page goes back to the top and the loop starts over. Let go early and it
// springs back to Report: "Fail: find out why". Click (or Enter) and it goes round by itself.
// The parts and their questions are the hero's, from figure 1 of the piece ("Six parts, one loop").
import { mountEnd, goTop, both, still, onSeen } from '../end.js';
import { arrow } from '../../shared/keys.js';

// a: where the part sits on the ring, degrees (0 = right, 90 = down; clockwise), as in hero.js
const PARTS = [
  { a: 160, n: ['Criteria', '标准'], q: ['What counts as doing well?', '什么算做得好？'] },
  { a: 200, n: ['Tasks', '题库'], q: ['What do we test it with?', '拿什么题去测？'] },
  { a: 245, n: ['Environment', '环境'], q: ['Where does it do the work?', '让它在什么地方做？'] },
  { a: 295, n: ['Runs', '运行'], q: ['How many runs, what gets logged?', '做几遍，过程怎么记？'] },
  { a: 340, n: ['Scoring', '打分'], q: ['Who judges, and how?', '做完以后谁来判，怎么判？'] },
  { a: 380, n: ['Report', '报告'], q: ['Can this version ship?', '这一版能不能上线？'] },
];
const W = 360, H = 230, CX = 180, CY = 112, RX = 132, RY = 76;
const A0 = 20, A1 = 160; // the way back: from Report (20° = 380°) round the bottom to Criteria
const NS = 'http://www.w3.org/2000/svg';

const pt = (deg) => { const r = (deg * Math.PI) / 180; return [CX + RX * Math.cos(r), CY + RY * Math.sin(r)]; };
const arc = (a0, a1) => {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 2));
  let d = '';
  for (let i = 0; i <= n; i++) { const [x, y] = pt(a0 + ((a1 - a0) * i) / n); d += `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; }
  return d;
};
// A small chevron on the ring at `deg`, pointing the way the loop runs
const chevron = (deg) => {
  const r = (deg * Math.PI) / 180, [x, y] = pt(deg);
  const t = Math.atan2(RY * Math.cos(r), -RX * Math.sin(r)) * (180 / Math.PI);
  return `<path class="hx-end__arrow" d="M-3.5,-3.5L0,0L-3.5,3.5" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${t.toFixed(1)})"/>`;
};

const { end, toy } = mountEnd('hx', [
  'Drag the red dot along the dashed way back to step 1, and the page starts over from the top.',
  '把红点沿虚线拖回第 1 步，页面就从头开始。',
]);
toy.classList.add('hx-end');
toy.innerHTML = `
  <svg class="hx-end__svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <path class="hx-end__ring" d="${arc(A1, A0 + 360)}"/>
    <path class="hx-end__back" d="${arc(A0, A1)}"/>
    ${[180, 222, 270, 318, 360, 90].map(chevron).join('')}
    <path class="hx-end__tail"/>
    ${PARTS.map((p, i) => { const [x, y] = pt(p.a); return `<g class="hx-end__node" data-i="${i}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9"/><text x="${x.toFixed(1)}" y="${(y + 3.6).toFixed(1)}">${i + 1}</text></g>`; }).join('')}
  </svg>
  ${PARTS.map((p, i) => {
    const [x, y] = pt(p.a), c = Math.cos((p.a * Math.PI) / 180), s = Math.sin((p.a * Math.PI) / 180);
    const side = c > 0.3 ? 'r' : c < -0.3 ? 'l' : 'm';
    const dx = side === 'r' ? 15 : side === 'l' ? -15 : 0, dy = side === 'm' ? -20 : s < 0 ? -9 : 9;
    return `<span class="hx-end__lbl is-${side}" data-i="${i}" style="left:${(((x + dx) / W) * 100).toFixed(2)}%;top:${(((y + dy) / H) * 100).toFixed(2)}%">${both(p.n[0], p.n[1])}</span>`;
  }).join('')}
  <div class="hx-end__mid" aria-live="polite"><b></b><span></span></div>
  <span class="hx-end__ret">${both('the way back', '回去的路')}</span>
  <button type="button" class="hx-end__dot" aria-label="Back to the top"><i></i></button>`;

const svg = toy.querySelector('svg');
const tail = svg.querySelector('.hx-end__tail');
const nodes = [...svg.querySelectorAll('.hx-end__node')];
const lbls = [...toy.querySelectorAll('.hx-end__lbl')];
const dot = toy.querySelector('.hx-end__dot');
const midB = toy.querySelector('.hx-end__mid b'), midS = toy.querySelector('.hx-end__mid span');

let theta = A0, raf = 0, busy = false;
let mode = 'idle'; // idle, move (dragged or running), fail (springing back), done
let said = '';
const say = (k, n, q) => {
  if (said === k) return;
  said = k;
  midB.innerHTML = both(n[0], n[1]);
  midS.innerHTML = both(q[0], q[1]);
};
const light = (i) => {
  nodes.forEach((n, j) => n.classList.toggle('is-on', j === i));
  lbls.forEach((l, j) => l.classList.toggle('is-on', j === i));
};
const set = (a) => {
  theta = Math.max(A0, Math.min(A1, a));
  const [x, y] = pt(theta);
  dot.style.left = `${((x / W) * 100).toFixed(3)}%`;
  dot.style.top = `${((y / H) * 100).toFixed(3)}%`;
  tail.setAttribute('d', theta > A0 + 0.3 ? arc(A0, theta) : '');
  if (mode === 'fail' || mode === 'done') return;
  if ((theta - A0) / (A1 - A0) > 0.08) { light(-1); say('back', ['Pass: ship it', '过了：上线'], ['and real chats become new tasks', '线上对话变成新题']); }
  else { light(5); say('report', PARTS[5].n, PARTS[5].q); }
};

// A tween of the dot along the way back
const easeIO = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const easeBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; // a little past, then settles: the spring
const anim = (to, ms, ease, done) => {
  cancelAnimationFrame(raf);
  if (still) { set(to); done?.(); return; }
  const from = theta, t0 = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - t0) / ms);
    set(from + (to - from) * ease(t));
    if (t < 1) raf = requestAnimationFrame(step);
    else { raf = 0; done?.(); }
  };
  raf = requestAnimationFrame(step);
};

const finish = () => {
  if (busy) return;
  busy = true;
  cancelAnimationFrame(raf);
  set(A1);
  mode = 'done';
  light(0);
  say('criteria', PARTS[0].n, PARTS[0].q);
  toy.classList.add('is-done');
  setTimeout(() => goTop().then(() => {
    // Ready for the next lap
    busy = false;
    mode = 'idle';
    toy.classList.remove('is-done');
    set(A0);
  }), still ? 0 : 520);
};
const run = () => { if (!busy) { mode = 'move'; anim(A1, 300 + 700 * ((A1 - theta) / (A1 - A0)), easeIO, finish); } };
const springBack = () => {
  mode = 'fail';
  light(-1);
  say('fail', ['Fail', '没过'], ['find out why', '查原因']);
  anim(A0, 650, easeBack, () => { clearTimeout(springBack.t); springBack.t = setTimeout(() => { if (mode === 'fail') { mode = 'idle'; set(theta); } }, 1400); });
};

// ---------- Drag along the ring ----------
const angleAt = (e) => {
  const b = svg.getBoundingClientRect();
  const x = ((e.clientX - b.left) / b.width) * W, y = ((e.clientY - b.top) / b.height) * H;
  return (Math.atan2((y - CY) / RY, (x - CX) / RX) * 180) / Math.PI;
};
let dragging = false, last = 0, moved = 0;
dot.addEventListener('pointerdown', (e) => {
  if (busy) return;
  e.preventDefault();
  cancelAnimationFrame(raf);
  dragging = true; moved = 0; last = angleAt(e);
  mode = 'move';
  dot.setPointerCapture(e.pointerId);
  toy.classList.add('is-drag');
});
dot.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const a = angleAt(e);
  const d = ((a - last + 540) % 360) - 180; // the shortest way round, so the dot never jumps across the ring
  last = a;
  moved += Math.abs(d);
  set(theta + d);
  if (theta >= A1 - 0.5) { dragging = false; toy.classList.remove('is-drag'); finish(); }
});
const release = () => {
  if (!dragging) return;
  dragging = false;
  toy.classList.remove('is-drag');
  if (moved < 3) run();
  else if (theta >= A1 - 14) anim(A1, 160, easeIO, finish);
  else if (theta > A0 + 0.5) springBack();
};
dot.addEventListener('pointerup', release);
dot.addEventListener('pointercancel', release);
// Enter / Space (a click with no pointer behind it) runs the lap; arrows (or W A S D) step along it
dot.addEventListener('click', (e) => { if (e.detail === 0) run(); });
dot.addEventListener('keydown', (e) => {
  const step = { ArrowRight: 14, ArrowDown: 14, ArrowLeft: -14, ArrowUp: -14 }[arrow(e)];
  if (!step || busy) return;
  e.preventDefault();
  set(theta + step);
  if (theta >= A1) finish();
});

set(A0);
// The first time it comes into view, the dot leans a little way along the track and springs back: it moves
onSeen(end, () => { if (!still && !busy && theta === A0) anim(A0 + 26, 520, easeIO, () => anim(A0, 700, easeBack)); });
