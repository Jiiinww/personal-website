// "X min" for every Lab piece, counted from the text on its page (lab/<slug>/index.html). The number sits in two
// places: `min` in lab/articles.ts (homepage, Lab canvas, Lab list) and the date line at the top of the piece's own
// page. This writes both.
//
//   node scripts/read-minutes.mjs            update every piece
//   node scripts/read-minutes.mjs --check    only say what is out of date (exit 1 if anything is)
//
// Run it after a piece's text changes. tests/labArticles.test.mjs fails until you do.
// Counted: the body, tables and captions. Not counted: notes and sources.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const ZH_PER_MIN = 500; // Chinese characters
const EN_PER_MIN = 265; // English words, also for the English inside a Chinese text

export const minutesOf = (html) => {
  const body = html
    .replace(/<section class="notes">[\s\S]*?<\/section>/g, '')
    .replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>|<sup>[\s\S]*?<\/sup>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/g, ' ');
  const zh = (body.match(/[一-鿿]/g) || []).length;
  const en = (body.match(/[A-Za-z0-9][A-Za-z0-9'’.,%-]*/g) || []).length;
  return Math.max(1, Math.round(zh / ZH_PER_MIN + en / EN_PER_MIN));
};

export const readMinutes = (slug) => {
  const page = fs.readFileSync(new URL(`lab/${slug}/index.html`, ROOT), 'utf8');
  const of = (l) => minutesOf(page.match(new RegExp(`<article class="sheet" data-l="${l}"[\\s\\S]*?</article>`))?.[0] ?? '');
  return { en: of('en'), zh: of('zh') };
};

/** The date line's last item, as it stands in the page. */
export const minutesHtml = ({ en, zh }) =>
  `<span class="hero__min"><span data-l="en" lang="en">${en} min</span><span data-l="zh" lang="zh-CN">${zh} min</span></span>`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check');
  const listUrl = new URL('lab/articles.ts', ROOT);
  let list = fs.readFileSync(listUrl, 'utf8');
  let stale = 0;
  for (const [, slug] of [...list.matchAll(/^    slug: '([^']+)',$/gm)]) {
    const m = readMinutes(slug);
    const line = `    min: { en: ${m.en}, zh: ${m.zh} },`;
    const before = list;
    const at = list.indexOf(`    slug: '${slug}',`);
    const end = list.indexOf('\n  },', at);
    let item = list.slice(at, end);
    item = /^ {4}min: .*$/m.test(item) ? item.replace(/^ {4}min: .*$/m, line) : item.replace(/^( {4}date: .*)$/m, `$1\n${line}`);
    list = list.slice(0, at) + item + list.slice(end);

    const pageUrl = new URL(`lab/${slug}/index.html`, ROOT);
    const page = fs.readFileSync(pageUrl, 'utf8');
    const next = page.replace(/(<p class="hero__date">.*?)(?:<span class="hero__min">.*?<\/span><\/span>)?(<\/p>)/, (_, a, b) => `${a}${minutesHtml(m)}${b}`);
    const changed = before !== list || next !== page;
    if (changed) { stale++; console.log(`${check ? 'out of date' : 'updated'}: ${slug}  en ${m.en} min, zh ${m.zh} min`); }
    if (!check && next !== page) fs.writeFileSync(pageUrl, next);
  }
  if (!check) fs.writeFileSync(listUrl, list);
  if (!stale) console.log('all up to date');
  if (check && stale) process.exit(1);
}
