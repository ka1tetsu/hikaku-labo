// Builds the static pages of Vivlica マーケット from checked-in data.
//   node scripts/generate-markets.mjs
// Inputs:  data/markets/kankoju/<edition>.json  (free editions of 官公需シグナル, full list)
//          data/markets/kankoju/teaser.json      (newest paid edition: only the top 3 that /signals shows free)
// Outputs: markets/index.html, markets/kankoju/<edition>/index.html,
//          plus the matching entries in vite.config.js and public/sitemap.xml.
// Weekly steps are in docs/MARKETS-MEDIA.md.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import process from 'node:process';

const ROOT = new URL('../', import.meta.url);
const ORIGIN = 'https://vivlica.com';
const read = path => readFileSync(new URL(path, ROOT), 'utf8');
const write = (path, text) => { mkdirSync(new URL(path.replace(/[^/]+$/, ''), ROOT), { recursive: true }); writeFileSync(new URL(path, ROOT), text); };
const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function yen(amount) {
  const man = Math.round(amount / 10_000);
  if (man >= 100_000_000) {
    const cho = Math.floor(man / 100_000_000), oku = Math.round((man % 100_000_000) / 10_000);
    return oku ? `${cho}兆${oku.toLocaleString('ja-JP')}億円` : `${cho}兆円`;
  }
  if (man >= 10_000) {
    const oku = Math.floor(man / 10_000), rest = man % 10_000;
    return rest ? `${oku.toLocaleString('ja-JP')}億${rest.toLocaleString('ja-JP')}万円` : `${oku.toLocaleString('ja-JP')}億円`;
  }
  return man > 0 ? `${man.toLocaleString('ja-JP')}万円` : `${Math.round(amount).toLocaleString('ja-JP')}円`;
}
export const jpDate = iso => { const [y, m, d] = iso.split('-').map(Number); return `${y}年${m}月${d}日`; };
const mdDate = iso => { const [, m, d] = iso.split('-').map(Number); return `${m}月${d}日`; };
export const shortName = name => name.replace(/株式会社|\s|　/g, '');
const KIND = { surge: '急増', new: '新規' };

function head({ title, description, path, updated, breadcrumb }) {
  const url = ORIGIN + path;
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: breadcrumb.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: ORIGIN + href })) };
  const article = { '@context': 'https://schema.org', '@type': 'Article', headline: title, description, inLanguage: 'ja', dateModified: updated, mainEntityOfPage: url, image: ORIGIN + '/og/default.png', author: { '@type': 'Organization', name: 'Vivlica', url: ORIGIN + '/' }, publisher: { '@type': 'Organization', name: 'Vivlica', url: ORIGIN + '/' } };
  return `<!doctype html>
<!-- impeccable-disable flat-type-hierarchy: shared production stylesheet /guides.css provides h1 32-52px, h2 26px and h3 18px; static source scanner cannot resolve the root-relative linked asset -->
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#145d48">
<title>${esc(title)}｜Vivlica</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article"><meta property="og:locale" content="ja_JP"><meta property="og:title" content="${esc(title)}｜Vivlica"><meta property="og:description" content="${esc(description)}">
<link rel="icon" type="image/svg+xml" href="/icons/tabler/chart-bar.svg"><link rel="stylesheet" href="/guides.css"><meta property="og:site_name" content="Vivlica"/>
<meta property="og:url" content="${url}"/>
<meta property="og:image" content="${ORIGIN}/og/default.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta name="twitter:card" content="summary_large_image"/>
<script type="application/ld+json">${JSON.stringify(crumbs)}</script>
<script type="application/ld+json">${JSON.stringify(article)}</script>
</head>
<body data-concierge-section="securities"><a href="#article" class="skip">本文へ移動</a><nav><div class="wrap"><a class="logo" href="/">✳ Vivlica</a><div class="links"><a href="/markets/">マーケット</a><a href="/securities/">証券・FX比較</a><a href="/database">企業データ</a><a href="/life/">通信・お金</a></div></div></nav>`;
}

const FOOT = `<footer><div class="wrap">© 2026 Vivlica。広告リンクを含む場合があります。広告に依存せず比較条件を説明します。 <a href="/">サイトトップ</a></div><p><a href="/about/">Vivlicaについて</a> · <a href="/editorial-policy/">比較・広告の方針</a> · <a href="/privacy/">プライバシー</a> · <a href="/markets/">Vivlica マーケット</a> · <a href="/guides/">選び方ガイド一覧</a></p></footer><script type="module" src="/src/shared/conciergeMount.jsx"></script><script type="module" src="/src/shared/adsenseGuide.js"></script></body></html>
`;

