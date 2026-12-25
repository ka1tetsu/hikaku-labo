import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pageId, validOutboundEvent, validViewEvent } from '../src/shared/outboundSchema.js';
import { PUBLIC_AFFILIATE_LINKS } from '../src/shared/publicAffiliateLinks.js';
import {
  PAGES, CAMPAIGN_LINKS, fletsClaimExample, docomoThreeYear, auThreeYear, withSetDiscount, nuroConstructionLeft, dmmFee, matsuiFee,
} from '../scripts/generate-buyer-guides.mjs';

const content = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const structuredData = html => [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map(([, json]) => JSON.parse(json));
const BANNED = ['儲かる', '負けない', '稼げる', '必ず', '元本保証', 'おすすめ', '買うべき', '勝てる', '最安', 'No.1', '一番安い'];
const MERCHANTS = {
  'hikari-3year-cost': ['docomo-hikari', 'au-hikari'],
  'au-hikari-price-2027': ['docomo-hikari', 'au-hikari'],
  'hikari-cancel-fee': ['docomo-hikari', 'au-hikari', 'nuro-hikari'],
  'stock-fee-calculator': ['dmm-kabu', 'matsui'],
  'flets-hikari-cashback': ['flets-hikari'],
  'hikari-moving': ['docomo-hikari', 'au-hikari', 'nuro-hikari'],
  'kodomo-nisa-2027': ['matsui'],
  'nisa-2027-start': ['matsui', 'dmm-kabu'],
};

test('3-year totals match the official prices checked on 2026-12-11', () => {
  assert.equal(docomoThreeYear(), 5720 * 36 + 4950 + 28600);
  assert.equal(docomoThreeYear(), 239470);
  assert.equal(auThreeYear(), 214830);
  assert.equal(auThreeYear({ phone: true }), 242550);
  assert.deepEqual(withSetDiscount(0), { docomo: 239470, au: 214830 });
  assert.deepEqual(withSetDiscount(1), { docomo: 195910, au: 202950 });
  assert.deepEqual(withSetDiscount(4), { docomo: 65230, au: 84150 });
  assert.equal(nuroConstructionLeft(12), 36648);
});

test('stock fee tables follow the DMM 株 and 松井証券 fee pages', () => {
  assert.equal(dmmFee(50000), 55);
  assert.equal(dmmFee(100000), 88);
  assert.equal(dmmFee(1000000), 374);
  assert.equal(dmmFee(5000000), 880);
  assert.equal(matsuiFee(500000), 0);
  assert.equal(matsuiFee(500001), 1100);
  assert.equal(matsuiFee(1000000), 1100);
  assert.equal(matsuiFee(1000001), 2200);
  assert.equal(matsuiFee(200000000), 110000);
});

for (const slug of Object.keys(PAGES)) {
  test(`guide ${slug} is committed as generated, wired, labelled as PR and free of unsupported claims`, () => {
    const html = content(`guides/${slug}/index.html`);
    assert.equal(html, PAGES[slug](), 'committed HTML matches the generator');
    assert.match(content('vite.config.js'), new RegExp(`'guide-${slug}': fileURLToPath\\(new URL\\('\\./guides/${slug}/index\\.html'`));
    assert.ok(content('public/sitemap.xml').includes(`<loc>https://vivlica.com/guides/${slug}/</loc>`));
    assert.ok(content('guides/index.html').includes(`href="/guides/${slug}/"`));
    assert.ok(content('scripts/browser-qa.mjs').includes(`'/guides/${slug}/'`));
    assert.equal(pageId(`/guides/${slug}/`), `guide-${slug}`);
    assert.equal(validViewEvent({ event: 'view', page: `guide-${slug}` }), true);
    assert.match(html, new RegExp(`rel="canonical" href="https://vivlica\\.com/guides/${slug}/"`));
    assert.ok(html.indexOf('PR（広告を含みます）') > -1 && html.indexOf('PR（広告を含みます）') < html.indexOf('<article>'));
    for (const word of BANNED) assert.ok(!html.includes(word), `${slug} has no "${word}"`);
    const types = structuredData(html).map(d => d['@type']);
    assert.ok(types.includes('Article') && types.includes('BreadcrumbList'));
    for (const merchant of MERCHANTS[slug]) {
      const url = PUBLIC_AFFILIATE_LINKS[merchant] || CAMPAIGN_LINKS[merchant];
      assert.ok(html.includes(`href="${url.replaceAll('&', '&amp;')}"`) || html.includes(`href="${url}"`), `${slug} links ${merchant}`);
    }
    const anchors = [...html.matchAll(/<a [^>]*data-track="outbound"[^>]*>/g)].map(([a]) => a);
    assert.ok(anchors.length >= MERCHANTS[slug].length);
    for (const a of anchors) {
      assert.match(a, /rel="sponsored noopener"/);
      const attr = name => a.match(new RegExp(`data-${name}="([^"]*)"`))?.[1];
      assert.equal(validOutboundEvent({
        event: 'outbound', page: `guide-${slug}`, section: attr('section'), merchant: attr('merchant'),
        placement: attr('placement'), sponsored: attr('sponsored') === 'true',
      }), true, a);
    }
  });
}

test('stock fee page keeps the investment risk note', () => {
  assert.ok(content('guides/stock-fee-calculator/index.html').includes('保証された商品ではありません'));
});

test('flets cashback page states who qualifies, the tiers, the 24-month condition and the claim timing', () => {
  const html = content('guides/flets-hikari-cashback/index.html');
  for (const text of ['79,000円', '25,000円', '15,000円', '法人、SOHO、個人事業主', '24か月', '販売代理店', '株式会社メディアサービス', '一般の家庭が対象かどうかは書かれていません']) assert.ok(html.includes(text), text);
  assert.deepEqual(fletsClaimExample(2026, 12), { claim: '2027年11月', paid: '2027年12月末' });
  assert.ok(html.includes('2027年11月') && html.includes('2027年12月末'));
  assert.ok(!html.includes('公式サイト ↗'), 'the reseller page is not labelled as official');
  assert.equal(validOutboundEvent({ event: 'outbound', section: 'life', merchant: 'flets-hikari', placement: 'guide-flets-cb-end', sponsored: true }), true);
  assert.equal(validOutboundEvent({ event: 'outbound', section: 'products', merchant: 'flets-hikari', placement: 'x', sponsored: true }), false);
});
