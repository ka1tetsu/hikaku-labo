import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { pageId, validViewEvent } from '../src/shared/outboundSchema.js';

const content = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
// Same pattern as scripts/verify-build.mjs, so every block here is also parsed there.
const structuredData = html => [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map(([, json]) => JSON.parse(json));
const updated = html => html.match(/更新 (\d{4}-\d{2}-\d{2})/)?.[1];
const html = content('guides/index.html');

const GUIDE_PATHS = readdirSync(new URL('../guides/', import.meta.url), { withFileTypes: true })
  .filter(entry => entry.isDirectory()).map(entry => `/guides/${entry.name}/`);

test('guides index is built, listed in the sitemap and linked from the footer', () => {
  assert.match(content('vite.config.js'), /'guide-index': fileURLToPath\(new URL\('\.\/guides\/index\.html'/);
  assert.ok(content('public/sitemap.xml').includes('<loc>https://vivlica.com/guides/</loc>'));
  assert.match(html, /rel="canonical" href="https:\/\/vivlica\.com\/guides\/"/);
  assert.ok(content('src/shared/SiteFooter.jsx').includes('/guides/'), 'site footer -> guides index');
  assert.doesNotMatch(html, /a8\.net|a8mat=/, 'index page itself carries no affiliate link');
});

test('guides index links to every published guide', () => {
  assert.ok(GUIDE_PATHS.length >= 16, 'expected at least 16 guide directories, got ' + GUIDE_PATHS.length);
  for (const path of GUIDE_PATHS) {
    assert.ok(html.includes(`href="${path}"`), 'index must link to ' + path);
  }
  assert.ok(html.includes('href="/securities/"'), 'index -> securities hub');
  assert.ok(html.includes('href="/life/"'), 'index -> life hub');
});

test('every static guide footer links back to the guides index', () => {
  // Static guides carry their own hardcoded footer (they do not use SiteFooter.jsx),
  // so the index link must be present in each guide file, including the index itself.
  for (const path of GUIDE_PATHS) {
    const guideHtml = content(`guides/${path.slice('/guides/'.length, -1)}/index.html`);
    assert.ok(guideHtml.includes('<a href="/guides/">選び方ガイド一覧</a>'), path + ' footer must link to the guides index');
  }
  assert.ok(html.includes('<a href="/guides/">選び方ガイド一覧</a>'), 'index footer must link to itself');
});

test('guides index has its own page ID so views are measured', () => {
  assert.equal(pageId('/guides/'), 'guide-index');
  assert.equal(validViewEvent({ event: 'view', page: 'guide-index' }), true);
});

test('guides index has CollectionPage structured data that matches the visible page', () => {
  const data = structuredData(html);
  assert.ok(data.some(item => item['@type'] === 'BreadcrumbList'));
  const page = data.find(item => item['@type'] === 'CollectionPage');
  assert.ok(page);
  assert.equal(page['@context'], 'https://schema.org');
  assert.equal(page.name, html.match(/<h1>([^<]+)<\/h1>/)[1]);
  assert.equal(page.description, html.match(/<meta name="description" content="([^"]+)">/)[1]);
  assert.equal(page.inLanguage, 'ja');
  assert.equal(page.mainEntityOfPage, 'https://vivlica.com/guides/');
  assert.match(page.dateModified, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(page.dateModified, updated(html));
  assert.equal(page.publisher?.name, 'Vivlica');
});

test('guides index makes no ranking or cheapest claim', () => {
  assert.doesNotMatch(html, /最安|おすすめ|1位|No\.1/, 'no ranking language on the index');
  for (const banned of ['儲かる', '負けない', '稼げる', '必ず']) {
    assert.ok(!html.includes(banned), 'banned wording found: ' + banned);
  }
});

test('guides index description states the actual number of guides', () => {
  const count = Number(html.match(/<meta name="description" content="Vivlicaの選び方ガイド(\d+)本の一覧/)?.[1]);
  assert.equal(count, GUIDE_PATHS.length, 'update the count in guides/index.html when adding a guide');
});
