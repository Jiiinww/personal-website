import React, { useLayoutEffect, useRef, useState } from 'react';
import LabDish from './LabDish';
import { LAB_HOME_EARLIER_MAX, LAB_INDEX_URL, formatLabDate, type LabArticle } from './labData';

interface LabProps {
  articles: LabArticle[];
}

const Kicker: React.FC<{ article: LabArticle; className?: string }> = ({ article, className = '' }) => (
  <span className={`inline-flex flex-wrap gap-x-[1.4em] gap-y-1 font-mono uppercase tracking-widest leading-none text-gray-500 dark:text-gray-400 ${className}`}>
    <span>{article.kindLabel}</span>
    <span>{formatLabDate(article.date)}</span>
    {/* How long the Chinese version takes: the homepage shows the Chinese title */}
    <span className="normal-case">{article.min.zh} min</span>
  </span>
);

// The newest entry's text column is nudged toward the middle of the screen on wide layouts.
const TEXT_COL = 'lg:ml-[8%] xl:ml-[12%]';

// Orbitron's text box runs 1.01em above the baseline and 0.24em below it; its capitals stand 0.72em tall.
const CAP_TRIM_TOP = 0.29;
const CAP_TRIM_BOTTOM = 0.24;

type HitBox = { left: number; top: number; width: number; height: number };

/**
 * An English name that takes the pointer on its letters and in the gaps between them, and nowhere around them.
 * Measured in the page, since it depends on where the lines break:
 * - each line gets one strip, from its first letter to its last, exactly as tall as the capitals,
 *   so the spaces between words count;
 * - between two lines, the gap counts where both lines have letters (above and below);
 * - above the first line, below the last, and beside the shorter line, nothing counts.
 * Names are set in capitals; the strips assume that.
 */
