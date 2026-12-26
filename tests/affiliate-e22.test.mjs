import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pageId, validOutboundEvent, validViewEvent } from '../src/shared/outboundSchema.js';
import { PUBLIC_AFFILIATE_LINKS } from '../src/shared/publicAffiliateLinks.js';
import { SERVICES as SECURITIES_SERVICES } from '../src/securities/catalog.js';

const content = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const structuredData = html => [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map(([, json]) => JSON.parse(json));
const updated = html => html.match(/更新 (\d{4}-\d{2}-\d{2})/)?.[1];

// slug -> [section, sponsored merchants]
const GUIDES = {
  'tax-return-securities': ['securities', ['dmm-kabu', 'dmm-fx']],
  'nisa-year-end': ['securities', ['dmm-kabu', 'matsui']],
  'sim-campaign': ['life', ['rakuten-mobile']],
  'card-campaign': ['life', ['rakuten-card']],
  'fx-deposit': ['securities', ['dmm-fx']],
  'stock-tax-loss': ['securities', ['dmm-kabu', 'matsui']],
};
const LEVERAGE_GUIDES = ['tax-return-securities', 'fx-deposit'];
const BANNED = ['儲かる', '負けない', '稼げる', '必ず', '元本保証', 'おすすめ', '買うべき', '勝てる', '最安'];

for (const [slug, [section, merchants]] of Object.entries(GUIDES)) {
  test(`guide ${slug} is built, in sitemap, measured, and carries PR + risk disclosure`, () => {
    const html = content(`guides/${slug}/index.html`);
    assert.match(content('vite.config.js'), new RegExp(`'guide-${slug}': fileURLToPath\\(new URL\\('\\./guides/${slug}/index\\.html'`));
    assert.ok(content('public/sitemap.xml').includes(`<loc>https://vivlica.com/guides/${slug}/</loc>`));
    assert.match(html, new RegExp(`rel="canonical" href="https://vivlica\\.com/guides/${slug}/"`));
    assert.equal(pageId(`/guides/${slug}/`), `guide-${slug}`);
    assert.equal(validViewEvent({ event: 'view', page: `guide-${slug}` }), true);
    assert.ok(html.includes('PR（広告を含みます）'));
    assert.ok(html.indexOf('PR（広告を含みます）') < html.indexOf('<article>'), 'PR disclosure precedes the article body');
    assert.ok(html.includes('保証された商品ではありません') || html.includes('変更・終了することがあります'));
    if (LEVERAGE_GUIDES.includes(slug)) {
      assert.ok(html.includes('元本を上回る損失'), 'leverage loss warning');
    }
    if (section === 'securities') {
      assert.ok(html.includes('href="/securities/"'), 'guide -> securities hub');
      assert.ok(html.includes('元本割れ') || html.includes('元本を上回る損失'), 'principal-loss warning');
    }
    assert.ok(html.includes('<a href="/guides/">選び方ガイド一覧</a>'), 'footer -> guides index');
    for (const banned of BANNED) {
      assert.ok(!html.includes(banned), 'banned wording found: ' + banned);
    }
  });

  test(`guide ${slug} has Article structured data matching the visible page`, () => {
    const html = content(`guides/${slug}/index.html`);
    const data = structuredData(html);
    assert.ok(data.some(item => item['@type'] === 'BreadcrumbList'));
    const article = data.find(item => item['@type'] === 'Article');
    assert.ok(article);
    assert.equal(article.headline, html.match(/<h1>([^<]+)<\/h1>/)[1]);
    assert.equal(article.description, html.match(/<meta name="description" content="([^"]+)">/)[1]);
    assert.equal(article.inLanguage, 'ja');
    assert.equal(article.mainEntityOfPage, `https://vivlica.com/guides/${slug}/`);
    assert.equal(article.dateModified, updated(html));
    assert.equal(article.publisher?.name, 'Vivlica');
  });

  test(`guide ${slug} sponsored links are the issued URLs with tracking placement`, () => {
    const html = content(`guides/${slug}/index.html`);
    const sponsored = [...html.matchAll(/<a class="cta" href="([^"]+)" target="_blank" rel="sponsored noopener" data-track="outbound" data-section="([^"]+)" data-merchant="([^"]+)" data-placement="([^"]+)" data-sponsored="true">([^<]+)<\/a>/g)];
    assert.equal(sponsored.length, merchants.length, slug + ' sponsored count');
    assert.deepEqual(sponsored.map(([, , , merchant]) => merchant), merchants);
    for (const [, href, linkSection, merchant, placement, label] of sponsored) {
      assert.equal(href, PUBLIC_AFFILIATE_LINKS[merchant], merchant + ' issued URL verbatim');
      assert.equal(linkSection, section);
      assert.equal(placement, `guide-${slug}`);
      assert.ok(label.includes('（PR）'), 'PR label on sponsored link');
      assert.equal(validOutboundEvent({ event: 'outbound', section, merchant, sponsored: true, placement }), true);
    }
  });
}

test('campaign guides list no campaign amounts (unverifiable figures stay out)', () => {
  for (const slug of ['sim-campaign', 'card-campaign']) {
    const html = content(`guides/${slug}/index.html`);
    assert.doesNotMatch(html, /\d[\d,]*円/, slug + ': no yen amounts');
    assert.doesNotMatch(html, /万円/, slug + ': no man-yen amounts');
    for (const point of ['対象', '達成条件', '期限', '受取']) {
      assert.ok(html.includes(point), slug + ' ' + point);
    }
  }
});

test('tax guides carry the consult-a-professional note and only institutional facts', () => {
  for (const slug of ['tax-return-securities', 'stock-tax-loss']) {
    const html = content(`guides/${slug}/index.html`);
    assert.ok(html.includes('税理士・税務署へ'), slug);
  }
  const loss = content('guides/stock-tax-loss/index.html');
  assert.ok(loss.includes('翌年以後3年間') && loss.includes('NISA口座の損失'));
  const nisa = content('guides/nisa-year-end/index.html');
  for (const fact of ['120万円', '240万円', '360万円', '1,800万円', '1,200万円', '繰り越せません']) {
    assert.ok(nisa.includes(fact), fact);
  }
});

test('securities detail pages exist for all four programs with three CTAs each', () => {
  const ssr = content('src/ssr.jsx');
  const statics = content('src/services/StaticPages.jsx');
  const hub = content('src/securities/SecuritiesPage.jsx');
  assert.ok(ssr.includes('SecuritiesServicePage'), 'detail pages registered in prerender list');
  for (const placement of ['securities-detail', 'securities-detail-mid', 'securities-detail-bottom']) {
    assert.ok(statics.includes(`placement="${placement}"`), placement);
    for (const service of SECURITIES_SERVICES) {
      assert.equal(validOutboundEvent({ event: 'outbound', section: 'securities', merchant: service.id, sponsored: true, placement }), true);
    }
  }
  for (const service of SECURITIES_SERVICES) {
    assert.equal(pageId(`/securities/${service.id}/`), `securities-service-${service.id}`);
    assert.equal(validViewEvent({ event: 'view', page: `securities-service-${service.id}` }), true);
  }
  assert.ok(hub.includes('href={`/securities/${service.id}/`}'), 'hub cards link to detail pages');
  // PR disclosure and risk text are part of the detail template
  assert.ok(statics.includes('PR（広告を含みます）：このページのリンクの一部は広告リンクです'));
  assert.ok(statics.includes('元本や収益が保証された商品ではありません'));
  for (const banned of ['儲かる', '負けない', '稼げる', '元本保証', '買うべき', '勝てる']) {
    assert.ok(!statics.includes(banned), 'banned wording found: ' + banned);
  }
});

test('guides index, hubs and existing guides cross-link the new guides', () => {
  const index = content('guides/index.html');
  for (const slug of Object.keys(GUIDES)) {
    assert.ok(index.includes(`href="/guides/${slug}/"`), 'index -> ' + slug);
  }
  assert.match(index, /\d+本の一覧/);
  const hub = content('src/securities/SecuritiesPage.jsx');
  for (const slug of ['tax-return-securities', 'nisa-year-end', 'fx-deposit', 'stock-tax-loss']) {
    assert.ok(hub.includes(`/guides/${slug}/`), 'securities hub -> ' + slug);
  }
  const services = content('src/services/ServicesPage.jsx');
  assert.ok(services.includes('/guides/sim-campaign/'), 'sim hub -> sim-campaign');
  assert.ok(services.includes('/guides/card-campaign/'), 'card hub -> card-campaign');
  const cross = {
    'fx-guide': ['fx-deposit', '/securities/dmm-fx/'],
    'nisa-guide': ['nisa-year-end'],
    'stock-guide': ['stock-tax-loss', 'tax-return-securities'],
    'sim-switch': ['sim-campaign'],
    'card-guide': ['card-campaign'],
    'cfd-guide': ['/securities/dmm-cfd/'],
  };
  for (const [slug, targets] of Object.entries(cross)) {
    const html = content(`guides/${slug}/index.html`);
    for (const target of targets) {
      const href = target.startsWith('/') ? target : `/guides/${target}/`;
      assert.ok(html.includes(`href="${href}"`), `${slug} -> ${target}`);
    }
  }
});
