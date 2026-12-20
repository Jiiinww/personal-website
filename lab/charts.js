// Lab charts: small data-driven SVG charts drawn at the container's real width, so text is never scaled.
//
// Markup:  <div class="chart" data-chart="line|columns|ranges|heat"><script type="application/json">{…}</script></div>
// Series colours come from roles (lab.css): accent, ink, muted, soft, hatch. Text always uses text colours.
// Every mark carries data-tip, which lab.js turns into a hover / focus readout.

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, v);
  if (parent) parent.append(n);
  return n;
};
const txt = (parent, x, y, s, cls, anchor = 'start', extra = {}) => {
  const t = el('text', { x, y, class: cls, 'text-anchor': anchor, ...extra }, parent);
  t.textContent = s;
  return t;
};
const fmt = (v, f) => {
  if (f === '%') return `${v}%`;
  if (f === '$') return `$${v}`;
  if (f === 'k') return v >= 1000 ? `${v / 1000}k` : `${v}`;
  return typeof v === 'number' ? v.toLocaleString('en-US') : v;
};
const scale = (d0, d1, r0, r1, log) => {
  if (log) {
    const a = Math.log(d0), b = Math.log(d1);
    return (v) => r0 + ((Math.log(v) - a) / (b - a)) * (r1 - r0);
  }
  return (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
};
// Legend in HTML above the plot, so it wraps on narrow screens
const legend = (host, items) => {
  if (!items.length) return;
  const box = document.createElement('div');
  box.className = 'chart__legend';
  box.innerHTML = items.map(([name, role, marker]) =>
    `<span><i class="mk mk--${marker || 'circle'} r-${role}"></i>${name}</span>`).join('');
  host.append(box);
};
// Each chart has its own hatch under its own name: with one name for all, every chart took the first one on the page, and
// when that one sits in the hidden language the bars come out empty
let hatches = 0;
const hatchDef = (svg) => {
  const defs = el('defs', {}, svg);
  const id = `lab-hatch-${hatches += 1}`;
  svg.style.setProperty('--hatch', `url(#${id})`);
  const p = el('pattern', { id, width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 6, class: 'hatch-line' }, p);
};
const marker = (g, kind, x, y, cls) => {
  if (kind === 'square') return el('rect', { x: x - 4.5, y: y - 4.5, width: 9, height: 9, rx: 1.5, class: cls }, g);
  if (kind === 'diamond') return el('path', { d: `M${x} ${y - 6}L${x + 6} ${y}L${x} ${y + 6}L${x - 6} ${y}Z`, class: cls }, g);
  if (kind === 'triangle') return el('path', { d: `M${x} ${y - 6}L${x + 6} ${y + 4.5}L${x - 6} ${y + 4.5}Z`, class: cls }, g);
  return el('circle', { cx: x, cy: y, r: 5, class: cls }, g);
};

// ---- Line / scatter: score against cost, effort levels, optional error bars, optional log x ----
function line(host, d, W) {
  legend(host, d.series.map((s) => [s.name, s.role, s.marker]));
  const H = d.height || Math.round(Math.min(420, Math.max(280, W * 0.56)));
  const m = { l: d.y.label ? 66 : 48, r: 18, t: 16, b: d.x.label ? 54 : 30 };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': d.title || '' });
  const xs = d.x.ticks, ys = d.y.ticks;
  const X = scale(d.x.min ?? xs[0], d.x.max ?? xs[xs.length - 1], m.l, W - m.r, d.x.log);
  const Y = scale(d.y.min ?? ys[0], d.y.max ?? ys[ys.length - 1], H - m.b, m.t);
  for (const t of ys) {
    el('line', { x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t), class: 'c-grid' }, svg);
    txt(svg, m.l - 10, Y(t) + 4, fmt(t, d.y.fmt), 'c-tick', 'end');
  }
  for (const t of xs) txt(svg, X(t), H - m.b + 20, fmt(t, d.x.fmt), 'c-tick', 'middle');
  el('line', { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b, class: 'c-axis' }, svg);
  if (d.x.label) txt(svg, (m.l + W - m.r) / 2, H - 8, d.x.label, 'c-axis-title', 'middle');
  if (d.y.label) txt(svg, 10, (m.t + H - m.b) / 2, d.y.label, 'c-axis-title', 'middle', { transform: `rotate(-90 10 ${(m.t + H - m.b) / 2})`, 'dominant-baseline': 'hanging' });
  // Muted series first, the accent series last so it sits on top
  const order = [...d.series].sort((a, b) => (a.role === 'accent') - (b.role === 'accent'));
  for (const s of order) {
    const g = el('g', { class: `c-series r-${s.role}` }, svg);
    const pts = s.points.map((p) => [X(p[0]), Y(p[1]), p]);
    el('path', { d: pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(''), class: `c-line${s.dash ? ' is-dash' : ''}` }, g);
    for (const [x, y, p] of pts) {
      const [px, py, lo, hi, label] = p;
      const pt = el('g', { class: 'c-pt', tabindex: 0, 'data-tip': `${s.name}${label ? ` · ${label}` : ''}: ${fmt(py, d.y.fmt)} at ${fmt(px, d.x.fmt)}${lo != null ? ` (${fmt(lo, d.y.fmt)}–${fmt(hi, d.y.fmt)})` : ''}` }, g);
      if (lo != null) {
        el('line', { x1: x, x2: x, y1: Y(lo), y2: Y(hi), class: 'c-err' }, pt);
        el('line', { x1: x - 3, x2: x + 3, y1: Y(lo), y2: Y(lo), class: 'c-err' }, pt);
        el('line', { x1: x - 3, x2: x + 3, y1: Y(hi), y2: Y(hi), class: 'c-err' }, pt);
      }
      el('circle', { cx: x, cy: y, r: 12, class: 'c-hit' }, pt);
      marker(pt, s.marker, x, y, 'c-mark');
      if (label && s.labels !== false) txt(pt, x, y - 11, label, 'c-pt-label', 'middle');
    }
  }
  host.append(svg);
}

