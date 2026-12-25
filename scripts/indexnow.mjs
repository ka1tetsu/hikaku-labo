// Tell IndexNow search engines (Bing, Yandex and others) which vivlica.com pages
// exist or changed. Sends only public URLs from the built sitemap. Run by hand:
//   npm run build && node scripts/indexnow.mjs           (dry run: prints the URLs)
//   node scripts/indexnow.mjs --send                     (submits them)
import { readFile } from 'node:fs/promises';

export const INDEXNOW_KEY = 'dd7d3a158305a7314534a6c5c737aca4';
export const HOST = 'vivlica.com';

export function indexNowPayload(sitemapXml) {
  const urlList = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]).filter(u => new URL(u).host === HOST);
  return { host: HOST, key: INDEXNOW_KEY, keyLocation: `https://${HOST}/${INDEXNOW_KEY}.txt`, urlList };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const payload = indexNowPayload(await readFile(new URL('../dist/sitemap.xml', import.meta.url), 'utf8'));
  if (!process.argv.includes('--send')) {
    console.log(`dry run: ${payload.urlList.length} URLs for ${payload.host}. Add --send to submit.`);
    for (const u of payload.urlList) console.log(u);
  } else {
    const res = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(payload) });
    console.log('IndexNow', res.status, res.statusText);
    if (res.status >= 400) process.exit(1);
  }
}