const NOT_ADVICE = '個別銘柄の売買を勧めるものではなく、株価の見通しも示しません。投資の判断はご自身で行ってください。';

function aside(teaser) {
  return `<aside aria-label="関連するデータとページ"><div class="card"><h2>最新号は官公需シグナルで</h2><p>${jpDate(teaser.edition)}号（基準日${mdDate(teaser.asOf)}）は${teaser.signalCount}社。全社の一覧と落札明細は有料版で先に読めます。無料版は翌週に全件公開です。</p><a class="cta" href="/signals">官公需シグナルを見る →</a></div><div class="card"><h2>企業データを無料で調べる</h2><p>社名から開示書類・落札実績などの公開情報を確認できます。</p><a href="/database">企業データベースへ</a></div><div class="card"><h2>証券口座の手数料を比べる</h2><p>株式・NISA口座とFX・CFDを分けて、手数料と条件を公式確認の事実で比較。</p><a href="/securities/">証券口座・FX口座を比べる</a></div><div class="card"><h2>データをAPIでまとめて取る</h2><p>有価証券報告書の財務データ、大量保有・TOB、入札公告をJSON/CSVで取得できます。Freeプランはメール登録だけで月3,000リクエストまで無料です。</p><a href="/docs/api">APIドキュメントへ</a> / <a href="/pricing">料金プラン</a></div></aside>`;
}

