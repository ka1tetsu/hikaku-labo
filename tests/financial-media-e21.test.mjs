import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pageId, validOutboundEvent, validViewEvent } from '../src/shared/outboundSchema.js';
import { PUBLIC_AFFILIATE_LINKS } from '../src/shared/publicAffiliateLinks.js';

const content = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const structuredData = html => [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map(([, json]) => JSON.parse(json));
const updated = html => html.match(/更新 (\d{4}-\d{2}-\d{2})/)?.[1];

// slug -> sponsored merchants (1-2 each, context-matched)
const GUIDES = {
  'fx-tax': ['dmm-fx'],
  'nisa-growth': ['dmm-kabu', 'matsui'],
  'cfd-guide': ['dmm-cfd'],
  'securities-fees': ['dmm-kabu', 'matsui'],
  'fx-spread': ['dmm-fx'],
  'fx-beginner': ['dmm-fx'],
  'stock-beginner': ['dmm-kabu', 'matsui'],
  'nisa-howto': ['dmm-kabu', 'matsui'],
  'dividend-tax': ['dmm-kabu', 'matsui'],
  'securities-campaign': ['dmm-fx', 'dmm-kabu'],
};
const LEVERAGE_GUIDES = ['fx-tax', 'cfd-guide', 'fx-spread', 'fx-beginner'];
const BANNED = ['儲かる', '負けない', '稼げる', '必ず', '元本保証', 'おすすめ', '買うべき', '勝てる', '最安'];

for (const [slug, merchants] of Object.entries(GUIDES)) {
  test(`guide ${slug} is built, in sitemap, measured, and carries PR + risk disclosure`, () => {
    const html = content(`guides/${slug}/index.html`);
    assert.match(content('vite.config.js'), new RegExp(`'guide-${slug}': fileURLToPath\\(new URL\\('\\./guides/${slug}/index\\.html'`));
    assert.ok(content('public/sitemap.xml').includes(`<loc>https://vivlica.com/guides/${slug}/</loc>`));
    assert.match(html, new RegExp(`rel="canonical" href="https://vivlica\\.com/guides/${slug}/"`));
    assert.equal(pageId(`/guides/${slug}/`), `guide-${slug}`);
    assert.equal(validViewEvent({ event: 'view', page: `guide-${slug}` }), true);
    // PR disclosure precedes the article body, same position as existing securities guides
    assert.ok(html.includes('PR（広告を含みます）'));
    assert.ok(html.indexOf('PR（広告を含みます）') < html.indexOf('<article>'), 'PR disclosure precedes the article body');
    assert.ok(html.includes('保証された商品ではありません'));
    if (LEVERAGE_GUIDES.includes(slug)) {
      assert.ok(html.includes('元本を上回る損失'), 'leverage loss warning');
    } else {
      assert.ok(html.includes('元本割れ'), 'principal-loss warning');
    }
    assert.ok(html.includes('href="/securities/"'), 'guide -> securities hub');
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

  test(`guide ${slug} sponsored links are the issued A8 URLs with tracking placement`, () => {
    const html = content(`guides/${slug}/index.html`);
    const sponsored = [...html.matchAll(/<a class="cta" href="([^"]+)" target="_blank" rel="sponsored noopener" data-track="outbound" data-section="securities" data-merchant="([^"]+)" data-placement="([^"]+)" data-sponsored="true">([^<]+)<\/a>/g)];
    assert.equal(sponsored.length, merchants.length, slug + ' sponsored count');
    assert.deepEqual(sponsored.map(([, , merchant]) => merchant), merchants);
    for (const [, href, merchant, placement, label] of sponsored) {
      assert.equal(href, PUBLIC_AFFILIATE_LINKS[merchant], merchant + ' issued URL verbatim');
      assert.equal(placement, `guide-${slug}`);
      assert.ok(label.includes('（PR）'), 'PR label on sponsored link');
      assert.equal(validOutboundEvent({ event: 'outbound', section: 'securities', merchant, sponsored: true, placement }), true);
    }
    // No other affiliate URLs sneak in
    assert.equal((html.match(/px\.a8\.net/g) || []).length, merchants.length);
  });
}

test('tax guides carry the consult-a-professional note and only institutional facts', () => {
  for (const slug of ['fx-tax', 'dividend-tax']) {
    const html = content(`guides/${slug}/index.html`);
    assert.ok(html.includes('詳しくは税理士・税務署へ'), slug);
    assert.ok(html.includes('20.315%'), slug + ' statutory rate');
  }
  const fxTax = content('guides/fx-tax/index.html');
  assert.ok(fxTax.includes('申告分離課税') && fxTax.includes('損益通算') && fxTax.includes('翌年以後3年間'));
  const dividend = content('guides/dividend-tax/index.html');
  assert.ok(dividend.includes('確定申告不要制度') && dividend.includes('配当控除'));
});

test('nisa-growth states the statutory frame amounts and nothing about specific products', () => {
  const html = content('guides/nisa-growth/index.html');
  for (const fact of ['120万円', '240万円', '360万円', '1,800万円', '1,200万円', '無期限']) {
    assert.ok(html.includes(fact), fact);
  }
});

test('securities-campaign lists no campaign amounts (unverifiable figures stay out)', () => {
  const html = content('guides/securities-campaign/index.html');
  assert.doesNotMatch(html, /\d[\d,]*円/, 'no yen amounts in the campaign guide');
  assert.doesNotMatch(html, /万円/, 'no man-yen amounts in the campaign guide');
  for (const point of ['対象', '達成条件', '申込期限', '達成期限', '受取']) {
    assert.ok(html.includes(point), point);
  }
});

test('securities hub is a media hub: categories, all guides, data links, mid/end CTAs', () => {
  const page = content('src/securities/SecuritiesPage.jsx');
  for (const category of ['株式口座', 'FX口座', 'CFD', 'NISA・税制', 'データで調べる']) {
    assert.ok(page.includes(`title: '${category}'`), category);
  }
  for (const slug of [...Object.keys(GUIDES), 'fx-guide', 'nisa-guide', 'stock-guide']) {
    assert.ok(page.includes(`/guides/${slug}/`), 'hub -> ' + slug);
  }
  for (const href of ['/rankings', '/screener', '/database', '/guides/database-free/']) {
    assert.ok(page.includes(`'${href}'`), 'hub data link ' + href);
  }
  // CTA density: card CTA plus mid and end blocks covering all four programs
  assert.ok(page.includes('placement="securities-hub-mid"'));
  assert.ok(page.includes('placement="securities-hub-end"'));
  assert.ok(page.includes("getServices('stocks')") && page.includes("getServices('fxcfd')"));
  for (const placement of ['securities-hub-mid', 'securities-hub-end']) {
    for (const merchant of ['dmm-fx', 'dmm-kabu', 'dmm-cfd', 'matsui']) {
      assert.equal(validOutboundEvent({ event: 'outbound', section: 'securities', merchant, sponsored: true, placement }), true);
    }
  }
  // PR disclosure still precedes everything, risk text sits inside the CTA blocks
  assert.ok(page.indexOf('PR（広告を含みます）') < page.indexOf('<MediaCategories />'));
  assert.ok(page.includes('推奨は行いません'), 'no-recommendation statement');
  for (const banned of ['儲かる', '負けない', '稼げる', '元本保証', 'おすすめ', '買うべき', '勝てる']) {
    assert.ok(!page.includes(banned), 'banned wording found: ' + banned);
  }
});

test('guides index and existing securities guides cross-link the new guides', () => {
  const index = content('guides/index.html');
  for (const slug of Object.keys(GUIDES)) {
    assert.ok(index.includes(`href="/guides/${slug}/"`), 'index -> ' + slug);
  }
  assert.match(index, /\d+本の一覧/, 'guide count stated (equality with the directory count is in guides-index.test.mjs)');
  const cross = {
    'fx-guide': ['fx-beginner', 'fx-spread', 'fx-tax', 'cfd-guide'],
    'nisa-guide': ['nisa-growth', 'nisa-howto', 'securities-fees'],
    'stock-guide': ['stock-beginner', 'securities-fees', 'dividend-tax', 'nisa-growth'],
  };
  for (const [slug, targets] of Object.entries(cross)) {
    const html = content(`guides/${slug}/index.html`);
    for (const target of targets) {
      assert.ok(html.includes(`href="/guides/${target}/"`), `${slug} -> ${target}`);
    }
    assert.ok(html.includes('href="/securities/"'), slug + ' -> hub');
  }
});
