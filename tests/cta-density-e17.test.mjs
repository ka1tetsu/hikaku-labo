import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const content = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const staticPages = content('src/services/StaticPages.jsx');
const servicesPage = content('src/services/ServicesPage.jsx');
const cardGuide = content('guides/card-guide/index.html');

test('E17 adds one mid-page CTA to the Rakuten Card detail page template', () => {
  assert.equal((staticPages.match(/placement="card-detail-mid"/g) || []).length, 1);
  assert.ok(staticPages.includes("id === 'rakuten-card'"), 'mid CTA is limited to Rakuten Card');
  const details = staticPages.indexOf('<h2>申込条件・詳細</h2>');
  const midCta = staticPages.indexOf('placement="card-detail-mid"');
  const cautions = staticPages.indexOf('<h2>注意点</h2>', details);
  assert.ok(details < midCta && midCta < cautions, 'mid CTA follows the application-details section and precedes cautions');
});

test('E17 adds one Rakuten Card official link block below the card selector', () => {
  assert.equal((servicesPage.match(/placement="card-list-rakuten"/g) || []).length, 1);
  assert.ok(servicesPage.includes('楽天カードの年会費・還元率を詳しく見る'));
  const selector = servicesPage.indexOf('<Selector category={category} />');
  const block = servicesPage.indexOf("category === 'card' && <RakutenCardLink />");
  assert.ok(selector < block, 'Rakuten Card block follows the selector');
});

test('E17 card guide links to the Rakuten Card detail page twice', () => {
  assert.equal((cardGuide.match(/href="\/card\/rakuten-card\/"/g) || []).length, 2);
});