function issuePage(ed, teaser, updated) {
  const path = `/markets/kankoju/${ed.edition}/`;
  const signals = ed.signals;
  const surge = signals.filter(s => s.kind === 'surge').length, fresh = signals.filter(s => s.kind === 'new').length;
  const byAmount = [...signals].sort((a, b) => b.recent.amount - a.recent.amount);
  const title = `官公需ウォッチ ${jpDate(ed.edition)}号：国の落札額がふだんより増えた上場企業${signals.length}社`;
  const description = `調達ポータルの落札実績オープンデータ（${jpDate(ed.window.from)}〜${jpDate(ed.window.to)}の90日間）から、国の機関からの落札額がふだんの3倍以上に増えた上場企業と、過去2年に落札がなかった上場企業、計${signals.length}社を一覧にしました。`;
  const rows = signals.map(s => {
    const top = [...s.awards].sort((a, b) => b.amount - a.amount);
    const more = top.length > 1 ? `（ほか${top.length - 1}件）` : '';
    const base = s.kind === 'new' ? '過去2年なし' : yen(s.baseline.amount);
    const scale = s.salesPct != null ? `<br><small>売上高比 ${s.salesPct}%</small>` : '';
    return `<tr><td>${esc(shortName(s.name))}<br><small>${esc(s.code)} / ${esc(s.industry)}</small></td><td>${KIND[s.kind]}</td><td>${s.recent.count}件 ${yen(s.recent.amount)}${scale}</td><td>${base}</td><td>${esc(top[0].title)}${more}</td></tr>`;
  }).join('');
  const awardRows = byAmount.flatMap(s => s.awards.map(a => ({ ...a, company: s.name }))).sort((a, b) => b.amount - a.amount).slice(0, 10)
    .map(a => `<tr><td>${a.date}</td><td>${esc(shortName(a.company))}</td><td>${esc(a.title)}</td><td>${yen(a.amount)}</td></tr>`).join('');
  const notes = ed.commentary ? ed.commentary.map(p => `<p>${p}</p>`).join('\n') : '';
  const st = ed.stats;
  return `${head({ title, description, path, updated, breadcrumb: [['Vivlica', '/'], ['Vivlica マーケット', '/markets/'], [`官公需ウォッチ ${jpDate(ed.edition)}号`, path]] })}
<header class="hero"><div class="wrap"><div class="eyebrow">官公需ウォッチ</div><h1>${esc(title)}</h1><p class="lead">国の機関が公表する落札実績から、上場企業の受注を90日ごとに集計しています。この号の対象は${jpDate(ed.window.from)}〜${jpDate(ed.window.to)}。落札額がふだんの3倍以上に増えた会社が${surge}社、過去2年に落札がなく今回3,000万円以上を落札した会社が${fresh}社でした。</p><p class="meta">Vivlica マーケット / 更新 ${updated} / データ基準日 ${ed.asOf} / 出典：調達ポータル 落札実績オープンデータ（デジタル庁）をもとに、vivldatabaseが法人番号で上場企業に紐づけて集計。国が作成したものではありません。</p></div></header>
<div class="wrap layout"><main id="article"><article><h2>この号の数字</h2>
<p>期間中に調達ポータルで公表された落札実績${st.awardsScanned.toLocaleString('ja-JP')}件のうち、上場企業が落札したのは${st.listedAwards.toLocaleString('ja-JP')}件、落札した上場企業は${st.companiesWithAwards}社でした（集計対象の上場企業は${st.listedCompanies.toLocaleString('ja-JP')}社）。</p>
<h2>落札額が増えた上場企業（${signals.length}社）</h2>
<p>並びは、ふだんとの差と金額の大きさを合わせた順です。「基準」は、過去2年の90日あたり平均と、前年・前々年の同じ時期の平均のうち大きい方です。</p>
<div class="table-scroll" role="region" aria-label="落札額が増えた上場企業の表" tabindex="0"><table><thead><tr><th>会社（証券コード / 業種）</th><th>区分</th><th>直近90日の落札</th><th>基準（90日あたり）</th><th>最も大きい案件</th></tr></thead><tbody>${rows}</tbody></table></div>
<h2>金額の大きい落札（上位10件）</h2>
<div class="table-scroll" role="region" aria-label="金額の大きい落札の表" tabindex="0"><table><thead><tr><th>落札日</th><th>会社</th><th>件名</th><th>落札額</th></tr></thead><tbody>${awardRows}</tbody></table></div>
${notes ? `<h2>この号で目立った点</h2>\n${notes}` : ''}
<p>過去の号に載った会社と案件は<a href="/markets/kankoju/companies/">掲載企業一覧</a>で会社ごとに見られます。</p>
<h2>判定のしかた</h2>
<ul><li><strong>急増：</strong>直近90日の落札額が基準の3倍以上で、5,000万円以上。基準が1,000万円未満の会社は1,000万円として比べます。</li>
<li><strong>新規：</strong>過去2年に落札が1件もなく、直近90日で3,000万円以上を落札。</li>
<li><strong>紐づけ：</strong>落札者の法人番号を、EDINETコードリストの上場企業と照合しています。子会社が落札した案件は親会社に含めていません。</li></ul>
<h2>読むときの注意</h2>
<ul><li>落札額は契約期間全体の金額のことがあり、1年分の売上になるとは限りません。売上に計上される時期は各社の会計処理によります。</li>
<li>対象は調達ポータルに載る国の機関の調達です。都道府県・市町村の入札や、民間からの受注は含みません。</li>
<li>同じ金額でも会社の規模によって重みが違います。売上高比が出ている会社は、その数字も合わせて見てください。</li>
<li>${NOT_ADVICE}</li></ul>
<div class="endcta"><h3>最新号は毎週月曜に公開</h3><p>${jpDate(teaser.edition)}号の上位3社は${teaser.top.map(t => `${esc(shortName(t.name))}（${yen(t.amount)}）`).join('、')}です。全${teaser.signalCount}社と落札明細は官公需シグナルの有料版で読めます。</p><a class="cta" href="/signals">官公需シグナルを見る →</a></div></article></main>${aside(teaser)}</div>
${FOOT}`;
}

