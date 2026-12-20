// Arrows and WASD move the same everywhere: anything that moves with one set moves with the other.
// arrow(e) gives the arrow a key stands for ('ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'), or ''.
// A letter counts only on its own (Cmd+S, Cmd+A, Cmd+W, Cmd+D stay the browser's) and never while typing.
// Letters are read by position on the keyboard (e.code), so they work with a Chinese input method on too.
const WASD = { KeyW: 'ArrowUp', KeyA: 'ArrowLeft', KeyS: 'ArrowDown', KeyD: 'ArrowRight' };
const ARROWS = new Set(['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);
const NOT_TYPING = /^(range|checkbox|radio|button|submit|reset|color|file|image)$/;

export const typing = (el) => !!el && (el.isContentEditable || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT'
  || (el.tagName === 'INPUT' && !NOT_TYPING.test(el.type)));

export const arrow = (e) => {
  if (ARROWS.has(e.key)) return e.key;
  if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || typing(e.target)) return '';
  return WASD[e.code] || '';
};
// For letting go (keyup): the arrow, whatever else is held, so a key released with Cmd down never sticks
export const released = (e) => (ARROWS.has(e.key) ? e.key : WASD[e.code] || '');
