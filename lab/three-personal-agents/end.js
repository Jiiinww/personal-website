// The foot of the piece on three assistants (styles in end.css): pick who takes you back to the top. The cold one puts
// a thumbs-up on your message, the plain one says it is on it, the warm one takes its time. Then the page goes up.
import { mountEnd, goTop, both, still } from '../end.js';

const { toy } = mountEnd('pa', ['Pick one to take you back to the top.', '点一个，让它带你回到开头。']);
toy.classList.add('pa-end');

// Cold to warm, as in the piece
const logo = (k) => `<i class="pa-end__logo pa-end__logo--${k}" aria-hidden="true"></i>`;
const WHO = [
  { k: 'cold', name: 'Frost', tag: ['coldest', '最冷淡'], react: '👍', type: 0, read: 650, say: null },
  { k: 'plain', name: 'Plain', tag: ['just gets it done', '只管办事'], react: '', type: 450, read: 650, say: ['On it. Back to the top.', '好，回到开头。'] },
  { k: 'warm', name: 'Sunny', tag: ['warmest', '最热情'], react: '❤️', type: 1300, read: 1700,
    say: ['Of course! ✨ It was so lovely reading all the way to the end with you. Taking you back to the top now, and I’m right here if you need anything else 😊',
      '当然可以！✨ 能陪你一路读到最后真的很开心。现在就带你回到开头，还有什么需要随时叫我哦 😊'] },
];

toy.innerHTML = `
  <div class="pa-end__chat" aria-live="polite">
    <p class="pa-end__me"><span>${both('Take me back to the top', '带我回到开头')}</span><i class="pa-end__react" aria-hidden="true"></i></p>
    <div class="pa-end__reply">
      <p class="pa-end__who"><span class="pa-end__av"></span><b></b></p>
      <p class="pa-end__typing" aria-hidden="true"><i></i><i></i><i></i></p>
      <p class="pa-end__say"></p>
    </div>
  </div>
  <div class="pa-end__line">
    <span class="pa-end__end" aria-hidden="true">${both('Cold', '冷淡')}</span>
    <span class="pa-end__track" aria-hidden="true"></span>
    <span class="pa-end__end" aria-hidden="true">${both('Warm', '热情')}</span>
  </div>
  <div class="pa-end__pick">
    ${WHO.map((w, i) => `<button type="button" class="pa-end__btn" data-i="${i}">${logo(w.k)}<b>${w.name}</b><span>${both(...w.tag)}</span></button>`).join('')}
  </div>`;

const $ = (s) => toy.querySelector(s);
const btns = [...toy.querySelectorAll('.pa-end__btn')];
const react = $('.pa-end__react'), who = $('.pa-end__who'), say = $('.pa-end__say');
let busy = false, timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, still ? 0 : ms));
const reset = () => {
  timers.forEach(clearTimeout); timers = [];
  toy.dataset.s = 'idle';
  delete toy.dataset.w;
  btns.forEach((b) => b.removeAttribute('aria-pressed'));
  react.innerHTML = '';
  who.querySelector('.pa-end__av').innerHTML = '';
  who.querySelector('b').textContent = '';
  say.innerHTML = '';
  busy = false;
};

btns.forEach((b) => b.addEventListener('click', () => {
  if (busy) return;
  busy = true;
  const w = WHO[+b.dataset.i];
  toy.dataset.w = w.k;
  b.setAttribute('aria-pressed', 'true');
  toy.dataset.s = 'asked';
  let t = 350;
  if (w.react) later(() => { react.innerHTML = w.react + logo(w.k); toy.dataset.s = 'react'; }, t);
  t += 250;
  if (w.say) {
    later(() => { who.querySelector('.pa-end__av').innerHTML = logo(w.k); who.querySelector('b').textContent = w.name; toy.dataset.s = 'typing'; }, t);
    t += w.type;
    later(() => { say.innerHTML = both(...w.say); toy.dataset.s = 'said'; }, t);
  }
  t += w.read;
  later(() => goTop().then(reset), t);
}));

reset();
