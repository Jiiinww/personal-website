// The foot of the interest-cards piece: the last step of a card's way, done by hand. The article says who gets
// seen is decided by the feed, so the red card waits outside it: drag it up into the gap between the two videos.
// The feed closes round it and swipes, and the page goes back to its beginning.
// Let go half way and the card drops back. A tap only makes it jump, to show which way it wants to go.
// Keys: Up (or W) lifts it a step at a time, Enter or Space sends it all the way.
import { mountEnd, goTop, onSeen, both, still } from '../end.js';
import { arrow } from '../../shared/keys.js';

const { toy } = mountEnd('ic', ['Drag the red card into the feed', '把红卡拖进推荐流']);
const tile = (shape) => `<i class="ic-end__v"><svg viewBox="0 0 160 70" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="160" height="70" fill="url(#ic-e-thin)"/><g fill="url(#ic-e-thick)">${shape}</g></svg></i>`;
toy.innerHTML = `
  <div class="ic-end">
    <svg width="0" height="0" class="ic-end__defs" aria-hidden="true"><defs>
      <pattern id="ic-e-thin" width="5" height="8" patternUnits="userSpaceOnUse"><rect width="0.8" height="8" fill="currentColor"/></pattern>
      <pattern id="ic-e-thick" width="5" height="8" patternUnits="userSpaceOnUse"><rect width="3" height="8" fill="currentColor"/></pattern></defs></svg>
    <div class="ic-end__feed">
      <div class="ic-end__strip">
        ${tile('<path d="M0 70V50l34-26 22 16 30-32 40 36 34-14v40z"/>')}
        <i class="ic-end__gap"></i>
        ${tile('<circle cx="80" cy="26" r="15"/><path d="M44 70c2-20 16-28 36-28s34 8 36 28z"/>')}
      </div>
    </div>
    <svg class="ic-end__way" viewBox="0 0 12 40" aria-hidden="true"><path d="M6 39V2M1.5 7 6 2l4.5 5"/></svg>
    <button type="button" class="ic-end__card"><span>${both('Interest card', '兴趣卡')}</span><b>${both('From the top', '从头再看')}</b></button>
  </div>`;

const box = toy.querySelector('.ic-end'), card = toy.querySelector('.ic-end__card'), gap = toy.querySelector('.ic-end__gap');
let x = 0, y = 0, held = false, gone = false, sx = 0, sy = 0, far = 0;

// From where the card waits to the middle of the gap
const way = () => {
  const c = card.getBoundingClientRect(), g = gap.getBoundingClientRect();
  return { x: g.left + g.width / 2 - (c.left + c.width / 2 - x), y: g.top + g.height / 2 - (c.top + c.height / 2 - y) };
};
const put = (nx, ny) => {
  x = nx; y = ny;
  card.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(x * 0.03).toFixed(2)}deg)`;
  const w = way();
  box.classList.toggle('is-near', Math.hypot(w.x - x, w.y - y) < 64);
};
const home = () => { card.classList.add('is-back'); put(0, 0); };
const send = () => {
  if (gone) return;
  gone = true;
  card.classList.add('is-back');
  const w = way();
  put(w.x, w.y);
  box.classList.add('is-in');
  setTimeout(() => box.classList.add('is-swipe'), still ? 0 : 420);
  setTimeout(() => goTop().then(() => {
    // Out of sight by now: everything back where it was
    box.classList.remove('is-in', 'is-swipe', 'is-near');
    card.classList.remove('is-back');
    put(0, 0);
    gone = false;
  }), still ? 0 : 620);
};

card.addEventListener('pointerdown', (e) => {
  if (e.button || gone) return;
  card.setPointerCapture(e.pointerId);
  held = true; far = 0; sx = e.clientX - x; sy = e.clientY - y;
  card.classList.remove('is-back', 'is-hop');
  box.classList.add('is-held');
});
card.addEventListener('pointermove', (e) => {
  if (!held) return;
  far = Math.max(far, Math.hypot(e.clientX - sx, e.clientY - sy));
  put(e.clientX - sx, e.clientY - sy);
});
const drop = () => {
  if (!held) return;
  held = false;
  box.classList.remove('is-held');
  if (box.classList.contains('is-near')) { send(); return; }
  home();
  if (far < 6) hop();
};
card.addEventListener('pointerup', drop);
card.addEventListener('pointercancel', drop);
card.addEventListener('lostpointercapture', drop);

const hop = () => { if (still || gone || held) return; card.classList.remove('is-hop'); void card.offsetWidth; card.classList.add('is-hop'); };
card.addEventListener('animationend', () => card.classList.remove('is-hop'));
card.addEventListener('keydown', (e) => {
  const k = arrow(e);
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) send(); return; }
  if (k !== 'ArrowUp' && k !== 'ArrowDown') return;
  e.preventDefault();
  const w = way(), up = Math.min(1, Math.max(0, y / w.y + (k === 'ArrowUp' ? 0.25 : -0.25)));
  card.classList.add('is-back');
  put(w.x * up, w.y * up);
  if (up >= 1) send();
});
onSeen(box, () => setTimeout(hop, 500));
