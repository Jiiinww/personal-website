import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ABOUT_BOARDS } from './aboutData';
import { glideTo } from './scroll';

// About me: the page behind goes slowly out of focus while three boards come down on threads from the top of
// the window, swing, and settle. They hang over the two buttons in the footer, and push back when the pointer
// brushes them: a board swings and tips, and its two threads stay tied to it whatever it does.
// Styles: index.css (.about). The motion is a few springs stepped here.

const OUT_MS = 720; // how long the boards take to go back up
const GAP = 34; // room between the lowest board and the buttons
const MIN_SCALE = 0.74; // below this the boards stop shrinking and the layer scrolls instead

interface AboutLayerProps {
  isOpen: boolean;
  onClose: () => void;
  /** The button that opened it: the boards stay above it */
  anchor: React.RefObject<HTMLButtonElement | null>;
}

interface Body {
  y: number; vy: number; // drop, px (0 = in place)
  a: number; va: number; // swing about the top of the window, degrees
  t: number; vt: number; // tip about the middle of its top edge, degrees
  w: number; // when it starts to fall, ms
  half: number; // from the middle of the board to each loop, px
}

const AboutLayer: React.FC<AboutLayerProps> = ({ isOpen, onClose, anchor }) => {
  const [isMounted, setIsMounted] = useState(false);
  const [isIn, setIsIn] = useState(false);
  const layerRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const closing = useRef(false);

  useEffect(() => {
    closing.current = !isOpen;
    if (isOpen) { setIsMounted(true); return; }
    setIsIn(false);
    const timer = setTimeout(() => setIsMounted(false), OUT_MS + 80);
    return () => clearTimeout(timer);
  }, [isOpen]);

  // The blur starts once the layer is on the page and has been drawn clear (as in ContactModal.tsx)
  useEffect(() => {
    if (!isOpen || !isMounted) return;
    let id = requestAnimationFrame(() => { id = requestAnimationFrame(() => setIsIn(true)); });
    return () => cancelAnimationFrame(id);
  }, [isOpen, isMounted]);

  // Where the boards hang and how big they are: between the top of the window and the buttons
  useLayoutEffect(() => {
    if (!isMounted) return;
    const layer = layerRef.current, row = rowRef.current;
    if (!layer || !row) return;
    const fit = () => {
      const btn = anchor.current?.getBoundingClientRect();
      // Where the button ends up once the page is scrolled to its end (opening it takes you there)
      const left = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
      const floor = btn ? btn.top - Math.max(0, left) - GAP : window.innerHeight - GAP;
      layer.style.setProperty('--k', '1');
      const need = row.offsetHeight + 46; // at least this much thread showing above the highest board
      const room = floor / need; // the size the height allows
      const tall = room < MIN_SCALE;
      layer.classList.toggle('is-tall', tall); // before measuring: it lets the layer scroll
      // When the boards are too tall for the window they stay readable (0.8 to 0.9) and the layer scrolls
      let k = tall ? Math.min(0.9, Math.max(room, 0.8)) : Math.min(1.12, room);
      // Every line stays on one line, also in the tall case on a narrow phone (320 px): step down until the
      // longest one fits its board
      const lines = [...row.querySelectorAll<HTMLElement>('.about__board header, .about__board li')];
      for (; k > 0.6; k -= 0.02) {
        layer.style.setProperty('--k', String(k));
        if (lines.every((l) => l.scrollWidth <= l.clientWidth)) break;
      }
      layer.style.setProperty('--k', String(k));
      const h = row.offsetHeight;
      // Sit a little above the middle of the free room, never closer to the buttons than GAP
      const top = tall ? 46 : Math.max(46 * k, (floor - h) * 0.58);
      layer.style.setProperty('--top', `${Math.round(top)}px`);
    };
    fit();
    window.addEventListener('resize', fit);
    document.fonts?.ready.then(fit);
    return () => window.removeEventListener('resize', fit);
  }, [isMounted, anchor]);

  // The page itself stays put while the boards are down. Lenis listens on window, so it is stopped there first.
  useEffect(() => {
    if (!isOpen) return;
    glideTo('bottom');
    const hold = (e: Event) => {
      const layer = layerRef.current;
      if (layer?.classList.contains('is-tall') && layer.contains(e.target as Node)) { e.stopImmediatePropagation(); return; }
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('wheel', hold, { capture: true, passive: false });
    window.addEventListener('touchmove', hold, { capture: true, passive: false });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('wheel', hold, { capture: true });
      window.removeEventListener('touchmove', hold, { capture: true });
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isMounted) return;
    const row = rowRef.current;
    if (!row) return;
    const hangs = [...row.querySelectorAll<HTMLElement>('.about__hang')];
    const boards = hangs.map((h) => h.querySelector<HTMLElement>('.about__board')!);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      hangs.forEach((h) => h.classList.add('is-hung'));
      return;
    }
    const away = window.innerHeight + 80;
    const bodies: Body[] = hangs.map((_, i) => ({
      y: -away, vy: 0, a: [-3.2, 2.4, -2.6][i] ?? 2, va: 0, t: [2.2, -1.8, 2.6][i] ?? 2, vt: 0, w: 140 + i * 150, half: 0,
    }));
    const threads = hangs.map((h) => [...h.querySelectorAll<HTMLElement>('.about__thread')]);
    const measure = () => hangs.forEach((h, i) => { bodies[i].half = h.offsetWidth / 2 - threads[i][0].offsetLeft; });
    measure();
    const sizes = new ResizeObserver(measure);
    hangs.forEach((h) => sizes.observe(h));
    let raf = 0, last = performance.now(), px = 0, hasPx = false;
    const t0 = last;
    let outAt = 0;

    // The pointer brushing past a board gives it a push, in the direction it moved
    const brush = (e: PointerEvent) => {
      const dx = hasPx ? e.clientX - px : 0;
      px = e.clientX; hasPx = true;
      const i = hangs.findIndex((h) => h.contains(e.target as Node));
      if (i < 0 || closing.current) return;
      const push = Math.max(-26, Math.min(26, dx)) * 0.09;
      bodies[i].va -= push;
      // Near an edge it tips as well
      const r = hangs[i].getBoundingClientRect();
      bodies[i].vt += Math.abs(push) * ((e.clientX - r.left) / r.width - 0.5) * 3;
    };
    const layer = layerRef.current;
    layer?.addEventListener('pointermove', brush);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const t = now - t0;
      if (closing.current && !outAt) outAt = now;
      // Fixed small steps, so the springs feel the same at any frame rate
      const steps = Math.min(8, Math.max(1, Math.round((now - last) / 4)));
      last = now;
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        for (let s = 0; s < steps; s++) {
          const dt = 0.004;
          if (t > b.w) {
            b.vy += (-92 * b.y - 14.5 * b.vy) * dt;
            b.y += b.vy * dt;
            b.va += (-17 * b.a - 1.9 * b.va) * dt;
            b.a += b.va * dt;
            b.vt += (-40 * b.t - 3.4 * b.vt) * dt;
            b.t += b.vt * dt;
          }
        }
        // Back up: pulled off the top one after another, quickest at the end
        let up = 0;
        if (outAt) {
          const q = Math.min(1, Math.max(0, (now - outAt - i * 60) / (OUT_MS - 120)));
          up = -away * q * q * (2.2 * q - 1.2); // a small dip first, then away
        }
        const breath = Math.sin(t / 1700 + i * 2.1);
        hangs[i].style.transform = `translate3d(0, ${(b.y + up + breath * 2.2).toFixed(2)}px, 0) rotate(${(b.a + breath * 0.22).toFixed(3)}deg)`;
        // The board tips, and each thread's end goes with the loop it is tied to
        const tip = b.t + Math.sin(t / 2300 + i * 1.3) * 0.18;
        const lift = b.half * Math.sin((tip * Math.PI) / 180);
        boards[i].style.transform = `rotate(${tip.toFixed(3)}deg)`;
        threads[i][0].style.transform = `translate3d(0, ${(-lift).toFixed(2)}px, 0)`;
        threads[i][1].style.transform = `translate3d(0, ${lift.toFixed(2)}px, 0)`;
      }
    };
    hangs.forEach((h) => h.classList.add('is-hung'));
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      sizes.disconnect();
      layer?.removeEventListener('pointermove', brush);
    };
  }, [isMounted]);

  if (!isMounted) return null;

  return (
    <div
      ref={layerRef}
      role="dialog"
      aria-label="About me"
      data-lenis-prevent
      className={`about ${isIn ? 'is-in' : ''}`}
      onClick={(e) => { if (!(e.target as HTMLElement).closest('.about__board')) onClose(); }}
    >
      <div className="about__blur" aria-hidden="true" />
      <div ref={rowRef} className="about__row">
        {ABOUT_BOARDS.map((board) => (
          <div key={board.id} className={`about__hang about__hang--${board.id}`}>
            <i className="about__thread about__thread--l" aria-hidden="true" />
            <i className="about__thread about__thread--r" aria-hidden="true" />
            <section className="about__board" aria-labelledby={`about-${board.id}`}>
              {board.face && <img className="about__face" src={board.face} alt="" width={240} height={240} decoding="async" />}
              <header>
                <p className="about__hand" lang="en">{board.hand}</p>
                <h2 id={`about-${board.id}`}>{board.title}</h2>
              </header>
              <ul>
                {board.items.map((item) => (
                  <li key={item.en}>
                    {item.zh}
                    <small lang="en">{item.en}</small>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AboutLayer;
