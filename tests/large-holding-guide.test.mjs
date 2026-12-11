import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pageId, validViewEvent } from '../src/shared/outboundSchema.js';

const content = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const structuredData = html => [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map(([, json]) => JSON.parse(json));
const html = content('guides/large-holding/index.html');
const text = html.replace(/<[^>]+>/g, '');

test('large-holding guide is built, in the sitemap, measured and linked', () => {
  assert.match(content('vite.config.js'), /'guide-large-holding': fileURLToPath\(new URL\('\.\/guides\/large-holding\/index\.html'/);
  assert.ok(content('public/sitemap.xml').includes('<loc>https://vivlica.com/guides/large-holding/</loc>'));
  assert.ok(html.includes('rel="canonical" href="https://vivlica.com/guides/large-holding/"'));
  assert.equal(pageId('/guides/large-holding/'), 'guide-large-holding');
  assert.equal(validViewEvent({ event: 'view', page: 'guide-large-holding' }), true);
  assert.ok(content('guides/index.html').includes('href="/guides/large-holding/"'));
  assert.ok(content('src/securities/SecuritiesPage.jsx').includes("'/guides/large-holding/'"));
  assert.ok(content('markets/index.html').includes('href="/guides/large-holding/"'));
});

test('large-holding guide states the FSA rules it cites', () => {
  for (const fact of ['5%を超えた日から5営業日以内', '1%以上増減', '2007年4月', '2026年5月1日', '第2・第4月曜日', '最近60日間の取得又は処分の状況']) {
    assert.ok(text.includes(fact), fact);
  }
  for (const src of ['https://www.fsa.go.jp/common/shinsei/tairyohoyu/summary/index.html', 'https://www.fsa.go.jp/common/shinsei/tairyohoyu/index.html']) {
    assert.ok(html.includes(`href="${src}"`), src);
  }
});

test('large-holding guide: Article data matches the page, no solicitation, no affiliate links', () => {
  const article = structuredData(html).find(d => d['@type'] === 'Article');
  assert.equal(article.headline, html.match(/<h1>([^<]+)<\/h1>/)[1]);
  assert.equal(article.description, html.match(/<meta name="description" content="([^"]+)">/)[1]);
  assert.equal(article.dateModified, html.match(/更新 (\d{4}-\d{2}-\d{2})/)[1]);
  for (const banned of ['儲かる', '必ず', 'おすすめ', '買うべき', '買い時', '注目銘柄', '狙い目', '上がる']) assert.ok(!text.includes(banned), banned);
  assert.doesNotMatch(html, /a8\.net|a8mat=/);
  assert.ok(text.includes('個人の保有者は含みません'));
});
