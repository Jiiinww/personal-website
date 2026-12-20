// The foot of the Xiaowei piece (styles in end.css): Xiaowei's two green eyes over a small chat.
// Ask it to take you back to the top and it does what it does with a message: works on it for a moment,
// then puts up a confirm card and waits for your tap ("Messages, Moments posts and video calls get a
// confirm card", section "Money it leaves to you"). Confirm and the page goes up. Cancel and it leaves things as they are.
// The eyes follow the pointer and blink now and then, as in the hero.
import { mountEnd, goTop, both, still, watchSeen } from '../end.js';

const { end, toy } = mountEnd('xw', [
  'Messages, Moments posts and video calls all get a confirm card first. The last tap is yours.',
  '发消息，发朋友圈，打视频，它都先出一张确认卡，最后一下留给你点。',
]);
toy.classList.add('xw-end');
toy.innerHTML = `
  <div class="xw-end__face" aria-hidden="true"><i class="xw-end__eye"><b></b></i><i class="xw-end__eye"><b></b></i></div>
  <div class="xw-end__chat" aria-live="polite">
    <p class="xw-end__msg is-it xw-end__hi">${both('That’s the end. Want to go back to the top? Just ask.', '到底了。想回开头的话，跟我说一声。')}</p>
    <p class="xw-end__msg is-me">${both('Xiaowei, take me back to the top', '小微，带我回到文章开头')}</p>
    <p class="xw-end__typing" aria-hidden="true"><i></i><i></i><i></i></p>
    <div class="xw-end__card">
      <p class="xw-end__card-head"><i></i>${both('Xiaowei', '小微')}<span class="xw-end__card-state">${both('Waiting for you', '等你确认')}</span></p>
      <p class="xw-end__card-title">${both('Back to the top of the piece', '回到文章开头')}</p>
      <p class="xw-end__card-body">${both('From here back to the first screen', '从这里回到这篇的第一屏')}</p>
      <p class="xw-end__card-btns"><button type="button" class="xw-end__no">${both('Cancel', '取消')}</button><button type="button" class="xw-end__ok">${both('Confirm', '确认')}</button></p>
    </div>
    <p class="xw-end__msg is-it xw-end__said-no">${both('OK. Leaving it as it is.', '好，那就先不动。')}</p>
  </div>
  <button type="button" class="xw-end__send"><span class="xw-end__input">${both('Xiaowei, take me back to the top', '小微，带我回到文章开头')}</span><span class="xw-end__go">${both('Send', '发送')}</span></button>`;

const $ = (s) => toy.querySelector(s);
const face = $('.xw-end__face');
const eyeEls = [...toy.querySelectorAll('.xw-end__eye')];
const send = $('.xw-end__send'), ok = $('.xw-end__ok'), no = $('.xw-end__no');
let state = 'idle', timer = 0;
const setState = (s) => { state = s; toy.dataset.s = s; };
const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, still ? 0 : ms); };

// ---------- The eyes ----------
const blink = () => { face.classList.add('is-blink'); setTimeout(() => face.classList.remove('is-blink'), 140); };
let px = 0, py = 0, fixed = null, raf = 0, onScreen = false;
const look = () => {
  raf = 0;
  const r = face.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, w = eyeEls[0].offsetWidth;
  const [x, y] = fixed ? [cx + fixed[0] * 400, cy + fixed[1] * 400] : [px, py];
  const a = Math.atan2(y - cy, x - cx), d = Math.min(1, Math.hypot(x - cx, y - cy) / 320);
  const tx = Math.cos(a) * w * 0.34 * d, ty = Math.sin(a) * w * 0.3 * d, turn = Math.cos(a) * d;
  eyeEls[0].style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scaleX(${(1 - Math.max(0, turn) * 0.1).toFixed(3)})`;
  eyeEls[1].style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scaleX(${(1 - Math.max(0, -turn) * 0.1).toFixed(3)})`;
};
const lookSoon = () => { if (!raf && onScreen) raf = requestAnimationFrame(look); };
// `dir`: [x, y] to look that way regardless of the pointer (down at the card, up where the page is going); null to follow it again
const gaze = (dir) => { fixed = dir; lookSoon(); };
addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; lookSoon(); }, { passive: true });
watchSeen(end, (on) => { onScreen = on; if (on) lookSoon(); });
if (!still) {
  (function idle() {
    setTimeout(() => { if (onScreen) { blink(); if (Math.random() < 0.3) setTimeout(blink, 280); } idle(); }, 2600 + Math.random() * 3200);
  })();
}
face.addEventListener('pointerenter', () => { blink(); setTimeout(blink, 260); });

// ---------- The chat ----------
send.addEventListener('click', () => {
  if (state !== 'idle' && state !== 'no') return;
  setState('asked');
  face.classList.add('is-busy');
  gaze([0.3, 0.6]);
  later(() => {
    face.classList.remove('is-busy');
    setState('card');
    gaze([0, 1]);
    blink();
    ok.focus({ preventScroll: true });
  }, 1300);
});
ok.addEventListener('click', () => {
  if (state !== 'card') return;
  setState('ok');
  gaze([0, -1]); // looks up, where you are going
  later(() => goTop().then(() => {
    setState('idle');
    gaze(null);
  }), 650);
});
no.addEventListener('click', () => {
  if (state !== 'card') return;
  setState('no');
  gaze(null);
  blink();
  send.focus({ preventScroll: true });
});

setState('idle');
