import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pageId, validViewEvent } from '../src/shared/outboundSchema.js';
import { HIKARI_SERVICES } from '../src/services/catalog.js';
import { HIKARI_DETAIL_PAGES } from '../src/services/pages.js';
import { PUBLIC_AFFILIATE_LINKS } from '../src/shared/publicAffiliateLinks.js';

const content = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
// Same pattern as scripts/verify-build.mjs, so every block here is also parsed there.
const structuredData = html => [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map(([, json]) => JSON.parse(json));
const updated = html => html.match(/更新 (\d{4}-\d{2}-\d{2})/)?.[1];
const html = content('guides/hikari-switch/index.html');
const yen = n => n.toLocaleString('ja-JP') + '円';
const service = id => HIKARI_SERVICES.find(s => s.id === id);

test('hikari-switch is built, listed in the sitemap and linked from the hikari comparison page', () => {
  assert.match(content('vite.config.js'), /'guide-hikari-switch': fileURLToPath\(new URL\('\.\/guides\/hikari-switch\/index\.html'/);
  assert.ok(content('public/sitemap.xml').includes('<loc>https://vivlica.com/guides/hikari-switch/</loc>'));
  assert.match(html, /rel="canonical" href="https:\/\/vivlica\.com\/guides\/hikari-switch\/"/);
  assert.ok(html.includes('href="/hikari/#selector"'), 'guide -> hikari comparison selector');
  assert.ok(content('src/services/ServicesPage.jsx').includes('/guides/hikari-switch/'), 'hikari page -> guide');
  assert.ok(content('guides/index.html').includes('href="/guides/hikari-switch/"'), 'guides index -> guide');
});

test('hikari-switch carries exactly one committed sponsored link for each target', () => {
  for (const id of ['nuro-hikari', 'au-hikari', 'docomo-hikari']) {
    assert.equal(html.split(PUBLIC_AFFILIATE_LINKS[id]).length - 1, 1, id);
    assert.ok(html.includes(`data-merchant="${id}"`), id);
    assert.ok(html.includes('data-placement="guide-hikari-switch"'), id);
  }
  assert.equal((html.match(/https:\/\/px\.a8\.net\//g) || []).length, 3);
  assert.equal((html.match(/rel="sponsored noopener"/g) || []).length, 3);
});

test('hikari-switch has its own page ID so views are measured', () => {
  assert.equal(pageId('/guides/hikari-switch/'), 'guide-hikari-switch');
  assert.equal(validViewEvent({ event: 'view', page: 'guide-hikari-switch' }), true);
});

test('hikari-switch has Article structured data that matches the visible page', () => {
  const data = structuredData(html);
  assert.ok(data.some(item => item['@type'] === 'BreadcrumbList'));
  const article = data.find(item => item['@type'] === 'Article');
  assert.ok(article);
  assert.equal(article['@context'], 'https://schema.org');
  assert.equal(article.headline, html.match(/<h1>([^<]+)<\/h1>/)[1]);
  assert.equal(article.description, html.match(/<meta name="description" content="([^"]+)">/)[1]);
  assert.equal(article.inLanguage, 'ja');
  assert.equal(article.mainEntityOfPage, 'https://vivlica.com/guides/hikari-switch/');
  assert.match(article.dateModified, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(article.dateModified, updated(html));
  assert.equal(article.publisher?.name, 'Vivlica');
});

test('hikari-switch carries PR disclosure in the first view', () => {
  assert.ok(html.includes('PR（広告を含みます）'));
  assert.ok(html.indexOf('PR（広告を含みます）') < html.indexOf('<article>'), 'PR disclosure precedes the article body');
});

test('hikari-switch links only to detail pages that exist', () => {
  const linked = [...html.matchAll(/href="\/hikari\/([a-z0-9-]+)\/"/g)].map(m => m[1]);
  assert.ok(linked.length > 0);
  for (const id of linked) {
    assert.ok(HIKARI_DETAIL_PAGES.some(p => p.id === id), 'linked detail page exists: ' + id);
  }
  // The funnel targets are all linked.
  for (const id of ['nuro-hikari', 'au-hikari', 'docomo-hikari', 'gmo-hikari']) {
    assert.ok(linked.includes(id), 'funnel detail linked: ' + id);
  }
  assert.ok(html.includes('href="/guides/hikari-guide/"'), 'guide -> hikari-guide');
  assert.ok(html.includes('href="/guides/hikari-single-guide/"'), 'guide -> hikari-single-guide');
  assert.ok(html.includes('href="/guides/hikari-compare/"'), 'guide -> hikari-compare');
  assert.ok(html.includes('href="/hikari/"'), 'guide -> hikari list');
});

test('hikari-switch prices come from the checked hikari catalog, nothing invented', () => {
  // House prices quoted in the guide must equal the catalog values.
  for (const id of ['nuro-hikari', 'au-hikari', 'docomo-hikari', 'gmo-hikari']) {
    assert.ok(html.includes(yen(service(id).house)), id + ' house price');
  }
  // NURO breakdown (base + gateway) comes from the catalog facts.
  assert.ok(service('nuro-hikari').facts.join('').includes('月額基本料金5,170円'));
  assert.ok(html.includes('月額基本料金5,170円') && html.includes('ホームゲートウェイ料金550円'));
  assert.ok(service('nuro-hikari').facts.join('').includes('基本料金4,180円'));
  assert.ok(html.includes('基本料金4,180円'));
  // au's announced 2027-01 revision is in the catalog cautions and in the guide.
  assert.ok(service('au-hikari').cautions.join('').includes('5,940円') && html.includes('5,940円'));
  assert.ok(html.includes('月額330円の値上げ'));
  // Docomo mansion price comes from the catalog.
  assert.ok(html.includes(yen(service('docomo-hikari').mansion)), 'docomo mansion price');
  // GMO mansion price and the no-contract fact come from the catalog.
  assert.ok(html.includes(yen(service('gmo-hikari').mansion)), 'gmo mansion price');
  assert.ok(service('gmo-hikari').facts.join('').includes('契約期間の縛り・解約違約金なし'));
  assert.ok(html.includes('契約期間の縛り・解約違約金なし'));
  assert.ok(service('gmo-hikari').cautions.join('').includes('契約事務手数料3,300円'));
  assert.ok(html.includes('契約事務手数料3,300円'));
  // No measured speeds or cashback amounts (not in the catalog) are asserted.
  assert.doesNotMatch(html, /Gbps|実質無料/);
});

test('no banned definitive wording appears in the hikari-switch guide', () => {
  for (const banned of ['最安', 'おすすめ', '必ず', 'イチオシ', '一番お得', 'No.1']) {
    assert.ok(!html.includes(banned), 'banned wording found: ' + banned);
  }
});
