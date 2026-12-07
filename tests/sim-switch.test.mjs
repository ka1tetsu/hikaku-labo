import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pageId, validViewEvent } from '../src/shared/outboundSchema.js';
import { SIM_SERVICES } from '../src/services/catalog.js';
import { SIM_DETAIL_PAGES } from '../src/services/pages.js';
import { PUBLIC_AFFILIATE_LINKS } from '../src/shared/publicAffiliateLinks.js';

const content = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
// Same pattern as scripts/verify-build.mjs, so every block here is also parsed there.
const structuredData = html => [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map(([, json]) => JSON.parse(json));
const updated = html => html.match(/更新 (\d{4}-\d{2}-\d{2})/)?.[1];
const html = content('guides/sim-switch/index.html');
const yen = n => n.toLocaleString('ja-JP') + '円';
const service = id => SIM_SERVICES.find(s => s.id === id);

test('sim-switch is built, listed in the sitemap and linked from the sim comparison page', () => {
  assert.match(content('vite.config.js'), /'guide-sim-switch': fileURLToPath\(new URL\('\.\/guides\/sim-switch\/index\.html'/);
  assert.ok(content('public/sitemap.xml').includes('<loc>https://vivlica.com/guides/sim-switch/</loc>'));
  assert.match(html, /rel="canonical" href="https:\/\/vivlica\.com\/guides\/sim-switch\/"/);
  assert.ok(html.includes('href="/sim/#selector"'), 'guide -> sim comparison selector');
  assert.ok(content('src/services/ServicesPage.jsx').includes('/guides/sim-switch/'), 'sim page -> guide');
  assert.ok(content('guides/index.html').includes('href="/guides/sim-switch/"'), 'guides index -> guide');
});

test('sim-switch carries exactly one committed sponsored link for rakuten-mobile', () => {
  assert.equal(html.split(PUBLIC_AFFILIATE_LINKS['rakuten-mobile']).length - 1, 1, 'rakuten-mobile');
  assert.ok(html.includes('data-merchant="rakuten-mobile"'), 'rakuten-mobile');
  assert.ok(html.includes('data-placement="guide-sim-switch"'), 'rakuten-mobile');
  assert.equal((html.match(/https:\/\/hb\.afl\.rakuten\.co\.jp\//g) || []).length, 1);
  assert.equal((html.match(/rel="sponsored noopener"/g) || []).length, 1);
});

test('sim-switch has its own page ID so views are measured', () => {
  assert.equal(pageId('/guides/sim-switch/'), 'guide-sim-switch');
  assert.equal(validViewEvent({ event: 'view', page: 'guide-sim-switch' }), true);
});

test('sim-switch has Article structured data that matches the visible page', () => {
  const data = structuredData(html);
  assert.ok(data.some(item => item['@type'] === 'BreadcrumbList'));
  const article = data.find(item => item['@type'] === 'Article');
  assert.ok(article);
  assert.equal(article['@context'], 'https://schema.org');
  assert.equal(article.headline, html.match(/<h1>([^<]+)<\/h1>/)[1]);
  assert.equal(article.description, html.match(/<meta name="description" content="([^"]+)">/)[1]);
  assert.equal(article.inLanguage, 'ja');
  assert.equal(article.mainEntityOfPage, 'https://vivlica.com/guides/sim-switch/');
  assert.match(article.dateModified, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(article.dateModified, updated(html));
  assert.equal(article.publisher?.name, 'Vivlica');
});

test('sim-switch carries PR disclosure in the first view', () => {
  assert.ok(html.includes('PR（広告を含みます）'));
  assert.ok(html.indexOf('PR（広告を含みます）') < html.indexOf('<article>'), 'PR disclosure precedes the article body');
});

test('sim-switch links only to detail pages that exist', () => {
  const linked = [...html.matchAll(/href="\/sim\/([a-z0-9-]+)\/"/g)].map(m => m[1]);
  assert.ok(linked.length > 0);
  for (const id of linked) {
    assert.ok(SIM_DETAIL_PAGES.some(p => p.id === id), 'linked detail page exists: ' + id);
  }
  // The funnel targets are all linked.
  for (const id of ['rakuten-mobile', 'ahamo', 'povo', 'linemo', 'mineo', 'iijmio', 'uq-mobile', 'ymobile', 'nihontsushin']) {
    assert.ok(linked.includes(id), 'funnel detail linked: ' + id);
  }
  assert.ok(html.includes('href="/guides/sim-guide/"'), 'guide -> sim-guide');
  assert.ok(html.includes('href="/guides/hikari-switch/"'), 'guide -> hikari-switch');
  assert.ok(html.includes('href="/sim/"') || html.includes('href="/sim/#selector"'), 'guide -> sim list');
});

test('sim-switch prices come from the checked sim catalog, nothing invented', () => {
  // First-tier prices quoted in the guide must equal the catalog values.
  for (const id of ['rakuten-mobile', 'ahamo', 'povo', 'linemo', 'mineo', 'iijmio', 'uq-mobile', 'ymobile', 'nihontsushin']) {
    assert.ok(html.includes(yen(service(id).plans[0].price)), id + ' first-tier price');
  }
  // Rakuten's three-stage plan comes from the catalog summary.
  assert.ok(service('rakuten-mobile').summary.includes('使った分だけの3段階'));
  assert.ok(html.includes('使った分だけの3段階') && html.includes('データ無制限'));
  // ahamo's staged plan and free-call fact come from the catalog facts.
  assert.ok(service('ahamo').facts.join('').includes('5分以内の国内通話無料'));
  assert.ok(html.includes('5分以内の国内通話無料'));
  assert.ok(service('ahamo').facts.join('').includes('40GB・60GB・120GBの3段階で自動切替'));
  assert.ok(html.includes('40GB・60GB・120GBの3段階で自動切替'));
  assert.ok(html.includes(yen(service('ahamo').plans[1].price)) && html.includes(yen(service('ahamo').plans[2].price)));
  // povo's zero base fee comes from the catalog facts.
  assert.ok(service('povo').facts.join('').includes('基本料0円'));
  assert.ok(html.includes('基本料0円'));
  // IIJmio's no-cancellation-fee fact comes from the catalog facts.
  assert.ok(service('iijmio').facts.join('').includes('契約解除料・MNP転出料なし'));
  assert.ok(html.includes('契約解除料・MNP転出料なし'));
  // Nihon Tsushin's eSIM start time comes from the catalog facts.
  assert.ok(service('nihontsushin').facts.join('').includes('eSIMは最短20分で利用開始'));
  assert.ok(html.includes('eSIMは最短20分で利用開始'));
  // UQ / Y!mobile set-discount facts come from the catalog facts.
  assert.ok(service('uq-mobile').facts.join('').includes('自宅セット割'));
  assert.ok(html.includes('自宅セット割'));
  assert.ok(service('ymobile').facts.join('').includes('おうち割光セット（A）1,650円引き'));
  assert.ok(html.includes('おうち割光セット（A）1,650円引き'));
  // No measured speeds or cashback amounts (not in the catalog) are asserted.
  assert.doesNotMatch(html, /Gbps|実質無料/);
});

test('no banned definitive wording appears in the sim-switch guide', () => {
  for (const banned of ['最安', 'おすすめ', '必ず', 'イチオシ', '一番お得', 'No.1']) {
    assert.ok(!html.includes(banned), 'banned wording found: ' + banned);
  }
});
