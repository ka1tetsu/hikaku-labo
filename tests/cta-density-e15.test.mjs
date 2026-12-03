import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const content = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const staticPages = content('src/services/StaticPages.jsx');
const servicesPage = content('src/services/ServicesPage.jsx');

test('E15 adds one mid-page CTA to each target hikari detail page template', () => {
  assert.equal((staticPages.match(/placement="hikari-detail-mid"/g) || []).length, 1);
  assert.ok(staticPages.includes("['au-hikari', 'nuro-hikari', 'docomo-hikari'].includes(id)"), 'mid CTA is limited to the three target services');
  const conditions = staticPages.indexOf('提供エリアとセット割');
  const midCta = staticPages.indexOf('placement="hikari-detail-mid"');
  const cautions = staticPages.indexOf('<h2>注意点</h2>', conditions);
  assert.ok(conditions < midCta && midCta < cautions, 'mid CTA follows the conditions section and precedes cautions');
});

test('E15 adds one mid-page CTA to the Rakuten Mobile detail page template', () => {
  assert.equal((staticPages.match(/placement="sim-detail-mid"/g) || []).length, 1);
  assert.ok(staticPages.includes("id === 'rakuten-mobile'"), 'mid CTA is limited to Rakuten Mobile');
  const basicInfo = staticPages.indexOf('基本情報と特徴');
  const midCta = staticPages.indexOf('placement="sim-detail-mid"');
  const cautions = staticPages.indexOf('<h2>注意点</h2>', basicInfo);
  assert.ok(basicInfo < midCta && midCta < cautions, 'mid CTA follows basic information and precedes cautions');
});

test('E15 adds a three-provider factual block below the hikari selector', () => {
  assert.ok(servicesPage.includes("const targets = ['nuro-hikari', 'au-hikari', 'docomo-hikari']"));
  assert.equal((servicesPage.match(/placement="hikari-list-provider"/g) || []).length, 1, 'the shared ServiceLink is rendered once per target by the map');
  assert.ok(servicesPage.includes('掲載順は順位ではありません'));
  const selector = servicesPage.indexOf('<Selector category={category} />');
  const block = servicesPage.indexOf("category === 'hikari' && <HikariProviderLinks />");
  assert.ok(selector < block, 'provider block follows the selector');
});

test('E15 adds one Rakuten Mobile official link block below the SIM selector', () => {
  assert.equal((servicesPage.match(/placement="sim-list-rakuten"/g) || []).length, 1);
  assert.ok(servicesPage.includes('楽天モバイルの段階制プランを詳しく見る'));
  const selector = servicesPage.indexOf('<Selector category={category} />');
  const block = servicesPage.indexOf("category === 'sim' && <RakutenMobileLink />");
  assert.ok(selector < block, 'Rakuten block follows the selector');
});