const NameHit: React.FC<{ text: string }> = ({ text }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [boxes, setBoxes] = useState<HitBox[]>([]);

  useLayoutEffect(() => {
    const host = ref.current;
    if (!host) return;
    const measure = () => {
      const origin = host.getBoundingClientRect();
      const fs = parseFloat(getComputedStyle(host).fontSize);
      const lines: { left: number; right: number; top: number; bottom: number }[] = [];
      host.querySelectorAll('[data-word]').forEach((word) => {
        const r = word.getBoundingClientRect();
        const top = r.top + CAP_TRIM_TOP * fs;
        const line = lines.find((l) => Math.abs(l.top - top) < fs * 0.3);
        if (line) {
          line.left = Math.min(line.left, r.left);
          line.right = Math.max(line.right, r.right);
        } else {
          lines.push({ left: r.left, right: r.right, top, bottom: r.bottom - CAP_TRIM_BOTTOM * fs });
        }
      });
      lines.sort((a, b) => a.top - b.top);
      const rects = [...lines];
      for (let i = 0; i < lines.length - 1; i++) {
        const [a, b] = [lines[i], lines[i + 1]];
        const left = Math.max(a.left, b.left);
        const right = Math.min(a.right, b.right);
        if (right > left && b.top > a.bottom) rects.push({ left, right, top: a.bottom, bottom: b.top });
      }
      setBoxes(rects.map((r) => ({ left: r.left - origin.left, top: r.top - origin.top, width: r.right - r.left, height: r.bottom - r.top })));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [text]);

  return (
    <span ref={ref} className="relative block">
      {text.split(' ').map((word, i) => (
        <React.Fragment key={i}>
          {i > 0 && ' '}
          <span data-word className="whitespace-nowrap">{word}</span>
        </React.Fragment>
      ))}
      {boxes.map((b, i) => (
        <span key={i} aria-hidden="true" className="pointer-events-auto absolute" style={b} />
      ))}
    </span>
  );
};

// Earlier entries: the first to the left, the second centred, the third to the right. From xl up the middle column
// is as wide as its entry, so that entry is centred exactly; below that the three columns are equal.
const EARLIER_PLACE = ['', 'sm:justify-self-center', 'sm:justify-self-end'];

/**
 * Homepage Lab section. No background of its own: it sits on the wave canvas.
 *
 * From `md` up everything shares ONE grid, so things line up by row rather than by eye:
 *
 *            col 1            col 2
 *   row 1    LAB              kind + date
 *   row 2    (LAB)            English name            ┐ the round cover spans rows 2-3:
 *   row 3    All entries      full title              ┘ top = under the date, bottom = under the full title
 *
 * - "All entries" starts row 3, i.e. exactly where the English name ends.
 * - Earlier entries (three at most) hang off the bottom of row 3 with zero height of their own,
 *   so the newest entry sits exactly where it would sit alone.
 * Below `md` the same items stack in one centred column.
 */
/**
 * Room the round cover needs beside the newest entry's text. The cover is as tall as the name and the title
 * together and pinned to the right, so a long title would run under it. From `md` up the text keeps a margin
 * of the cover's width plus a gap, and wraps instead.
 * Wrapping makes the rows taller and so the cover wider, which would widen the margin again without end on
 * narrower screens; so the cover is capped at a share of the entry's width (it then sits centred on its rows).
 */
const DISH_SHARE = 0.3;
const DISH_GAP = 40;
const useDishRoom = (link: React.RefObject<HTMLAnchorElement>) => {
  const [room, setRoom] = useState({ margin: 0, max: 0 });
  useLayoutEffect(() => {
    const host = link.current;
    const dish = host?.querySelector<HTMLElement>('.dish--span');
    if (!host || !dish) return;
    const wide = window.matchMedia('(min-width: 768px)');
    const measure = () => {
      if (!wide.matches) return setRoom((prev) => (prev.margin || prev.max ? { margin: 0, max: 0 } : prev));
      const max = Math.round(host.getBoundingClientRect().width * DISH_SHARE);
      const margin = Math.ceil(Math.min(dish.getBoundingClientRect().width, max)) + DISH_GAP;
      setRoom((prev) => (Math.abs(prev.margin - margin) > 1 || Math.abs(prev.max - max) > 1 ? { margin, max } : prev));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(dish);
    observer.observe(host);
    wide.addEventListener('change', measure);
    return () => {
      observer.disconnect();
      wide.removeEventListener('change', measure);
    };
  }, [link]);
  return room;
};

const Lab: React.FC<LabProps> = ({ articles }) => {
  const latestRef = useRef<HTMLAnchorElement>(null);
  const dishRoom = useDishRoom(latestRef);
  if (articles.length === 0) return null;
  const [latest, ...rest] = articles;
  const earlier = rest.slice(0, LAB_HOME_EARLIER_MAX);

  return (
    <section
      id="lab"
      className="w-full min-h-screen relative z-10 text-black dark:text-white px-6 md:px-16 pt-32 pb-20 md:py-24 flex items-center"
    >
      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 justify-items-center text-center md:grid-cols-[auto_minmax(0,1fr)] md:justify-items-start md:text-left md:gap-x-12 lg:gap-x-20 xl:gap-x-24">
        {/* Section title */}
        <div className="relative select-none md:col-start-1 md:row-start-1 md:row-span-2 md:self-center">
          <h2 className="pointer-events-none font-shadows text-[5rem] lg:text-[7rem] font-black tracking-tighter leading-[0.8]">LAB</h2>
          <span className="absolute -top-8 -right-6 w-8 h-8 rounded-full border border-current flex items-center justify-center text-[10px] font-mono bg-background-light dark:bg-background-dark">
            {String(articles.length).padStart(2, '0')}
          </span>
        </div>

        {/* Way to the full list: starts where the English name ends */}
        <a
          href={LAB_INDEX_URL}
          className="group/all relative z-10 mt-5 md:-mt-3 -mb-3 py-3 pr-2 md:col-start-1 md:row-start-3 md:self-start inline-flex flex-col items-stretch select-none font-orbitron text-[8px] leading-none font-bold uppercase tracking-widest text-gray-900 dark:text-white mouse:hover:text-[#ff0000] mouse:dark:hover:text-[#ff0000] transition-colors duration-300"
        >
          All entries
          {/* A hairline under the whole label, and a heavier bar under its first half that runs the full length on hover */}
          <span aria-hidden="true" className="mt-2 block h-px w-full bg-current opacity-40" />
          <span
            aria-hidden="true"
            className="mt-[3px] block h-[2px] w-1/2 bg-current transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] mouse:group-hover/all:w-full motion-reduce:transition-none"
          />
        </a>

        {/* Newest entry. One real link spanning rows 1-3; its parts sit on the parent's rows (subgrid),
            which is what lets "All entries" and the round cover line up with them.
            The link's own box ignores the pointer. Only the letters of the English name and the round cover
            take it, so the date, the full title and the space around them neither hover nor click. */}
        <a
          ref={latestRef}
          href={latest.href}
          style={dishRoom.max ? { ['--dish-room' as string]: `${dishRoom.margin}px`, ['--dish-max' as string]: `${dishRoom.max}px` } : undefined}
          className="dish-link group pointer-events-none mt-12 flex flex-col items-center md:mt-0 md:col-start-2 md:row-start-1 md:row-span-3 md:justify-self-stretch md:grid md:grid-cols-1 md:grid-rows-subgrid md:justify-items-start"
          aria-label={`${latest.name}: ${latest.title}`}
        >
          <Kicker article={latest} className={`mt-8 md:mt-0 md:row-start-1 text-[10px] ${TEXT_COL}`} />
          <span
            className={`md:col-start-1 md:row-start-2 pt-4 max-w-[9em] font-orbitron text-4xl md:text-[clamp(2.25rem,4.6vw,3.75rem)] font-bold uppercase tracking-tight leading-[0.95] transition-colors duration-500 mouse:group-hover:text-primary md:mr-[var(--dish-room,0px)] ${TEXT_COL}`}
          >
            <NameHit text={latest.name} />
          </span>
          <span
            className={`md:col-start-1 md:row-start-3 pt-5 font-display text-base md:text-lg leading-relaxed [text-wrap:balance] text-gray-800 dark:text-gray-200 md:mr-[var(--dish-room,0px)] ${TEXT_COL}`}
          >
            {latest.title}
          </span>
          {/* Round cover: spans the name and the full title, pinned to the right edge */}
          <span className="order-first md:order-none md:col-start-1 md:row-start-2 md:row-span-2 md:justify-self-stretch md:self-stretch md:relative">
            <LabDish cover={latest.cover} face={latest.face} logo={latest.logo} className="pointer-events-auto w-28 dish--span" />
          </span>
        </a>

        {/* Earlier entries, three at most. Zero height on wide screens, so they never move the newest entry.
            The row starts where the English name starts and ends at the cover's right edge.
            First entry left, second centred, third right. */}
        {earlier.length > 0 && (
          <div className="mt-12 w-full text-left md:mt-0 md:col-start-2 md:row-start-3 md:self-end md:h-0">
            <div className={`md:pt-12 ${TEXT_COL}`}>
              <div className="flex items-center gap-4 text-gray-500 dark:text-gray-400" aria-hidden="true">
                <span className="font-mono text-[8px] uppercase tracking-widest leading-none">Earlier</span>
                <span className="h-px flex-1 bg-current opacity-30" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-x-8 gap-y-6 pt-8">
                {earlier.map((article, i) => (
                  <a
                    key={article.slug}
                    href={article.href}
                    className={`dish-link group pointer-events-none flex items-center gap-4 min-w-0 max-w-full justify-self-start ${EARLIER_PLACE[i]}`}
                    aria-label={`${article.name}: ${article.title}`}
                  >
                    <LabDish cover={article.cover} face={article.face} logo={article.logo} className="pointer-events-auto w-12" />
                    <span className="flex flex-col gap-2 min-w-0">
                      <Kicker article={article} className="text-[8px]" />
                      <span className="font-orbitron text-[11px] font-bold uppercase tracking-wider leading-tight transition-colors duration-500 mouse:group-hover:text-primary">
                        <NameHit text={article.name} />
                      </span>
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default Lab;
