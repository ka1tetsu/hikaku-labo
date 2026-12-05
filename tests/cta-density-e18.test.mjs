import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const content = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const source = content('src/services/StaticPages.jsx');
const hikariArea = source.slice(source.indexOf('export function HikariAreaPage'), source.indexOf('// Per-service detail pages'));

test('E18 adds a mid-page official CTA block for the three fiber providers to area pages', () => {
  assert.equal((hikariArea.match(/placement="hikari-area-mid"/g) || []).length, 1, 'one mid CTA placement in the area template');
  assert.ok(hikariArea.includes("const midTargets = ['nuro-hikari', 'au-hikari', 'docomo-hikari']"), 'mid block targets the three revenue providers');
  assert.ok(hikariArea.includes('.filter(s => s && availableIds.has(s.id))'), 'mid block only shows providers available in the area');
  assert.ok(hikariArea.includes('3回線の公式サイトで提供状況を確認する'), 'mid block heading names the purpose, not a ranking');
});

test('E18 mid CTA block sits between the carrier table and the available-services list', () => {
  const tableCta = hikariArea.indexOf('placement="hikari-area-table"');
  const midCta = hikariArea.indexOf('placement="hikari-area-mid"');
  const serviceList = hikariArea.indexOf('<h2>{label}で申し込める主な光回線</h2>');
  assert.ok(tableCta > 0 && midCta > 0 && serviceList > 0, 'all three anchors exist');
  assert.ok(tableCta < midCta && midCta < serviceList, 'mid CTA follows the carrier table and precedes the service list');
});
