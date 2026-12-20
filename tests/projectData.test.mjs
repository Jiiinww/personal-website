import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PROJECT_DATA, getStarBadgeUrl, withStars } from '../components/projectData.ts';

test('projects are numbered in order and every cover is there', () => {
  assert.deepEqual(PROJECT_DATA.map((p) => p.number), PROJECT_DATA.map((_, i) => String(i + 1).padStart(2, '0')));
  for (const p of PROJECT_DATA) if (p.imageUrl) assert.ok(fs.existsSync(new URL(`../public${p.imageUrl}`, import.meta.url)), p.imageUrl);
});

test('withStars adds the GitHub star badge', () => {
  const p = withStars({ number: '01', name: 'x', description: '', tech: '', link: '', githubRepo: 'owner/name' });
  assert.equal(p.starBadgeUrl, getStarBadgeUrl('owner/name'));
});
