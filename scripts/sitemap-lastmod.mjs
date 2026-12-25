// Sitemap <lastmod>: taken only from a date the page itself states (the Article
// dateModified, or the visible 「更新 YYYY-MM-DD」 line), so it is never a guess.
export function pageLastmod(html) {
  const ld = html.match(/"dateModified":\s*"(\d{4}-\d{2}-\d{2})/);
  if (ld) return ld[1];
  const shown = html.match(/更新 (\d{4}-\d{2}-\d{2})/);
  return shown ? shown[1] : null;
}

// readHtml(pathname ending in "/") resolves to the built page, or rejects.
export async function addSitemapLastmod(xml, readHtml) {
  const out = [];
  for (const line of xml.split('\n')) {
    const m = line.match(/^(\s*<url><loc>)([^<]+)(<\/loc>)(<\/url>)$/);
    if (!m) { out.push(line); continue; }
    let lastmod = null;
    try {
      const path = new URL(m[2]).pathname;
      if (path.endsWith('/')) lastmod = pageLastmod(await readHtml(path));
    } catch { /* page not built here (proxied): no lastmod */ }
    out.push(lastmod ? `${m[1]}${m[2]}${m[3]}<lastmod>${lastmod}</lastmod>${m[4]}` : line);
  }
  return out.join('\n');
}
