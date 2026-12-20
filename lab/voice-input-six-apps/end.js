// The foot of the voice-input piece (styles in end.css): a hold-to-talk button and an input box.
// Hold it, let go: the box takes down "back to the top" and the page goes there.
// Each try is taken down by the next of the six apps, in the ranking order. WeType and Doubao write while
// you hold; the other four show only a level bar and paste the line after you let go. Each one's delay
// from letting go to the last word is its measured median (Table 2, "stop to last word", as in hero.js).
// Nothing is recorded: the microphone is never asked for.
import { mountEnd, goTop, both, still, lang } from '../end.js';

const APPS = [
  { logo: 'wetype.png', name: ['WeType', '微信输入法'], live: true, lag: 0.35 },
  { logo: 'doubao.png', name: ['Doubao Input', '豆包输入法'], live: true, lag: 0.65 },
  { logo: 'wispr.png', name: ['Wispr Flow', 'Wispr Flow'], live: false, lag: 0.48 },
  { logo: 'chatgpt.png', name: ['ChatGPT', 'ChatGPT'], live: false, lag: 1.65 },
  { logo: 'typeless.png', name: ['Typeless', 'Typeless'], live: false, lag: 1.38 },
  { logo: 'betterwispr.svg', name: ['BetterWispr', 'BetterWispr'], live: false, lag: 1.10 },
];
const LOGOS = '/lab/voice-input-six-apps/logos/';
// What it takes down, a piece at a time (live apps show one more piece every STEP seconds of holding)
const SAY = { en: ['Back', ' to', ' the', ' top'], zh: ['回', '到', '开', '头'] };
const STEP = 0.24, LEAD = 0.3; // seconds: one piece; how long before the first piece shows
const MIN_HOLD = 0.45; // shorter than this and nothing was "heard"
const MIC = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="2.5" width="6" height="10" rx="3"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5"/></svg>';

const { toy } = mountEnd('vo', [
  'Hold the button, let go to go back to the top. Each try is taken down by the next app, as fast as Table 2 measured it.',
  '按住按钮，松手回到开头。每按一次换一款来听写，出字快慢照表 2 的实测。',
]);
toy.classList.add('vo-end');
toy.innerHTML = `
  <div class="vo-end__head">
    <img class="vo-end__logo" alt="" width="20" height="20">
    <b class="vo-end__name"></b>
    <span class="vo-end__mode"></span>
    <span class="vo-end__n"></span>
  </div>
  <div class="vo-end__box" aria-live="polite">
    <span class="vo-end__ph">${both('Hold the button below', '按住下面的按钮')}</span>
    <span class="vo-end__text"></span><i class="vo-end__caret" aria-hidden="true"></i>
    <span class="vo-end__level" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
    <span class="vo-end__miss">${both('Didn’t catch that. Hold a little longer.', '没听清，按久一点再说一次。')}</span>
  </div>
  <button type="button" class="vo-end__talk">
    <span class="vo-end__mic">${MIC}</span>
    <span class="vo-end__bars" aria-hidden="true">${'<i></i>'.repeat(9)}</span>
    <span class="vo-end__lbl"><span class="vo-end__lbl-idle">${both('Hold to talk', '按住说话')}</span><span class="vo-end__lbl-hold">${both('Let go to send', '松手发送')}</span></span>
  </button>
  <p class="vo-end__lag"></p>`;

const $ = (s) => toy.querySelector(s);
const logo = $('.vo-end__logo'), nameEl = $('.vo-end__name'), modeEl = $('.vo-end__mode'), nEl = $('.vo-end__n');
const textEl = $('.vo-end__text'), lagEl = $('.vo-end__lag'), talk = $('.vo-end__talk');
const bars = [...toy.querySelectorAll('.vo-end__bars i')];

let app = 0, state = 'idle', t0 = 0, shown = 0, raf = 0, timer = 0;
const setState = (s) => { state = s; toy.dataset.s = s; };
const paintApp = () => {
  const a = APPS[app];
  logo.src = LOGOS + a.logo;
  nameEl.innerHTML = both(a.name[0], a.name[1]);
  modeEl.innerHTML = a.live ? both('writes as you talk', '边说边出字') : both('writes after you stop', '说完才出字');
  nEl.textContent = `${app + 1} / ${APPS.length}`;
  lagEl.innerHTML = both(`${a.lag.toFixed(2)} s from letting go to the last word`, `松手到字出完 ${a.lag.toFixed(2)} 秒`);
};
const write = (n) => {
  shown = n;
  textEl.textContent = SAY[lang()].slice(0, n).join('');
  toy.classList.toggle('has-text', n > 0);
};

// While held: the level bars move, and a live app writes as it goes
const tick = (now) => {
  const held = (now - t0) / 1000;
  bars.forEach((b, i) => {
    const centre = 1 - Math.abs(i - 4) / 5;
    b.style.scale = `1 ${(0.25 + Math.random() * 0.75 * centre + 0.15).toFixed(2)}`;
  });
  if (APPS[app].live) {
    const n = Math.max(0, Math.min(SAY.en.length, Math.floor((held - LEAD) / STEP) + 1));
    if (n !== shown) write(n);
  }
  raf = requestAnimationFrame(tick);
};
const quiet = () => { cancelAnimationFrame(raf); raf = 0; bars.forEach((b) => { b.style.scale = ''; }); };

const start = () => {
  if (state === 'hold' || state === 'wait' || state === 'done') return;
  clearTimeout(timer);
  write(0);
  setState('hold');
  t0 = performance.now();
  if (still) return;
  raf = requestAnimationFrame(tick);
};
const send = () => {
  setState('done');
  write(SAY.en.length);
  timer = setTimeout(() => goTop().then(() => {
    // Next time, the next app listens
    app = (app + 1) % APPS.length;
    paintApp();
    write(0);
    setState('idle');
  }), still ? 0 : 420);
};
const release = () => {
  if (state !== 'hold') return;
  quiet();
  const held = (performance.now() - t0) / 1000;
  if (held < MIN_HOLD && !still) {
    write(0);
    setState('miss');
    timer = setTimeout(() => { if (state === 'miss') setState('idle'); }, 2200);
    return;
  }
  // Letting go: the rest of the line lands after this app's measured delay
  setState('wait');
  timer = setTimeout(send, still ? 0 : APPS[app].lag * 1000);
};

talk.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  talk.setPointerCapture(e.pointerId);
  talk.focus({ preventScroll: true });
  start();
});
talk.addEventListener('pointerup', release);
talk.addEventListener('pointercancel', release);
talk.addEventListener('lostpointercapture', release);
talk.addEventListener('contextmenu', (e) => e.preventDefault());
// The keyboard holds it too: Space or Enter down to talk, up to send
const KEYS = new Set([' ', 'Enter']);
talk.addEventListener('keydown', (e) => { if (!KEYS.has(e.key)) return; e.preventDefault(); if (!e.repeat) start(); });
talk.addEventListener('keyup', (e) => { if (!KEYS.has(e.key)) return; e.preventDefault(); release(); });
talk.addEventListener('blur', release);
addEventListener('blur', release);
// Switching language mid-line rewrites what is already there in the other language
new MutationObserver(() => write(shown)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang'] });

paintApp();
setState('idle');