function hubPage(editions, teaser, updated) {
  const path = '/markets/';
  const title = 'Vivlica マーケット：公開データで読む上場企業の動き';
  const description = '国の落札実績などの公開データから、上場企業の動きを出典と基準日つきで整理するVivlicaの記事一覧。官公需ウォッチを毎週掲載し、証券口座・NISA・税制の制度ガイドもまとめています。';
  const issues = [...editions].sort((a, b) => b.edition.localeCompare(a.edition))
    .map(ed => `<li><a href="/markets/kankoju/${ed.edition}/">官公需ウォッチ ${jpDate(ed.edition)}号</a>：対象期間 ${mdDate(ed.window.from)}〜${mdDate(ed.window.to)}、${ed.signals.length}社</li>`).join('\n');
  return `${head({ title, description, path, updated, breadcrumb: [['Vivlica', '/'], ['Vivlica マーケット', path]] })}
<header class="hero"><div class="wrap"><div class="eyebrow">Vivlica マーケット</div><h1>${esc(title)}</h1><p class="lead">官公庁の落札実績や開示書類など、誰でも確認できる公開データを集計し、上場企業の動きとして読める形にしています。数字には出典と基準日を付け、集計の方法も記事ごとに書いています。</p><p class="meta">Vivlica マーケット / 更新 ${updated} / ${NOT_ADVICE}</p></div></header>
<div class="wrap layout"><main id="article"><article><h2>官公需ウォッチ（毎週）</h2>
<p>国の機関からの落札額が、ふだんの3倍以上に増えた上場企業と、過去2年に落札がなかった上場企業を一覧にします。データは調達ポータルの落札実績オープンデータです。</p>
<ul>
${issues}
</ul>
<p>これまでに載った会社と落札案件は<a href="/markets/kankoju/companies/">掲載企業一覧</a>にまとめています。${jpDate(teaser.edition)}号（${teaser.signalCount}社）は<a href="/signals">官公需シグナル</a>の有料版で先に公開しています。</p>
<h2>制度と口座のガイド</h2>
<p>株式・NISA・FXの制度や手数料の読み方は、証券口座の比較ページにカテゴリ別にまとめています。</p>
<ul><li><a href="/securities/">証券口座・FX口座の比較とガイド一覧</a></li><li><a href="/guides/nisa-guide/">新NISAの証券口座の選び方</a></li><li><a href="/guides/stock-guide/">株式口座の選び方</a></li><li><a href="/guides/fx-guide/">FX口座の選び方</a></li></ul>
<h2>企業データで確かめる</h2>
<p>記事に出てくる会社は、<a href="/database">企業データベース</a>で開示書類や落札の履歴を確認できます。無料で使える範囲は<a href="/guides/database-free/">企業データを無料で調べる方法</a>にまとめています。株主の動きを開示書類で追うときは、<a href="/guides/large-holding/">大量保有報告書の読み方</a>を先に読むと迷いません。</p>
<h2>編集の方針</h2>
<ul><li>数字は公開データから集計したものだけを載せ、出典・基準日・集計方法を記事に書きます。</li>
<li>個別銘柄の売買の推奨や、株価の予想はしません。</li>
<li>証券口座の比較ページには広告リンクがあります。記事の内容や並び順に広告報酬は使いません。</li></ul></article></main>${aside(teaser)}</div>
${FOOT}`;
}

