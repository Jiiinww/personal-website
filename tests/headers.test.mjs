import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const pub = new URL('../public/', import.meta.url).pathname;
const rules = [];
for (const line of fs.readFileSync(path.join(pub, '_headers'), 'utf8').split('\n')) {
  if (/^\//.test(line)) rules.push(line.trim());
}
const match = (rule, p) => new RegExp(`^${rule.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`).test(p);
const files = fs.readdirSync(pub, { recursive: true }).filter((f) => fs.statSync(path.join(pub, f)).isFile()).map((f) => `/${f}`);

test('no file is under two cache rules: Cloudflare would join their values', () => {
  for (const f of files) assert.ok(rules.filter((r) => match(r, f)).length <= 1, `${f}: ${rules.filter((r) => match(r, f))}`);
});

test('pages themselves are never cached: a new deploy shows at once', () => {
  for (const p of ['/', '/lab/', '/lab/wechat-xiaowei/', '/404.html']) assert.deepEqual(rules.filter((r) => match(r, p)), [], p);
});

test('an address that does not exist lands on the homepage', () => {
  // The build writes 404.html as a copy of the homepage; one in public/ would be put back over it on the next build
  assert.ok(!files.includes('/404.html'));
  const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  assert.match(read('vite.config.ts'), /\bwrongAddress\(\),/);
  const rule = read('index.html').match(/if \(!(\/.+?\/)\.test\(location\.pathname\)\) history\.replaceState\(null, '', '\/'\)/);
  const home = new RegExp(rule[1].slice(1, -1));
  for (const p of ['/', '/index.html']) assert.ok(home.test(p), p);
  for (const p of ['/abc', '/lab/nope/', '/index.html/x', '/projects']) assert.ok(!home.test(p), p);
});
