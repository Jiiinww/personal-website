import React from 'react';
import '../lab/dish.css';
import type { LabArticle } from './labData';

// Voice-meter bars. The markup matches the static Lab pages (lab/index.html); dish.css sets each bar's height.
const Bars: React.FC<{ n: number }> = ({ n }) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <i key={i} />
    ))}
  </>
);

// Four tasks (rows) by five runs (columns): '1' right, '0' wrong. The all-right row is red (pass^k).
const RUNS = ['11011', '11111', '01110', '10101'];

const MIC = (
  <b className="dish__mic">
    <svg viewBox="0 0 24 24">
      <rect x="8.5" y="3" width="7" height="11.5" rx="3.5" />
    </svg>
    <svg viewBox="0 0 24 24">
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
    </svg>
  </b>
);

/**
 * Round Lab cover. `cover` is the art's path stem (see labData.ts). `face` draws a face in its place,
 * `logo` the reviewed product's own mark.
 */
const LabDish: React.FC<{ cover: string; face?: LabArticle['face']; logo?: string; className?: string }> = ({
  cover,
  face,
  logo,
  className = '',
}) => {
  let inner: React.ReactNode;
  if (face === 'eyes') {
    inner = (
      <span className="dish__eyes">
        <i />
        <i />
      </span>
    );
  } else if (face === 'wave') {
    inner = (
      <span className="dish__wave">
        <Bars n={7} />
      </span>
    );
  } else if (face === 'wave-mic') {
    inner = (
      <span className="dish__wave dish__wave--mic">
        <Bars n={3} />
        {MIC}
        <Bars n={3} />
      </span>
    );
  } else if (face === 'runs') {
    inner = (
      <span className="dish__runs">
        {RUNS.flatMap((row, r) =>
          [...row].map((v, c) => (
            <i key={`${r}-${c}`} className={v === '1' ? (row === '11111' ? 'is-all' : 'is-ok') : undefined} style={{ ['--c' as string]: c }} />
          )),
        )}
      </span>
    );
  } else if (face === 'claude') {
    inner = <span className="dish__spark" />;
  } else if (face === 'typing') {
    inner = (
      <span className="dish__typing">
        <i />
        <i />
        <i />
      </span>
    );
  } else if (face === 'feed') {
    // One screen at a time: the card, a video, and the card again so the swipe on hover loops
    inner = (
      <span className="dish__feed">
        <b>
          <span>
            {['is-c', 'is-v', 'is-c'].map((k, i) => (
              <i key={i} className={k} />
            ))}
          </span>
        </b>
      </span>
    );
  } else if (logo) {
    inner = (
      <span className="dish__logo">
        <i style={{ ['--art' as string]: `url(${logo})` }} />
      </span>
    );
  } else {
    inner = (
      <span className="dish__art">
        <span className="dish__ink" style={{ ['--art' as string]: `url(${cover}.svg)` }} />
        <span className="dish__accent" style={{ ['--art' as string]: `url(${cover}-accent.svg)` }} />
      </span>
    );
  }
  return (
    <span className={`dish ${className}`} aria-hidden="true">
      {inner}
    </span>
  );
};

export default LabDish;
