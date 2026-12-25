import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { pageLastmod, addSitemapLastmod } from '../scripts/sitemap-lastmod.mjs';
import { INDEXNOW_KEY, indexNowPayload } from '../scripts/indexnow.mjs';

test('lastmod comes only from a date the page states', () => {
  assert.equal(pageLastmod('<script type="application/ld+json">{"dateModified":"2026-12-22"}</script> 更新 2026-11-01'), '2026-12-22');
  assert.equal(pageLastmod('<p class="meta">Vivlica編集ガイド / 更新 2026-11-04 /</p>'), '2026-11-04');
  assert.equal(pageLastmod('<h1>no date</h1>'), null);
});

test('sitemap lines get lastmod when the page states a date, and stay as they were otherwise', async () => {
  const xml = '<urlset>\n  <url><loc>https://vivlica.com/a/</loc></url>\n  <url><loc>https://vivlica.com/b/</loc></url>\n  <url><loc>https://vivlica.com/database</loc></url>\n</urlset>';
  const pages = { '/a/': '更新 2026-12-01', '/b/': '<h1>x</h1>' };
  const out = await addSitemapLastmod(xml, async path => { if (!(path in pages)) throw new Error('missing'); return pages[path]; });
  assert.match(out, /<loc>https:\/\/vivlica\.com\/a\/<\/loc><lastmod>2026-12-01<\/lastmod><\/url>/);
  assert.match(out, /<loc>https:\/\/vivlica\.com\/b\/<\/loc><\/url>/);
  assert.match(out, /<loc>https:\/\/vivlica\.com\/database<\/loc><\/url>/);
});

test('the IndexNow key file is published and matches the key in the script', () => {
  const file = new URL(`../public/${INDEXNOW_KEY}.txt`, import.meta.url);
  assert.ok(existsSync(file));
  assert.equal(readFileSync(file, 'utf8').trim(), INDEXNOW_KEY);
  assert.match(INDEXNOW_KEY, /^[0-9a-f]{32}$/);
});

test('IndexNow payload sends only vivlica.com URLs and points at the key file', () => {
  const p = indexNowPayload('<loc>https://vivlica.com/guides/</loc><loc>https://example.com/x/</loc>');
  assert.deepEqual(p.urlList, ['https://vivlica.com/guides/']);
  assert.equal(p.keyLocation, `https://vivlica.com/${INDEXNOW_KEY}.txt`);
});
