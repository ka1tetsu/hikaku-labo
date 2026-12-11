import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { pageId, validViewEvent } from '../src/shared/outboundSchema.js';
import { yen, shortName } from '../scripts/generate-markets.mjs';

const content = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const structuredData = html => [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map(([, json]) => JSON.parse(json));
const updated = html => html.match(/更新 (\d{4}-\d{2}-\d{2})/)?.[1];
const EDITIONS = readdirSync(new URL('../data/markets/kankoju/', import.meta.url)).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).map(f => f.slice(0, -5));
const hub = content('markets/index.html');
const teaser = JSON.parse(content('data/markets/kankoju/teaser.json'));

test('markets hub and every issue are built, in the sitemap and measured', () => {
  assert.ok(EDITIONS.length >= 1);
  const pages = [['markets', 'markets/index.html', '/markets/'], ...EDITIONS.map(e => [`markets-kankoju-${e}`, `markets/kankoju/${e}/index.html`, `/markets/kankoju/${e}/`])];
  for (const [name, file, path] of pages) {
    assert.ok(content('vite.config.js').includes(`'${name}': fileURLToPath(new URL('./${file}'`), 'vite input ' + name);
    assert.ok(content('public/sitemap.xml').includes(`<loc>https://vivlica.com${path}</loc>`), 'sitemap ' + path);
    assert.ok(content(file).includes(`rel="canonical" href="https://vivlica.com${path}"`), 'canonical ' + path);
    assert.ok(pageId(path), 'page id ' + path);
    assert.equal(validViewEvent({ event: 'view', page: pageId(path) }), true);
  }
  for (const e of EDITIONS) assert.ok(hub.includes(`href="/markets/kankoju/${e}/"`), 'hub -> ' + e);
});

test('markets is reachable from the home page, footer and securities hub', () => {
  assert.ok(content('src/shared/SectionDirectory.jsx').includes('href="/markets/"'));
  assert.ok(content('src/shared/SiteFooter.jsx').includes('href="/markets/"'));
  assert.ok(content('src/securities/SecuritiesPage.jsx').includes("'/markets/'"));
});

for (const e of EDITIONS) {
  const html = content(`markets/kankoju/${e}/index.html`);
  const data = JSON.parse(content(`data/markets/kankoju/${e}.json`));

  test(`issue ${e}: every listed company and amount comes from the edition data`, () => {
    assert.equal([...html.matchAll(/<tr><td>[^<]+<br><small>/g)].length, data.signals.length);
    for (const s of data.signals) {
      assert.ok(html.includes(`<small>${s.code} / ${s.industry}</small>`), s.code);
      assert.ok(html.includes(yen(s.recent.amount)), s.code + ' amount');
    }
    assert.ok(html.includes(`データ基準日 ${data.asOf}`));
    assert.ok(html.includes('調達ポータル') && html.includes('国が作成したものではありません'), 'source attribution');
  });

  test(`issue ${e}: free edition only, no investment advice`, () => {
    assert.equal(data.newlyPublished, undefined, 'paid-only weekly award list must not be republished');
    assert.ok(html.includes('売買を勧めるものではなく'));
    assert.doesNotMatch(html, /買い時|おすすめ銘柄|上がる|注目銘柄|狙い目|必ず/);
    assert.doesNotMatch(html, /a8\.net|a8mat=/);
    assert.ok(html.includes('href="/signals"'), 'funnel to the paid edition');
  });

  test(`issue ${e}: Article structured data matches the visible page`, () => {
    const article = structuredData(html).find(item => item['@type'] === 'Article');
    assert.equal(article.headline, html.match(/<h1>([^<]+)<\/h1>/)[1]);
    assert.equal(article.description, html.match(/<meta name="description" content="([^"]+)">/)[1]);
    assert.equal(article.dateModified, updated(html));
    assert.equal(article.mainEntityOfPage, `https://vivlica.com/markets/kankoju/${e}/`);
  });
}

test('teaser of the paid edition shows no more than the free top 3', () => {
  assert.ok(teaser.top.length <= 3);
  assert.ok(Object.keys(teaser).every(k => ['edition', 'asOf', 'signalCount', 'top', 'note'].includes(k)));
});

test('yen formatting', () => {
  assert.equal(yen(669545360), '6億6,955万円');
  assert.equal(yen(282000000), '2億8,200万円');
  assert.equal(yen(7948773), '795万円');
  assert.equal(yen(100000000), '1億円');
  assert.equal(yen(114291000000), '1,142億9,100万円');
  assert.equal(yen(47000 * 1e8), '4兆7,000億円');
});

test('companies page: built, in the sitemap, measured and linked from the hub and issues', () => {
  const path = '/markets/kankoju/companies/';
  assert.ok(content('vite.config.js').includes("'markets-kankoju-companies': fileURLToPath(new URL('./markets/kankoju/companies/index.html'"));
  assert.ok(content('public/sitemap.xml').includes(`<loc>https://vivlica.com${path}</loc>`));
  const html = content('markets/kankoju/companies/index.html');
  assert.ok(html.includes(`rel="canonical" href="https://vivlica.com${path}"`));
  assert.equal(pageId(path), 'markets-kankoju-companies');
  assert.equal(validViewEvent({ event: 'view', page: pageId(path) }), true);
  assert.ok(hub.includes(`href="${path}"`));
  for (const e of EDITIONS) assert.ok(content(`markets/kankoju/${e}/index.html`).includes(`href="${path}"`), e);
});

test('companies page: every company and award comes from the data, no advice, no affiliate links', () => {
  const html = content('markets/kankoju/companies/index.html');
  const { companies } = JSON.parse(content('data/markets/kankoju/companies.json'));
  assert.equal([...html.matchAll(/<h3 id="c-/g)].length, companies.length);
  for (const c of companies) {
    assert.ok(html.includes(`<h3 id="c-${c.code}">${shortName(c.name)}（${c.code}）</h3>`), c.code);
    for (const a of c.awards) assert.ok(html.includes(`<td>${yen(a.amount)}</td>`), `${c.code} ${a.id}`);
  }
  assert.doesNotMatch(html.replace(/<[^>]+>/g, ''), /買い時|おすすめ銘柄|上がる|注目銘柄|狙い目|必ず/);
  assert.doesNotMatch(html, /a8\.net|px\.a8/);
  assert.ok(html.includes('href="/signals"'));
  const article = structuredData(html).find(d => d['@type'] === 'Article');
  assert.ok(article && html.includes(`<h1>${article.headline}</h1>`));
});

test('markets pages point to the API, and say only what the API offers', () => {
  for (const file of ['markets/index.html', 'markets/kankoju/companies/index.html', ...EDITIONS.map(e => `markets/kankoju/${e}/index.html`)]) {
    const html = content(file);
    assert.ok(html.includes('href="/docs/api"') && html.includes('href="/pricing"'), file);
    assert.ok(html.includes('月3,000リクエストまで無料'), file);
  }
  assert.ok(JSON.parse(content('integration/vividatabase.json')).pages.includes('/docs/api'));
  assert.ok(JSON.parse(content('integration/vividatabase.json')).pages.includes('/pricing'));
});