function companiesPage(set, teaser, updated) {
  const path = '/markets/kankoju/companies/';
  const list = [...set.companies].map(c => ({ ...c, total: c.awards.reduce((n, a) => n + a.amount, 0) }))
    .sort((a, b) => b.editions.length - a.editions.length || b.total - a.total);
  const first = set.editions[0], last = set.editions[set.editions.length - 1];
  const title = `官公需ウォッチ 掲載企業一覧：国の落札が増えた上場企業${list.length}社と落札案件`;
  const description = `官公需ウォッチ（${jpDate(first)}〜${jpDate(last)}号）に載った上場企業${list.length}社について、どの号に載ったかと、その号に含まれた国の落札案件（件名・落札日・落札額）を会社ごとにまとめました。出典は調達ポータルの落札実績オープンデータです。`;
  const toc = list.map(c => `<li><a href="#c-${esc(c.code)}">${esc(shortName(c.name))}（${esc(c.code)}）</a></li>`).join('');
  const sections = list.map(c => {
    const kinds = [...new Set(c.editions.map(e => KIND[e.kind]))];
    const eds = kinds.length === 1
      ? `${c.editions.map(e => mdDate(e.edition)).join('・')}号、判定はすべて${kinds[0]}`
      : c.editions.map(e => `${mdDate(e.edition)}号は${KIND[e.kind]}`).join('、');
    const rows = c.awards.map(a => `<tr><td>${a.date}</td><td>${esc(a.title)}</td><td>${yen(a.amount)}</td></tr>`).join('');
    const scale = c.salesOkuYen ? `、売上高 約${yen(c.salesOkuYen * 1e8)}` : '';
    return `<h3 id="c-${esc(c.code)}">${esc(shortName(c.name))}（${esc(c.code)}）</h3>
<p>${esc(c.industry)}${c.capitalMillionYen ? `、資本金 ${yen(c.capitalMillionYen * 1e6)}` : ''}${scale}。掲載：${c.editions.length}回（${eds}）。下の案件の合計は${yen(c.total)}です。</p>
<div class="table-scroll" role="region" aria-label="${esc(shortName(c.name))}の落札案件" tabindex="0"><table><thead><tr><th>落札日</th><th>件名</th><th>落札額</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }).join('\n');
  return `${head({ title, description, path, updated, breadcrumb: [['Vivlica', '/'], ['Vivlica マーケット', '/markets/'], ['官公需ウォッチ 掲載企業一覧', path]] })}
<header class="hero"><div class="wrap"><div class="eyebrow">官公需ウォッチ</div><h1>${esc(title)}</h1><p class="lead">毎週の官公需ウォッチに載った会社を、会社ごとにまとめ直しました。何度も載る会社は、国からの大きな受注が続いているか、同じ大型案件が90日の集計期間に残っている会社です。</p><p class="meta">Vivlica マーケット / 更新 ${updated} / 対象 ${jpDate(first)}〜${jpDate(last)}号 / 出典：調達ポータル 落札実績オープンデータ（デジタル庁）をもとに、vivldatabaseが法人番号で上場企業に紐づけて集計。国が作成したものではありません。</p></div></header>
<div class="wrap layout"><main id="article"><article><h2>掲載企業（${list.length}社）</h2>
<p>並びは掲載回数の多い順、同じ回数なら落札額の合計が大きい順です。</p>
<ul class="company-toc">${toc}</ul>
<h2>会社ごとの落札案件</h2>
${sections}
<h2>読むときの注意</h2>
<ul><li>載っているのは、その会社が官公需ウォッチに載った号に含まれた案件だけです。会社の国からの落札をすべて並べたものではありません。</li>
<li>落札額は契約期間全体の金額のことがあり、1年分の売上になるとは限りません。</li>
<li>${NOT_ADVICE}</li></ul>
<div class="endcta"><h3>会社の開示書類もあわせて確認</h3><p>企業データベースで、社名から有価証券報告書などの開示書類と落札の履歴を調べられます。</p><a class="cta" href="/database">企業データベースへ →</a></div></article></main>${aside(teaser)}</div>
${FOOT}`;
}

function ensureVite(entries) {
  let text = read('vite.config.js');
  for (const [name, file] of entries) {
    if (text.includes(`'${name}':`)) continue;
    text = text.replace(/(\n {6}\},\n {4}\},\n {2}\},\n\}\))/, `\n        '${name}': fileURLToPath(new URL('./${file}', import.meta.url)),$1`);
  }
  writeFileSync(new URL('vite.config.js', ROOT), text);
}

function ensureSitemap(paths) {
  let text = read('public/sitemap.xml');
  for (const path of paths) {
    const loc = `<loc>${ORIGIN}${path}</loc>`;
    if (text.includes(loc)) continue;
    text = text.replace('</urlset>', `  <url>${loc}</url>\n</urlset>`);
  }
  writeFileSync(new URL('public/sitemap.xml', ROOT), text);
}

export function build(updated = new Date().toISOString().slice(0, 10)) {
  const dir = 'data/markets/kankoju/';
  const editions = readdirSync(new URL(dir, ROOT)).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .map(f => JSON.parse(read(dir + f)));
  const teaser = JSON.parse(read(dir + 'teaser.json'));
  write('markets/index.html', hubPage(editions, teaser, updated));
  for (const ed of editions) write(`markets/kankoju/${ed.edition}/index.html`, issuePage(ed, teaser, ed.vivlicaUpdated || updated));
  const companySet = JSON.parse(read(dir + 'companies.json'));
  write('markets/kankoju/companies/index.html', companiesPage(companySet, teaser, updated));
  ensureVite([['markets', 'markets/index.html'], ['markets-kankoju-companies', 'markets/kankoju/companies/index.html'], ...editions.map(ed => [`markets-kankoju-${ed.edition}`, `markets/kankoju/${ed.edition}/index.html`])]);
  ensureSitemap(['/markets/', '/markets/kankoju/companies/', ...editions.map(ed => `/markets/kankoju/${ed.edition}/`)]);
  return editions.map(ed => ed.edition);
}

if (import.meta.url === `file://${process.argv[1]}`) console.log('built', build(process.argv[2]));
