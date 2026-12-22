import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { qaRequestKind } from '../scripts/qa-network-isolation.mjs';

const content = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('the build adds the cookieless Vercel Web Analytics script to every page', () => {
  const prerender = content('scripts/prerender.mjs');
  assert.match(prerender, /<script defer src="\/_vercel\/insights\/script\.js"><\/script>/);
  assert.match(prerender, /await injectWebAnalytics\(/);
});

test('QA runs never send page views to Web Analytics', () => {
  assert.equal(qaRequestKind('https://vivlica.com/_vercel/insights/script.js', 'https://vivlica.com'), 'analytics');
  assert.equal(qaRequestKind('https://vivlica.com/_vercel/insights/view', 'https://vivlica.com'), 'analytics');
  assert.equal(qaRequestKind('https://vivlica.com/guides/', 'https://vivlica.com'), null);
});

test('the privacy page says page views are counted without cookies', () => {
  assert.match(content('src/shared/infoContent.js'), /Vercel）のアクセス解析で集計します。この解析はCookieを使わず/);
});
