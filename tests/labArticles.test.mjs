import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { ARTICLES, CATEGORIES, KINDS } from '../lab/articles.ts';
import { LAB_ARTICLES } from '../components/labData.ts';
import { readMinutes, minutesHtml } from '../scripts/read-minutes.mjs';

test('lists the pieces newest first, numbered from the oldest', () => {
  const dates = ARTICLES.map((a) => a.date);
  assert.deepEqual(dates, [...dates].sort().reverse());
  assert.deepEqual(ARTICLES.map((a) => a.no), ARTICLES.map((_, i) => String(ARTICLES.length - i).padStart(2, '0')));
});

test('every piece is complete, unique and has a built page', () => {
  const config = fs.readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
  const slugs = new Set();
  for (const a of ARTICLES) {
    assert.ok(!slugs.has(a.slug), `duplicate slug ${a.slug}`);
    slugs.add(a.slug);
    assert.match(a.date, /^\d{4}-\d{2}-\d{2}$/, `${a.slug}: date`);
    assert.ok(CATEGORIES.some((c) => c.key === a.kind), `${a.slug}: unknown kind ${a.kind}`);
    assert.ok(a.name && a.en && a.zh, `${a.slug}: name and both titles`);
    assert.equal(a.href, `/lab/${a.slug}/`);
    assert.ok(fs.existsSync(new URL(`../lab/${a.slug}/index.html`, import.meta.url)), `${a.slug}: page`);
    assert.ok(config.includes(`lab/${a.slug}/index.html`), `${a.slug}: missing from vite.config.ts input`);
    if (a.logo) assert.ok(fs.existsSync(new URL(`../public${a.logo}`, import.meta.url)), `${a.slug}: logo file`);
  }
});

test('only kinds with pieces in them are shown', () => {
  assert.deepEqual(KINDS.map((c) => c.key), CATEGORIES.filter((c) => ARTICLES.some((a) => a.kind === c.key)).map((c) => c.key));
  assert.ok(KINDS.length > 0);
});

test('the homepage reads the same list', () => {
  assert.deepEqual(LAB_ARTICLES.map((a) => a.slug), ARTICLES.map((a) => a.slug));
  for (const a of LAB_ARTICLES) assert.equal(a.title, ARTICLES.find((b) => b.slug === a.slug).zh);
});

// The Lab cards show the full title in 3 lines of 13px serif on a 200px column (lab/home.css .dc-title).
// Measured 2026-12-07: about 15 Chinese characters a line, and English breaks into a 4th line from about
// 85 characters (it depends on where words wrap). The card name is set large in the display face.
// Names: 40 at most.
test('titles fit on the Lab cards', () => {
  for (const a of ARTICLES) {
    assert.ok([...a.name].length <= 40, `${a.slug}: name is ${[...a.name].length} characters, keep it to 40`);
    assert.ok([...a.zh].length <= 40, `${a.slug}: zh title is ${[...a.zh].length} characters, keep it to 40`);
    assert.ok([...a.en].length <= 95, `${a.slug}: en title is ${[...a.en].length} characters, keep it to 80 (95 at most, and check the card)`);
  }
});

test('the minutes to read match the text, in the list and on the page', () => {
  for (const a of ARTICLES) {
    const min = readMinutes(a.slug);
    assert.deepEqual(a.min, min, `${a.slug}: run node scripts/read-minutes.mjs`);
    const page = fs.readFileSync(new URL(`../lab/${a.slug}/index.html`, import.meta.url), 'utf8');
    assert.ok(page.includes(minutesHtml(min)), `${a.slug}: minutes missing from the page, run node scripts/read-minutes.mjs`);
  }
});

// Heroes that send the reader into the text name a section, and a few words of the sentence to mark (lab/spot.js).
// With the sample text those words are not there, so the heading is marked instead; the section has to exist
test('the sections the heroes point to are there', () => {
  const read = (slug, f) => fs.readFileSync(new URL(`../lab/${slug}/${f}`, import.meta.url), 'utf8');
  const list = (slug, name) => new Function(`return ${read(slug, 'hero.js').match(new RegExp(`const ${name} = (\\[[\\s\\S]*?\\n *\\]);`))[1]}`)();
  const has = (slug) => ARTICLES.some((a) => a.slug === slug); // a sample piece may have been taken out
  const links = {
    ...(has('douyin-interest-cards') && { 'douyin-interest-cards': list('douyin-interest-cards', 'WHO').map((w) => ({ to: w[2] })) }),
    ...(has('agent-harness-evals') && { 'agent-harness-evals': list('agent-harness-evals', 'PARTS').map((p) => ({ to: p.id })) }),
  };
  for (const [slug, all] of Object.entries(links)) {
    const html = read(slug, 'index.html');
    for (const { to } of all) ['', 'zh-'].forEach((pre) => {
      const at = html.indexOf(`id="${pre}${to}"`);
      assert.ok(at > 0, `${slug}: no section ${pre}${to}`);
    });
  }
});