// Breaks a label that is wider than its column into lines (between words, or between characters where there are none);
// returns how many lines it took. The text has to be on the page to be measured.
const fold = (t, width) => {
  const s = t.textContent, x = t.getAttribute('x');
  if (t.getComputedTextLength() <= width) return 1;
  const bits = s.match(/[A-Za-z0-9.,:;%$&'’“”()/+–-]+\s*|\S\s*/g) || [s], lines = [''];
  t.textContent = '';
  for (const b of bits) {
    t.textContent = lines[lines.length - 1] + b.trimEnd();
    if (lines[lines.length - 1] && t.getComputedTextLength() > width) lines.push(b);
    else lines[lines.length - 1] += b;
  }
  t.textContent = '';
  lines.forEach((l, i) => { el('tspan', { x, dy: i ? '1.25em' : 0 }, t).textContent = l.trim(); });
  return lines.length;
};

// ---- Vertical columns: one value per model, value on top, competitors can be hatched ----
function columns(host, d, W) {
  const roles = [...new Map(d.bars.map((b) => [b.legend || b.name, b])).values()];
  if (d.legend !== false) legend(host, roles.map((b) => [b.legend || b.name, b.role, 'square']));
  const H = d.height || Math.round(Math.min(380, Math.max(260, W * 0.5)));
  const m = { l: 44, r: 8, t: 22, b: 54 };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': d.title || '' });
  hatchDef(svg);
  const ys = d.y.ticks;
  const Y = scale(ys[0], ys[ys.length - 1], H - m.b, m.t);
  for (const t of ys) {
    el('line', { x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t), class: 'c-grid' }, svg);
    txt(svg, m.l - 10, Y(t) + 4, fmt(t, d.y.fmt), 'c-tick', 'end');
  }
  const band = (W - m.l - m.r) / d.bars.length;
  const bw = Math.min(64, band * 0.56), under = [];
  d.bars.forEach((b, i) => {
    const cx = m.l + band * (i + 0.5);
    const g = el('g', { class: `c-col r-${b.role}`, tabindex: 0, 'data-tip': `${b.name}${b.sub ? ` (${b.sub})` : ''}: ${fmt(b.value, d.y.fmt)}` }, svg);
    el('rect', { x: cx - band / 2, y: m.t, width: band, height: H - m.b - m.t, class: 'c-hit' }, g);
    const y = Y(b.value);
    el('path', { d: `M${cx - bw / 2} ${H - m.b}V${y + 3}Q${cx - bw / 2} ${y} ${cx - bw / 2 + 3} ${y}H${cx + bw / 2 - 3}Q${cx + bw / 2} ${y} ${cx + bw / 2} ${y + 3}V${H - m.b}Z`, class: 'c-bar' }, g);
    txt(g, cx, y - 7, fmt(b.value, d.y.fmt), 'c-val', 'middle');
    under.push([txt(g, cx, H - m.b + 19, b.name, 'c-cat', 'middle'), b.sub && txt(g, cx, H - m.b + 35, b.sub, 'c-sub', 'middle')]);
  });
  el('line', { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b, class: 'c-axis' }, svg);
  host.append(svg);
  // On a phone the words under the columns are wider than the columns: fold them, and make room below
  const names = Math.max(...under.map(([n]) => fold(n, band - 6)));
  const subs = Math.max(...under.map(([, s]) => {
    if (!s) return 0;
    s.setAttribute('y', H - m.b + 35 + (names - 1) * 15);
    return fold(s, band - 6);
  }));
  const more = (names - 1) * 15 + Math.max(0, subs - 1) * 14;
  if (more) { svg.setAttribute('height', H + more); svg.setAttribute('viewBox', `0 0 ${W} ${H + more}`); }
}

// ---- Ranges: one interval per row on a shared axis, with an optional highlighted window ----
function ranges(host, d, W) {
  const rowH = 34, m = { l: d.labelWidth || 110, r: 16, t: d.band ? 30 : 8, b: d.x.label ? 54 : 30 };
  const H = m.t + rowH * d.rows.length + m.b;
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': d.title || '' });
  const xs = d.x.ticks;
  const X = scale(xs[0], xs[xs.length - 1], m.l, W - m.r);
  const bottom = m.t + rowH * d.rows.length;
  if (d.band) {
    el('rect', { x: X(d.band.from), y: m.t - 6, width: X(d.band.to) - X(d.band.from), height: bottom - m.t + 6, class: 'c-band' }, svg);
    for (const v of [d.band.from, d.band.to]) el('line', { x1: X(v), x2: X(v), y1: m.t - 6, y2: bottom, class: 'c-band-edge' }, svg);
    txt(svg, (X(d.band.from) + X(d.band.to)) / 2, m.t - 13, d.band.label, 'c-sub', 'middle');
  }
  d.rows.forEach((r, i) => {
    const y = m.t + rowH * i + rowH / 2;
    const g = el('g', { class: `c-range r-${r.role}`, tabindex: 0, 'data-tip': `${r.name}: ${fmt(r.from, d.x.fmt)}–${fmt(r.to, d.x.fmt)}` }, svg);
    el('rect', { x: 0, y: y - rowH / 2, width: W, height: rowH, class: 'c-hit' }, g);
    txt(g, m.l - 12, y + 4, r.name, 'c-cat', 'end');
    el('rect', { x: X(r.from), y: y - 7, width: X(r.to) - X(r.from), height: 14, rx: 3, class: 'c-bar' }, g);
  });
  el('line', { x1: m.l, x2: W - m.r, y1: bottom, y2: bottom, class: 'c-axis' }, svg);
  for (const t of xs) txt(svg, X(t), bottom + 20, fmt(t, d.x.fmt), 'c-tick', 'middle');
  if (d.x.label) txt(svg, (m.l + W - m.r) / 2, H - 8, d.x.label, 'c-axis-title', 'middle');
  host.append(svg);
}

// ---- Heat matrix (HTML grid): rows × columns of tinted cells; shade = value / the row's base column ----
function heat(host, d) {
  const grid = document.createElement('div');
  grid.className = 'heat';
  grid.style.setProperty('--cols', d.cols.length);
  const cell = (cls, html, attrs = '') => `<div class="${cls}" ${attrs}>${html}</div>`;
  let h = cell('heat__corner', '') + d.cols.map((c) => cell('heat__col', c)).join('');
  for (const r of d.rows) {
    h += cell(`heat__row${r.total ? ' is-total' : ''}`, r.name);
    r.values.forEach((v, i) => {
      const base = i === 0 || r.total;
      const share = base ? 0 : Math.min(1, v / r.values[0]);
      h += cell(`heat__cell${base ? ' is-base' : ''}${share > 0.62 ? ' is-strong' : ''}`, fmt(v),
        `style="--v:${share.toFixed(3)}" tabindex="0" data-tip="${r.name} · ${d.cols[i]}: ${fmt(v)}"`);
    });
  }
  grid.innerHTML = h;
  host.append(grid);
}

const DRAW = { line, columns, ranges, heat };
const FIXED = new Set(['heat']); // laid out by CSS, drawn once

function render(host) {
  const kind = host.dataset.chart;
  const src = host.querySelector('script[type="application/json"]');
  if (!DRAW[kind] || !src) return;
  const data = JSON.parse(src.textContent);
  const W = Math.round(host.clientWidth);
  if (!FIXED.has(kind) && (!W || W === host._w)) return;
  host._w = W;
  [...host.children].forEach((c) => c !== src && c.remove());
  DRAW[kind](host, data, W);
}

const hosts = document.querySelectorAll('.chart[data-chart]');
// Drawn in the next frame: a chart that changes its own height inside the callback sets the observers off again (Safari reports it)
const ro = new ResizeObserver((entries) => requestAnimationFrame(() => entries.forEach((e) => render(e.target))));
hosts.forEach((h) => (FIXED.has(h.dataset.chart) ? render(h) : ro.observe(h)));
