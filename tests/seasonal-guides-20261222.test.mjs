import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FACTS } from '../scripts/generate-buyer-guides.mjs';

const content = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('moving guide shows the docomo move fees from the official moving page', () => {
  const html = content('guides/hikari-moving/index.html');
  const m = FACTS.docomoMove;
  assert.equal(m.fee + m.inAreaVisit, 13200);
  assert.equal(m.fee + m.inAreaNoVisit, 5500);
  assert.equal(m.fee + m.crossArea, 24200);
  for (const v of ['13,200円', '5,500円', '24,200円', '2,200円', '48,950円', '33,000円', '4,950円']) assert.ok(html.includes(v), v);
  assert.ok(html.includes(m.sourceUrl) && html.includes(FACTS.auMove.sourceUrl));
  assert.match(html, /更新 2026-12-22/);
});

test('NISA guide for minors follows the FSA figures and makes no promise of returns', () => {
  const html = content('guides/kodomo-nisa-2027/index.html');
  const k = FACTS.kodomoNisa;
  assert.equal(k.lifetime / k.annual, 10);
  for (const v of ['2027年1月', '600,000円', '6,000,000円', '12歳', '月50,000円', '元本が保証されず', '投資の勧誘を目的としたものではありません']) assert.ok(html.includes(v), v);
  assert.ok(html.includes(k.fsaUrl) && html.includes(k.matsuiNewsUrl));
  assert.doesNotMatch(html, /dmm-kabu/, 'DMM 株 is not linked: its support for minors was not confirmed');
});

test('related guides link to the two new guides', () => {
  for (const slug of ['nisa-growth', 'nisa-howto', 'nisa-guide']) assert.ok(content(`guides/${slug}/index.html`).includes('href="/guides/kodomo-nisa-2027/"'), slug);
  for (const slug of ['hikari-switch', 'hikari-guide', 'hikari-single-guide', 'hikari-cancel-fee', 'hikari-3year-cost']) assert.ok(content(`guides/${slug}/index.html`).includes('href="/guides/hikari-moving/"'), slug);
  assert.ok(content('guides/index.html').includes('ガイド38本'));
});

test('NISA year-turn guide shows the Matsui cut-off dates and the FSA rule on restored room', () => {
  const html = content('guides/nisa-2027-start/index.html');
  for (const v of ['2026年12月28日（月）の取引分まで', '2026年12月29日（火）の取引分から', '現地2026年12月24日（木）', '翌年以降', '3,600,000円', '投資の勧誘を目的としたものではありません']) assert.ok(html.includes(v), v);
  assert.ok(html.includes(FACTS.nisaYearTurn.matsuiUrl) && html.includes(FACTS.nisaYearTurn.fsaQaUrl));
  for (const slug of ['nisa-growth', 'nisa-howto']) assert.ok(content(`guides/${slug}/index.html`).includes('href="/guides/nisa-2027-start/"'), slug);
});
