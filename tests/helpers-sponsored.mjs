// Hub guides may carry A8 links only when the page states PR at the top and
// every link is marked rel="sponsored" with tracking attributes.
import assert from 'node:assert/strict';

export function assertLabelledAds(html, slug) {
  const links = [...html.matchAll(/<a [^>]*href="https:\/\/px\.a8\.net[^"]*"[^>]*>/g)].map(([tag]) => tag);
  if (links.length === 0) return;
  assert.ok(html.indexOf('PR（広告を含みます）') > -1 && html.indexOf('PR（広告を含みます）') < html.indexOf('<main'), `${slug}: PR notice before the article`);
  for (const tag of links) {
    assert.match(tag, /rel="sponsored noopener"/, `${slug}: rel sponsored`);
    assert.match(tag, /data-sponsored="true"/, `${slug}: data-sponsored`);
    assert.match(tag, /data-track="outbound"/, `${slug}: tracked`);
  }
}
