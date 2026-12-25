// Generates the decision-stage guides (光回線の総額・値上げ・解約金、証券の手数料計算).
// Every figure comes from FACTS below, which records the official page and the
// date it was checked. Tables are computed from FACTS so the prose, the tables
// and the tests cannot drift apart.
//
//   node scripts/generate-buyer-guides.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PUBLIC_AFFILIATE_LINKS } from '../src/shared/publicAffiliateLinks.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const UPDATED = '2026-12-11';

export const FACTS = {
  docomo: {
    name: 'ドコモ光', checkedAt: '2026-12-11', sourceUrl: 'https://www.docomo.ne.jp/hikari/charge/',
    houseA: 5720, mansionA: 4400, houseNoTerm: 7370, tenGigaA: 6380,
    fee: 4950, construction: 28600, weekendConstruction: 3300,
    cancel: { house: 5500, mansion: 4180, tenGiga: 5500 }, termMonths: 24,
    setDiscountMax: 1210,
  },
  au: {
    name: 'auひかり', checkedAt: '2026-12-11', sourceUrl: 'https://www.au.com/internet/auhikari_1g/charge/zuttogigatoku/',
    // ずっとギガ得プラン（戸建て）。各種割引適用時。2027年1月利用分から改定。
    netOnlyNow: 5610, netPhoneNow: 6380,
    netOnly2027: [5940, 5830, 5720], netPhone2027: [6710, 6600, 6490],
    registration: 4950, initial: 48950, initialInstallments: 35,
    cancel: 4730, termMonths: 36,
    setDiscount: 1100, setDiscountUrl: 'https://www.au.com/mobile/charge/charge-discount/smartvalue/',
  },
  nuro: {
    name: 'NURO 光', checkedAt: '2026-12-11', sourceUrl: 'https://support.nuro.jp/faqsupport/nuro/web/knowledge6991.html',
    constructionUrl: 'https://support.nuro.jp/faqsupport/nuro/web/knowledge6872.html',
    cancel: [
      ['NURO 光(H)', '3年', 3643], ['NURO 光 10ギガ(H)', '3年', 4523], ['NURO 光(M)', '3年', 2653],
      ['NURO 光 10ギガ(M)', '3年', 4193], ['NURO 光 2ギガ(3年契約)', '3年', 3850], ['NURO 光 2ギガ(2年契約)', '2年', 3740],
    ],
    // (H)・(M) の基本工事費55,000円は36回払いで、同額が毎月割引される。途中解約で残債を一括請求。
    construction: { total: 55000, months: 36, first: 1555, rest: 1527 },
  },
  dmm: {
    name: 'DMM 株', checkedAt: '2026-12-11', sourceUrl: 'https://kabu.dmm.com/commission/',
    // 1約定ごと（税込）：[上限額, 手数料]
    tiers: [[50000, 55], [100000, 88], [200000, 106], [500000, 198], [1000000, 374], [1500000, 440], [3000000, 660], [Infinity, 880]],
  },
  matsui: {
    name: '松井証券', checkedAt: '2026-12-11', sourceUrl: 'https://www.matsui.co.jp/fee/',
  },
  // 販売代理店 株式会社メディアサービスの「当サイト特典」キャッシュバック（ページ表記【2026年4月1日現在】）。
  fletsCashback: {
    seller: '株式会社メディアサービス', checkedAt: '2026-12-11', pageAsOf: '2026年4月1日',
    eastUrl: 'https://bb-fletsnavi.com/ntteast/campaign/cashback.html',
    westUrl: 'https://bb-fletsnavi.com/nttwest/campaign/cashback.html',
    companyUrl: 'https://bb-fletsnavi.com/gaiyou.html',
    target: '法人、SOHO、個人事業主',
    tiers: [
      ['フレッツSOHO＋指定プロバイダ（Yahoo!BB）＋電話エースプラン＋NTTオプション（24時間出張修理オプション）', 79000],
      ['フレッツSOHO＋指定プロバイダ（Yahoo!BB）＋電話エースプラン', 25000],
      ['フレッツSOHO＋指定プロバイダ（Yahoo!BB）', 15000],
    ],
    useMonths: 24, claimMonth: 12,
  },
  // NTT東日本 法人向け フレッツ光 料金（2026年10月時点の表記）。
  nttEastOffice: {
    checkedAt: '2026-12-11', sourceUrl: 'https://business.ntt-east.co.jp/service/flets-hikari/charge.html',
    plans: [
      ['光ネクスト オフィスタイプ・ファミリー（戸建て）', 9240, 8030],
      ['光ネクスト オフィスタイプ・マンション プラン2（16契約以上）', 5555, 5445],
      ['光クロス オフィスタイプ', 9350, 8140],
    ],
    contract: 880, constructionWeb: 22000, constructionOther: 23100,
  },
  // 引っ越し（移転）の手続きページ。2026-12-22 確認。
  docomoMove: {
    checkedAt: '2026-12-22', sourceUrl: 'https://www.docomo.ne.jp/internet/hikari/procedure/moving/',
    fee: 2200, inAreaVisit: 11000, inAreaNoVisit: 3300, crossArea: 22000,
  },
  auMove: {
    checkedAt: '2026-12-22', sourceUrl: 'https://www.au.com/support/service/internet/procedure/contract/move/auhikari/',
    initialHouse: 48950, initialMansion: 33000, registration: 4950, weekendHouse: 3300,
  },
  // 金融庁 NISA特設ウェブサイト「NISAを知る」と松井証券の案内。2026-12-22 確認。
  kodomoNisa: {
    checkedAt: '2026-12-22', start: '2027年1月',
    fsaUrl: 'https://www.fsa.go.jp/policy/nisa2/know/',
    fsaReformUrl: 'https://www.fsa.go.jp/news/r7/sonota/20251226-2/01.pdf',
    annual: 600000, lifetime: 6000000, withdrawAge: 12, adultAge: 18,
    adultTsumitate: 1200000, adultGrowth: 2400000, adultLifetime: 18000000,
    matsuiNewsUrl: 'https://www.matsui.co.jp/news/2026/detail_0903_02.html',
    matsuiRuleUrl: 'https://www.matsui.co.jp/nisa/kodomo-nisa/rule/',
    matsuiReservationFrom: '2026年10月1日',
  },
  // 2026年→2027年のNISA枠の切り替わり（松井証券 2026-09-17 ニュースリリース）。2026-12-25 確認。
  nisaYearTurn: {
    checkedAt: '2026-12-25', matsuiUrl: 'https://www.matsui.co.jp/news/2026/detail_0917_01.html',
    fsaQaUrl: 'https://www.fsa.go.jp/policy/nisa2/qa/nisa/index.html',
    jpLast2026: '2026年12月28日（月）', jpFirst2027: '2026年12月29日（火）',
    usLast2026: '2026年12月24日（木）', usFirst2027: '2026年12月28日（月）',
    newAccountOrdersFrom: '12月28日（月）17時',
  },
};

// ---------- calculations ----------
export const yen = n => `${Math.round(n).toLocaleString('ja-JP')}円`;

export function docomoThreeYear() {
  const d = FACTS.docomo;
  return d.houseA * 36 + d.fee + d.construction;
}
export function auThreeYear({ phone = false } = {}) {
  const a = FACTS.au;
  const monthly = phone ? a.netPhone2027 : a.netOnly2027;
  return monthly.reduce((sum, m) => sum + m * 12, 0) + a.registration;
}
export function withSetDiscount(lines) {
  const d = FACTS.docomo; const a = FACTS.au;
  return {
    docomo: docomoThreeYear() - d.setDiscountMax * 36 * lines,
    au: (lines === 0 ? auThreeYear() : auThreeYear({ phone: true })) - a.setDiscount * 36 * lines,
  };
}
export function nuroConstructionLeft(monthsUsed) {
  const c = FACTS.nuro.construction;
  if (monthsUsed <= 0) return c.total;
  if (monthsUsed >= c.months) return 0;
  return c.total - c.first - c.rest * (monthsUsed - 1);
}
export function dmmFee(amount) {
  return FACTS.dmm.tiers.find(([cap]) => amount <= cap)[1];
}
export function matsuiFee(dayTotal) {
  if (dayTotal <= 500000) return 0;
  if (dayTotal > 100000000) return 110000;
  return Math.ceil(dayTotal / 1000000) * 1100;
}

// ---------- shell ----------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// A8 text link (material 001) for the フレッツ光 program of 株式会社メディアサービス,
// issued 2026-12-11 for the Vivlica site after the partnership was approved.
export const CAMPAIGN_LINKS = Object.freeze({
  'flets-hikari': 'https://px.a8.net/svt/ejp?a8mat=4BIO5L+C4ERYY+4BRI+5YJRM',
});

function cta(id, label, { section, placement }) {
  const href = PUBLIC_AFFILIATE_LINKS[id] || CAMPAIGN_LINKS[id];
  if (!href) throw new Error(`No approved affiliate link for ${id}`);
  return `<a class="cta" href="${href}" target="_blank" rel="sponsored noopener" data-track="outbound" data-section="${section}" data-merchant="${id}" data-placement="${placement}" data-sponsored="true">${esc(label)} ↗（PR）</a>`;
}

function table(caption, head, rows) {
  return `<div class="table-scroll" role="region" aria-label="${esc(caption)}" tabindex="0"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function page({ slug, title, short, description, eyebrow, section, icon, lead, checked, body, sources, aside, concierge, updated = UPDATED }) {
  const url = `https://vivlica.com/guides/${slug}/`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Vivlica', item: 'https://vivlica.com/' },
      { '@type': 'ListItem', position: 2, name: '選び方ガイド', item: 'https://vivlica.com/guides/' },
      { '@type': 'ListItem', position: 3, name: short, item: url }] },
    { '@context': 'https://schema.org', '@type': 'Article', headline: title, description, inLanguage: 'ja', dateModified: updated, mainEntityOfPage: url,
      image: 'https://vivlica.com/og/default.png', author: { '@type': 'Organization', name: 'Vivlica', url: 'https://vivlica.com/' }, publisher: { '@type': 'Organization', name: 'Vivlica', url: 'https://vivlica.com/' } },
  ];
  return `<!doctype html>
<!-- impeccable-disable flat-type-hierarchy: shared production stylesheet /guides.css provides h1 32-52px, h2 26px and h3 18px; static source scanner cannot resolve the root-relative linked asset -->
<!-- Generated by scripts/generate-buyer-guides.mjs. Edit FACTS there, not this file. -->
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#145d48">
<title>${esc(title)}｜Vivlica</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article"><meta property="og:locale" content="ja_JP"><meta property="og:title" content="${esc(title)}｜Vivlica"><meta property="og:description" content="${esc(description)}">
<link rel="icon" type="image/svg+xml" href="/icons/tabler/${icon}.svg"><link rel="stylesheet" href="/guides.css"><meta property="og:site_name" content="Vivlica"/>
<meta property="og:url" content="${url}"/>
<meta property="og:image" content="https://vivlica.com/og/default.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta name="twitter:card" content="summary_large_image"/>
${ld.map(o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n')}
</head>
<body data-concierge-section="${concierge}"><a href="#article" class="skip">本文へ移動</a><nav><div class="wrap"><a class="logo" href="/">✳ Vivlica</a><div class="links"><a href="/">商品価格比較</a><a href="/hikari/">光回線比較</a><a href="/securities/">証券・FX比較</a><a href="/guides/">選び方ガイド</a></div></div></nav>
<header class="hero"><div class="wrap"><div class="eyebrow">${eyebrow}</div><h1>${esc(title)}</h1><p class="note">PR（広告を含みます）：このガイドには広告リンクが含まれ、リンクを経由して申込みや口座開設が成立した場合、当サイトが報酬を受け取ることがあります。計算と掲載の順番に広告報酬は使用していません。</p><p class="lead">${lead}</p><p class="meta">Vivlica編集ガイド / 更新 ${updated} / ${checked}</p></div></header>
<div class="wrap layout"><main id="article"><article>${body}
<h2>出典</h2><ul>${sources.map(([label, href]) => `<li><a href="${href}" rel="noopener" target="_blank">${esc(label)}</a></li>`).join('')}</ul>
</article></main><aside aria-label="関連ガイド">${aside.map(([href, h, p, link]) => `<div class="card"><h2>${esc(h)}</h2><p>${esc(p)}</p><a href="${href}">${esc(link)}</a></div>`).join('')}</aside></div>
<footer><div class="wrap">© 2026 Vivlica。広告リンクを含む場合があります。広告に依存せず比較条件を説明します。 <a href="/">サイトトップ</a></div><p><a href="/about/">Vivlicaについて</a> · <a href="/editorial-policy/">比較・広告の方針</a> · <a href="/privacy/">プライバシー</a> · <a href="/guides/">選び方ガイド一覧</a></p></footer><script type="module" src="/src/shared/conciergeMount.jsx"></script><script type="module" src="/src/shared/adsenseGuide.js"></script></body></html>
`;
}

const HIKARI_ASIDE = [
  ['/hikari/', '光回線を条件で比べる', '住所の地域、スマホの会社、戸建てかマンションかで候補を絞れます。', '光回線比較へ'],
  ['/guides/hikari-compare/', 'NURO光・auひかり・ドコモ光の比べ方', '月額、提供エリア、セット割の順に整理しています。', '比べ方のガイドへ'],
  ['/guides/hikari-switch/', '光回線の乗り換え手順', '解約と開通の順番、工事日の決め方。', '乗り換えガイドへ'],
  ['/guides/hikari-moving/', '引っ越しの光回線の費用', 'ドコモ光の移転費用と、auひかりを続ける場合の条件。', '引っ越しのガイドへ'],
  ['/guides/', '選び方ガイド一覧', 'テーマ別にガイドをまとめています。', '選び方ガイド一覧へ'],
];

// ---------- pages ----------
export function hikariThreeYearPage() {
  const d = FACTS.docomo; const a = FACTS.au;
  const dTotal = docomoThreeYear(); const aTotal = auThreeYear();
  const lineRows = [0, 1, 2, 3, 4].map(n => {
    const r = withSetDiscount(n);
    const cheaper = r.docomo < r.au ? 'ドコモ光' : 'auひかり';
    return [`${n}回線`, yen(r.docomo), yen(r.au), `${cheaper}が${yen(Math.abs(r.docomo - r.au))}少ない`];
  });
  const body = `<h2>先に結論：スマホのセット割がなければauひかり、ドコモのスマホが2回線以上ならドコモ光が少なくなる計算</h2>
<p>戸建て・1ギガの標準プランで、月額と初期費用を36か月分足しました。スマホのセット割を使わない場合、auひかりのほうが${yen(dTotal - aTotal)}少なくなります。ドコモのスマホが家族で2回線以上あり、セット割の最大額が受けられる場合は、ドコモ光のほうが少なくなります。auひかりは提供されていない地域があるため、先に住所で申し込めるかを確認してください。</p>
<div class="endcta"><h3>公式サイトで住所と最新の料金を確認</h3><p>申込前に、提供エリアと工事費、キャンペーンの条件を公式で確認してください。</p>${cta('au-hikari', 'auひかりの公式サイト', { section: 'life', placement: 'guide-3y-top' })} ${cta('docomo-hikari', 'ドコモ光の公式サイト', { section: 'life', placement: 'guide-3y-top' })}</div>
<h2>36か月の総額（スマホのセット割なし）</h2>
<p>auひかりは2027年1月利用分から月額が改定されるため、2027年1月に使い始める場合の新しい料金で計算しています。</p>
${table('36か月の総額', ['項目', 'ドコモ光（タイプA・2年定期）', 'auひかり（ずっとギガ得・ネットのみ）'], [
  ['月額', `${yen(d.houseA)}（36か月同額）`, `1年目${yen(a.netOnly2027[0])}／2年目${yen(a.netOnly2027[1])}／3年目${yen(a.netOnly2027[2])}`],
  ['月額の36か月分', yen(d.houseA * 36), yen(a.netOnly2027.reduce((s, m) => s + m * 12, 0))],
  ['契約時の手数料', `契約事務手数料 ${yen(d.fee)}`, `新規登録料 ${yen(a.registration)}`],
  ['工事費', `${yen(d.construction)}（新規・代表例。土日祝は${yen(d.weekendConstruction)}加算）`, `初期費用${yen(a.initial)}は「初期費用相当額割引」の適用で0円`],
  ['<strong>36か月の総額</strong>', `<strong>${yen(dTotal)}</strong>`, `<strong>${yen(aTotal)}</strong>`],
])}
<p>auひかりの月額は、au one netの口座振替・クレジットカード割引などの割引を適用したときの金額です。ドコモ光の工事費は設備によって変わる場合があります。どちらもキャンペーンや工事費の割引は時期で変わるため、この計算には入れていません。</p>
<h2>スマホのセット割を入れた総額</h2>
<p>ドコモ光セット割は、ドコモ MAX・ドコモ ポイ活 MAXなどの対象プランで1回線あたり最大${yen(d.setDiscountMax)}／月です。auスマートバリューは、auバリューリンクプランなどの対象プランで1回線あたり${yen(a.setDiscount)}／月で、ネットと電話のセット利用が条件のため、auひかりは「ネット＋電話」の料金（1年目${yen(a.netPhone2027[0])}）で計算しています。電話を付けるとユニバーサルサービス料が別にかかります。</p>
${table('セット割の回線数別の36か月の総額', ['対象スマホの回線数', 'ドコモ光', 'auひかり', '差'], lineRows)}
<p>この表は、各社が公表している割引の最大額が36か月続いた場合の計算例です。割引額はスマホの料金プランで変わり、対象外のプランもあります。家族のスマホのプランを確認してから比べてください。</p>
<h2>エリアと申込前の確認</h2>
<ul><li><strong>auひかり。</strong>戸建ては東海・関西・沖縄では提供されていない地域が多く、住所での確認が先です。</li><li><strong>ドコモ光。</strong>フレッツ光の設備を使うため、全国の多くの地域で申し込めます。</li><li><strong>契約期間。</strong>ドコモ光は2年、auひかりは3年の自動更新です。途中で解約すると解約金がかかります（<a href="/guides/hikari-cancel-fee/">解約金と無料で解約できる月</a>）。</li></ul>
<div class="endcta"><h3>申込前に公式で条件を確認</h3><p>月額、工事費、セット割の条件は変わることがあります。申込前に公式サイトで確認してください。</p>${cta('au-hikari', 'auひかりの公式サイト', { section: 'life', placement: 'guide-3y-end' })} ${cta('docomo-hikari', 'ドコモ光の公式サイト', { section: 'life', placement: 'guide-3y-end' })}</div>`;
  return page({
    slug: 'hikari-3year-cost', short: 'ドコモ光とauひかりの3年総額',
    title: 'ドコモ光とauひかりの3年総額：戸建ての月額・工事費・セット割で計算',
    description: `ドコモ光とauひかり（戸建て・1ギガ）の36か月の総額を、公式の月額・工事費・手数料から計算。セット割なしならauひかり${yen(aTotal)}、ドコモ光${yen(dTotal)}。スマホの回線数別の計算表つき。`,
    eyebrow: 'COST CALCULATION', section: 'life', icon: 'layout-grid', concierge: 'life',
    lead: '光回線は月額だけでなく、工事費と手数料、スマホのセット割まで足すと順番が変わります。ドコモ光とauひかりの戸建てプランを、公式の料金で36か月分計算しました。',
    checked: `料金は${d.checkedAt}に各社の公式サイトで確認しました。申込みの可否と最終条件は各社の公式サイトで確認してください。`,
    body,
    sources: [['ドコモ光 料金プラン（NTTドコモ）', d.sourceUrl], ['auひかり ずっとギガ得プラン 料金（KDDI）', a.sourceUrl], ['auスマートバリュー（KDDI）', a.setDiscountUrl]],
    aside: HIKARI_ASIDE,
  });
}

export function auPriceRevisionPage() {
  const a = FACTS.au; const d = FACTS.docomo;
  const up = a.netOnly2027[0] - a.netOnlyNow;
  const switchCost = a.cancel + d.fee + d.construction;
  const body = `<h2>何が変わるか</h2>
<p>auひかりの「ずっとギガ得プラン」（戸建て）は、2027年1月利用分から月額が変わります。KDDIの料金ページでは、変わるのはネット利用料で、電話利用料とテレビ利用料は変わらないと案内されています。1年目の金額で比べると、ネットのみは${yen(a.netOnlyNow)}から${yen(a.netOnly2027[0])}へ、月${yen(up)}上がります。</p>
${table('ずっとギガ得プランの月額（戸建て・各種割引適用時）', ['プラン', '現在（1年目）', '2027年1月から 1年目', '2年目', '3年目以降'], [
  ['ネットのみ', yen(a.netOnlyNow), yen(a.netOnly2027[0]), yen(a.netOnly2027[1]), yen(a.netOnly2027[2])],
  ['ネット＋電話', yen(a.netPhoneNow), yen(a.netPhone2027[0]), yen(a.netPhone2027[1]), yen(a.netPhone2027[2])],
])}
<p>現在の料金の2年目・3年目以降の金額は、このページには載っていません。ここでは1年目どうしで差を出しています。</p>
<h2>乗り換えたほうが安くなるか</h2>
<p>月${yen(up)}の値上げは、36か月で${yen(up * 36)}です。一方、契約期間の途中で解約して別の回線に移ると、auひかりの契約解除料${yen(a.cancel)}に加えて、移る先の手数料と工事費がかかります。たとえばドコモ光（戸建て・新規）なら契約事務手数料${yen(d.fee)}と工事費${yen(d.construction)}（代表例）で、合計${yen(switchCost)}です。</p>
<p>この例では、値上げ分より乗り換えの費用のほうが大きくなります。乗り換えを考えるなら、契約解除料がかからない更新月（契約満了月・翌月・翌々月）に合わせるのが目安です。auひかりを引っ越し先でも続ける場合は、契約解除料はかかりません。</p>
<h2>これから申し込む人へ</h2>
<p>2027年1月以降は、新しい月額で比べます。初期費用${yen(a.initial)}は「初期費用相当額割引」の適用で0円になると案内されています（2025年7月1日以降の申込みが対象）。他の回線と36か月の総額で比べた計算は<a href="/guides/hikari-3year-cost/">ドコモ光とauひかりの3年総額</a>にあります。</p>
<div class="endcta"><h3>公式サイトで最新の料金を確認</h3><p>料金の改定内容と、住所で申し込めるかを公式で確認してください。</p>${cta('au-hikari', 'auひかりの公式サイト', { section: 'life', placement: 'guide-au-price-end' })} ${cta('docomo-hikari', 'ドコモ光の公式サイト', { section: 'life', placement: 'guide-au-price-end' })}</div>`;
  return page({
    slug: 'au-hikari-price-2027', short: 'auひかりの2027年1月の料金改定',
    title: 'auひかりの2027年1月の料金改定：いくら上がるか、乗り換えの損得',
    description: `auひかり ずっとギガ得プラン（戸建て）は2027年1月利用分からネット利用料が改定。1年目はネットのみ${yen(a.netOnlyNow)}→${yen(a.netOnly2027[0])}。36か月の値上げ分と、途中で乗り換える費用を公式の数字で比べます。`,
    eyebrow: 'PRICE CHANGE', section: 'life', icon: 'layout-grid', concierge: 'life',
    lead: 'auひかりの戸建てプランが2027年1月から値上げされます。いくら上がるのか、今すぐ乗り換えたほうが得なのかを、KDDIとドコモの公式の数字で計算しました。',
    checked: `料金は${a.checkedAt}に各社の公式サイトで確認しました。最終条件は公式サイトで確認してください。`,
    body,
    sources: [['auひかり ずっとギガ得プラン 料金（KDDI）', a.sourceUrl], ['ドコモ光 料金プラン（NTTドコモ）', d.sourceUrl]],
    aside: HIKARI_ASIDE,
  });
}

export function hikariCancelFeePage() {
  const d = FACTS.docomo; const a = FACTS.au; const n = FACTS.nuro;
  const nuroRows = [12, 24].map(m => [`${m}か月で解約`, yen(nuroConstructionLeft(m)), yen(n.cancel[0][2]), yen(nuroConstructionLeft(m) + n.cancel[0][2])]);
  const body = `<h2>3回線の契約解除料と無料で解約できる月</h2>
<p>3回線とも、契約期間は自動で更新され、更新月以外に解約すると契約解除料がかかります。契約解除料がかからないのは、どれも契約満了月・翌月・翌々月の3か月間です。</p>
${table('契約解除料（税込）', ['回線・プラン', '契約期間', '契約解除料'], [
  ['ドコモ光 1ギガ（戸建て）', '2年', yen(d.cancel.house)],
  ['ドコモ光 1ギガ（マンション）', '2年', yen(d.cancel.mansion)],
  ['ドコモ光 10ギガ', '2年', yen(d.cancel.tenGiga)],
  ['auひかり ずっとギガ得プラン', '3年', yen(a.cancel)],
  ...n.cancel.map(([p, t, v]) => [p, t, yen(v)]),
])}
<p>ドコモ光の金額は2022年7月1日以降に申し込んだ場合です。auひかりは、引っ越し先でもauひかりを続ける場合は契約解除料がかかりません。</p>
<h2>見落としやすい「工事費の残り」</h2>
<p>NURO 光(H)・(M)の基本工事費${yen(n.construction.total)}は${n.construction.months}回払いで、毎月同じ額が割引されるため、${n.construction.months}か月使えば実質0円になります。途中で解約すると割引が終わり、残りを一括で請求されます。</p>
${table('NURO 光(H)を途中で解約した場合', ['解約の時期', '工事費の残り', '契約解除料', '合計'], nuroRows)}
<p>工事費の残りは、1か月目${yen(n.construction.first)}、2か月目以降${yen(n.construction.rest)}の支払いが済んだとして計算しています。auひかりの初期費用（35回払いを選んだ場合）の途中解約時の扱いは、公式で確認してください。</p>
<h2>乗り換えの順番</h2>
<ol><li>今の回線の契約満了月を、契約内容の通知や会員ページで確認する。</li><li>新しい回線の開通日を先に決め、開通してから今の回線を解約する。</li><li>工事費を分割で払っている場合は、残りの額を確認する。</li></ol>
<p>詳しい手順は<a href="/guides/hikari-switch/">光回線の乗り換え手順</a>にまとめています。</p>
<div class="endcta"><h3>乗り換え先の条件を公式で確認</h3><p>契約期間と解約金、工事費の扱いは申込前に公式で確認してください。</p>${cta('docomo-hikari', 'ドコモ光の公式サイト', { section: 'life', placement: 'guide-cancel-end' })} ${cta('au-hikari', 'auひかりの公式サイト', { section: 'life', placement: 'guide-cancel-end' })} ${cta('nuro-hikari', 'NURO 光の公式サイト', { section: 'life', placement: 'guide-cancel-end' })}</div>`;
  return page({
    slug: 'hikari-cancel-fee', short: '光回線の解約金と無料で解約できる月',
    title: '光回線の解約金と無料で解約できる月：ドコモ光・auひかり・NURO 光',
    description: 'ドコモ光・auひかり・NURO 光の契約解除料、契約期間、無料で解約できる更新月を公式の数字で一覧に。NURO 光を途中で解約したときの工事費の残りも計算しました。',
    eyebrow: 'SWITCHING COST', section: 'life', icon: 'layout-grid', concierge: 'life',
    lead: '光回線の乗り換えで一番かかりやすいのは、契約解除料と工事費の残りです。3回線の金額と、解約金がかからない月を並べました。',
    checked: `金額は${d.checkedAt}に各社の公式サイトで確認しました。最終条件は公式サイトで確認してください。`,
    body,
    sources: [['ドコモ光 料金プラン（NTTドコモ）', d.sourceUrl], ['auひかり ずっとギガ得プラン 料金（KDDI）', a.sourceUrl], ['NURO 光 無料解約期間を知りたい（ソニーネットワークコミュニケーションズ）', n.sourceUrl], ['NURO 光 工事費の割引があるか知りたい', n.constructionUrl]],
    aside: HIKARI_ASIDE,
  });
}

export const FEE_AMOUNTS = [30000, 50000, 100000, 200000, 300000, 500000, 600000, 1000000, 1500000, 2000000, 3000000, 5000000];
export const FEE_SCENARIOS = [
  ['10万円の売買を1日に5回', 100000, 5],
  ['20万円の売買を1日に3回', 200000, 3],
  ['30万円の売買を1日に1回', 300000, 1],
  ['100万円の売買を1日に1回', 1000000, 1],
];

export function stockFeePage() {
  const d = FACTS.dmm; const m = FACTS.matsui;
  const rows = FEE_AMOUNTS.map(v => [yen(v), yen(dmmFee(v)), yen(matsuiFee(v))]);
  const scen = FEE_SCENARIOS.map(([label, each, times]) => {
    const dm = dmmFee(each) * times; const ma = matsuiFee(each * times);
    return [label, yen(dm), yen(ma), dm === ma ? '同じ' : `${dm < ma ? 'DMM 株' : '松井証券'}が${yen(Math.abs(dm - ma))}少ない`];
  });
  const body = `<h2>先に結論：1日の売買が合計50万円までなら松井証券は0円、それを超えるとDMM 株が少なくなりやすい</h2>
<p>DMM 株は1回の売買ごと、松井証券は1日の売買代金の合計で手数料が決まります。1日の合計が50万円以下なら松井証券は0円です。1回の売買が50万円を超えるとDMM 株のほうが少なくなります。どちらもNISA口座の売買手数料は0円です。</p>
<div class="endcta"><h3>公式サイトで最新の手数料を確認</h3><p>手数料は変わることがあります。口座を開く前に公式で確認してください。</p>${cta('dmm-kabu', 'DMM 株の公式サイト', { section: 'securities', placement: 'guide-fee-calc-top' })} ${cta('matsui', '松井証券の公式サイト', { section: 'securities', placement: 'guide-fee-calc-top' })}</div>
<h2>1回の売買金額ごとの手数料（日本株・現物・税込）</h2>
<p>1日に1回だけ売買した場合の手数料です。</p>
${table('売買金額ごとの手数料', ['売買金額', 'DMM 株（1約定ごと）', '松井証券（1日の合計）'], rows)}
<h2>1日に何回か売買した場合</h2>
${table('売買の回数別の手数料', ['1日の売買', 'DMM 株', '松井証券', '差'], scen)}
<p>DMM 株は回数を重ねるほど手数料が増え、松井証券は合計が50万円以下なら何回でも0円です。合計が50万円を超えると100万円ごとに1,100円になるため、1回あたりの金額が大きい人はDMM 株のほうが少なくなります。</p>
<h2>そのほかの違い</h2>
${table('そのほかの手数料', ['項目', 'DMM 株', '松井証券'], [
  ['信用取引', '金額にかかわらず0円', '現物と同じボックスレート（1日の合計）。一日信用はネットの日計りで0円'],
  ['25歳以下', '同じ料金表', '金額にかかわらず無料（26歳になる月の最終営業日まで）'],
  ['NISA', '日本株・米国株の売買手数料0円', '売買手数料0円'],
  ['米国株', '約定代金の0.495%、上限22米ドル。為替は1ドルあたり25銭（片道）', '約定代金の0.495%、上限22米ドル。為替の手数料は公式で確認'],
])}
<p class="note">株式は価格の変動により投資元本を割り込む（元本割れ）可能性があります。元本や収益が保証された商品ではありません。このページは手数料の計算で、特定の銘柄や売買を勧めるものではありません。</p>
<div class="endcta"><h3>口座を開く前に公式で確認</h3><p>手数料のほか、取扱商品とリスクの説明を公式サイトで確認してください。</p>${cta('dmm-kabu', 'DMM 株の公式サイト', { section: 'securities', placement: 'guide-fee-calc-end' })} ${cta('matsui', '松井証券の公式サイト', { section: 'securities', placement: 'guide-fee-calc-end' })}</div>`;
  return page({
    slug: 'stock-fee-calculator', short: 'DMM 株と松井証券の手数料を金額別に計算',
    title: 'DMM 株と松井証券の手数料を金額別に計算：1日の売買回数で変わる',
    description: 'DMM 株（1約定ごと）と松井証券（1日の合計）の日本株の手数料を、売買金額と1日の回数ごとに公式の料金表から計算。信用取引、25歳以下、NISA、米国株の違いも一覧に。',
    eyebrow: 'FEE CALCULATION', section: 'securities', icon: 'chart-bar', concierge: 'securities',
    lead: '証券口座の手数料は、計算の単位が「1回ごと」か「1日の合計」かで順番が入れ替わります。DMM 株と松井証券の公式の料金表から、金額と回数ごとに計算しました。',
    checked: `手数料は${d.checkedAt}に各社の公式サイトで確認しました。最終条件は公式サイトで確認してください。`,
    body,
    sources: [['DMM 株 手数料（DMM.com証券）', d.sourceUrl], ['松井証券 手数料', m.sourceUrl]],
    aside: [
      ['/securities/', '証券口座・FX口座比較', '株式・NISA口座とFX・CFDを分けて条件を比較。', '証券口座・FX口座を比べる'],
      ['/guides/securities-fees/', '証券口座の手数料と取扱商品の比べ方', '手数料体系と取扱商品の確認ポイント。', '比べ方のガイドへ'],
      ['/guides/nisa-guide/', '新NISAの証券口座の選び方', '関連ガイドで観点を整理しています。', '新NISAの証券口座の選び方へ'],
      ['/guides/', '選び方ガイド一覧', 'テーマ別にガイドをまとめています。', '選び方ガイド一覧へ'],
    ],
  });
}


// 「重要事項同意月を含む12ヵ月後」を、同意月を1か月目として数えた月で示す（例示）。
export function fletsClaimExample(year, month) {
  const n = FACTS.fletsCashback.claimMonth - 1;
  const claim = new Date(Date.UTC(year, month - 1 + n, 1));
  const paid = new Date(Date.UTC(year, month - 1 + n + 1, 1));
  const f = d => `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月`;
  return { claim: f(claim), paid: `${f(paid)}末` };
}

export function fletsCashbackPage() {
  const c = FACTS.fletsCashback; const o = FACTS.nttEastOffice;
  const tierRows = c.tiers.map(([cond, amount], i) => [`${'①②③'[i]}`, esc(cond), yen(amount)]);
  const ex = fletsClaimExample(2026, 12);
  const body = `<h2>先に結論：最大79,000円は、法人・SOHO・個人事業主向けの申込みで、電話とオプションまで付けた場合の金額</h2>
<p>79,000円になるのは、フレッツSOHOにYahoo!BB、電話エースプラン、24時間出張修理オプションまで付けた組み合わせだけです。インターネットとプロバイダだけなら15,000円です。受け取りは申込みのおよそ1年後で、${c.useMonths}か月の利用が条件です。</p>
<p>このキャンペーンはNTTではなく、販売代理店の${esc(c.seller)}が自社サイトからの申込みに付けている特典です。対象として書かれているのは「${esc(c.target)}」で、一般の家庭が対象かどうかは書かれていません。</p>
<h2>キャッシュバックの金額と組み合わせ</h2>
${table('キャッシュバックの区分', ['区分', '申し込む組み合わせ（販売店の表記）', 'キャッシュバック'], tierRows)}
<p>①と③の差は64,000円です。差は、電話エースプランと24時間出張修理オプションを付けるかどうかです。この2つの月額は販売店のページに書かれていないため、申込前に月額を聞き、24か月分の支払いと比べてください。</p>
<h2>受け取るまでの流れ</h2>
<ol><li>販売店サイトのキャッシュバック申し込みフォームから新規で申し込む。</li><li>開通し、料金の支払いが確定すると、申請フォームのURLが届く。</li><li>重要事項に同意した月を含めて12か月後の1か月間に、アンケートと振込先を申請する。</li><li>申請した月の翌月末に振り込まれる。</li></ol>
${table('いつ受け取れるか（計算例）', ['重要事項に同意した月', '申請する月（同意月を1か月目と数えた場合）', '振込'], [['2026年12月', ex.claim, ex.paid]])}
<p>申請期間を過ぎると対象外です。数え方は販売店の表記「重要事項同意月を含む12ヵ月後」を、同意月を1か月目として当てはめた例です。申込時に販売店で確認してください。</p>
<h2>対象外になる場合</h2>
<ul><li>申請後の利用確認の時点で、フレッツ光が開通していない、または解約している。</li><li>同時に申し込んだプロバイダや映像サービスが、つながっていない、または支払いが確定していない。</li><li>申請期間を過ぎた。</li><li>利用開始月を1か月目として${c.useMonths}か月の利用を約束できない。</li></ul>
<h2>月額の目安：NTT東日本の法人向けフレッツ光</h2>
<p>NTT東日本の法人向けページに載っている月額です（税込）。販売店の「フレッツSOHO」がどの料金プランにあたるかは書かれていないため、申込前に確認してください。プロバイダ料金は別にかかります。</p>
${table('NTT東日本 法人向けフレッツ光の月額', ['プラン', 'スタンダード（24時間サポート）', 'ライト（7〜22時サポート）'], o.plans.map(([n, a, b]) => [esc(n), yen(a), yen(b)]))}
<p>初期費用は契約料${yen(o.contract)}と、標準的な工事で${yen(o.constructionWeb)}（NTT東日本のサイトから申し込んだ場合）または${yen(o.constructionOther)}（それ以外から申し込んだ場合）です。</p>
<h2>申し込む前に聞いておくこと</h2>
<ul><li>電話エースプランと24時間出張修理オプションの月額と、外せる時期</li><li>Yahoo!BBの月額</li><li>「フレッツSOHO」がNTTのどの料金プランにあたるか</li><li>個人の家庭でも対象になるか</li></ul>
<p>個人の家庭で光回線を選ぶ場合は、<a href="/guides/hikari-3year-cost/">ドコモ光とauひかりの3年総額</a>や<a href="/hikari/">光回線の比較</a>で月額とセット割から比べられます。</p>
<div class="endcta"><h3>条件を販売店のページで確認</h3><p>キャンペーンは予告なく終わったり変わったりすることがあります。申込前に販売店のページで条件を確認してください。</p>${cta('flets-hikari', 'フレッツ光のキャンペーン（販売代理店のページ）', { section: 'life', placement: 'guide-flets-cb-end' })}</div>`;
  return page({
    slug: 'flets-hikari-cashback', short: 'フレッツ光のキャッシュバック最大79,000円の条件',
    title: 'フレッツ光のキャッシュバック最大79,000円の条件：対象・組み合わせ・受け取る時期',
    description: '販売代理店のフレッツ光キャッシュバック（最大79,000円）の対象、金額ごとの組み合わせ、24か月の利用条件、申請期間と振込時期を、販売店とNTT東日本のページから整理しました。',
    eyebrow: 'CAMPAIGN TERMS', section: 'life', icon: 'layout-grid', concierge: 'life',
    lead: '「最大79,000円」の内訳と、受け取るまでの条件を販売店のページから整理しました。法人・SOHO・個人事業主の方が、申込前に確かめる点をまとめています。',
    checked: `${c.checkedAt}に販売店のページ（【${c.pageAsOf}現在】の表記）とNTT東日本の法人向け料金ページで確認しました。最終条件は申込前に確認してください。`,
    body,
    sources: [[`キャッシュバックキャンペーン NTT東日本エリア（${c.seller}）`, c.eastUrl], [`キャッシュバックキャンペーン NTT西日本エリア（${c.seller}）`, c.westUrl], [`運営会社情報（${c.seller}）`, c.companyUrl], ['フレッツ光 料金（NTT東日本 法人のお客さま）', o.sourceUrl]],
    aside: HIKARI_ASIDE,
  });
}

export const SEASONAL_UPDATED = '2026-12-22';

export function hikariMovingPage() {
  const m = FACTS.docomoMove; const a = FACTS.auMove; const d = FACTS.docomo; const au = FACTS.au;
  const docomoRows = [
    ['同じNTT東日本・西日本のエリア内／工事の人が来る', yen(m.fee), yen(m.inAreaVisit), yen(m.fee + m.inAreaVisit)],
    ['同じエリア内／工事の人が来ない', yen(m.fee), yen(m.inAreaNoVisit), yen(m.fee + m.inAreaNoVisit)],
    ['東日本と西日本をまたぐ／工事の人が来る', yen(m.fee), yen(m.crossArea), yen(m.fee + m.crossArea)],
  ];
  const body = `<h2>先に結論：ドコモ光は引っ越し先でも続けると${yen(m.fee + m.inAreaNoVisit)}〜${yen(m.fee + m.crossArea)}、解約すると戸建てで${yen(d.cancel.house)}</h2>
<p>ドコモ光を引っ越し先で続ける「移転」は、事務手数料${yen(m.fee)}と工事料です。工事料は、工事の人が来るかどうかと、NTT東日本・西日本のエリアをまたぐかどうかで変わります。解約して別の回線にする場合は、更新月以外なら契約解除料がかかります。</p>
<p>auひかりは、引っ越し先でもauひかりを続ければ契約解除料がかかりません。手続きに1か月ほどかかると案内されているため、引っ越し日が決まったら早めに申し込むのが安全です。</p>
<h2>ドコモ光を続ける場合（移転）</h2>
${table('ドコモ光の移転にかかる費用（税込・最大額）', ['条件', '移転事務手数料', '工事料', '合計'], docomoRows)}
<ul><li>工事料は、そのエリアでかかる最大のインターネット工事料です。設備によって安くなる場合があります。</li><li>工事の人が来るかどうかは、契約内容と引っ越し先の設備で決まります。</li><li>ひかり電話やテレビのオプションを引っ越し先でも使う場合は、別に工事料がかかります。</li><li>工事日は申込みから最短でおおむね2週間〜1か月です。工事のキャンセルや日の変更は、工事の7日前の午後8時までに連絡します。</li></ul>
<h2>auひかりを続ける場合</h2>
<p>auひかりの引っ越し手続きのページには、初期費用（工事費を含む）と登録料が載っています。</p>
${table('auひかりの引っ越し手続きページに載っている費用（税込）', ['項目', 'ホーム（戸建て）', 'マンション'], [
  ['初期費用（工事費を含む）', yen(a.initialHouse), yen(a.initialMansion)],
  ['サービス登録料', yen(a.registration), yen(a.registration)],
  ['土日祝日の工事の割増', yen(a.weekendHouse), '―'],
])}
<ul><li>引っ越し先でも対象のプラン（ずっとギガ得プランなど）を続ければ、契約解除料はかかりません。</li><li>同じプロバイダでホームまたはマンションを続ける場合は、今の住所の初期費用の残りが割引されます（一括型は除く）。条件は「お引っ越しサポート特典」の案内で確認してください。</li><li>手続きには1か月ほどかかり、その間はつながらない期間が出ることがあります。</li></ul>
<h2>続けるか、乗り換えるか</h2>
<p>引っ越しは回線を選び直すきっかけになります。比べるときは次の順番で見ます。</p>
<ol><li><strong>引っ越し先で申し込める回線を確かめる。</strong>マンションは建物の設備で使える回線が決まります。</li><li><strong>続けた場合の費用を出す。</strong>ドコモ光は上の表の合計、auひかりは初期費用と登録料です。</li><li><strong>乗り換えた場合の費用を出す。</strong>今の回線の契約解除料（ドコモ光の戸建て${yen(d.cancel.house)}、マンション${yen(d.cancel.mansion)}、auひかり ずっとギガ得プラン${yen(au.cancel)}）と、新しい回線の工事費・手数料を足します。</li><li><strong>月額とスマホのセット割を3年分で比べる。</strong>初期費用の差は、月額の差が数か月分あれば埋まることがあります。</li></ol>
<p>月額と工事費を3年分で並べた計算は<a href="/guides/hikari-3year-cost/">ドコモ光とauひかりの3年総額</a>、解約金と無料で解約できる月は<a href="/guides/hikari-cancel-fee/">光回線の解約金</a>にまとめています。</p>
<h2>引っ越しの何日前に何をするか</h2>
<ol><li>引っ越し日と新しい住所が決まったら、すぐに今の回線の会員ページか窓口で移転を申し込む（または新しい回線に申し込む）。</li><li>工事日を、引っ越し日以降で決める。立ち会いが必要な場合は日程を空けておく。</li><li>今の住所で使っていた機器は、案内に従って返す。返さないと機器代がかかる場合があります。</li></ol>
<div class="endcta"><h3>引っ越し先で申し込める回線を公式で確認</h3><p>提供エリアと最終条件は、各社の公式サイトで確認してください。</p>${cta('docomo-hikari', 'ドコモ光の公式サイト', { section: 'life', placement: 'guide-moving-end' })} ${cta('au-hikari', 'auひかりの公式サイト', { section: 'life', placement: 'guide-moving-end' })} ${cta('nuro-hikari', 'NURO 光の公式サイト', { section: 'life', placement: 'guide-moving-end' })}</div>`;
  return page({
    slug: 'hikari-moving', short: '引っ越しの光回線の費用',
    title: '引っ越しの光回線はいくらかかる？ドコモ光・auひかりの移転費用と乗り換えの判断',
    description: 'ドコモ光の移転事務手数料と工事料、auひかりの引っ越し手続きの費用と契約解除料がかからない条件を、各社の公式ページの数字で整理しました。続けるか乗り換えるかを決める順番も。',
    eyebrow: 'MOVING', section: 'life', icon: 'layout-grid', concierge: 'life', updated: SEASONAL_UPDATED,
    lead: '引っ越しで光回線にかかるのは、移転の手数料と工事料、または解約金と新しい回線の工事費です。ドコモ光とauひかりの金額を、公式の引っ越し手続きページから並べました。',
    checked: `金額は${m.checkedAt}に各社の引っ越し手続きのページで確認しました。最終条件は公式サイトで確認してください。`,
    body,
    sources: [['お引越し（移転）のお手続き（NTTドコモ）', m.sourceUrl], ['auひかり 引っ越しの手続き（KDDI）', a.sourceUrl], ['ドコモ光 料金プラン（NTTドコモ）', d.sourceUrl], ['auひかり ずっとギガ得プラン 料金（KDDI）', au.sourceUrl]],
    aside: HIKARI_ASIDE,
  });
}

const SECURITIES_ASIDE = [
  ['/securities/', '証券口座を比べる', '手数料、NISAの取扱い、取扱商品を出典つきで並べています。', '証券口座の比較へ'],
  ['/guides/nisa-growth/', '成長投資枠とつみたて投資枠の違い', '年間投資枠、対象商品、非課税保有限度額。', '枠の違いのガイドへ'],
  ['/guides/nisa-howto/', 'NISA口座の開設手順', '1人1口座の決まりと、金融機関の変更。', '開設手順のガイドへ'],
  ['/guides/', '選び方ガイド一覧', 'テーマ別にガイドをまとめています。', '選び方ガイド一覧へ'],
];

export function kodomoNisaPage() {
  const k = FACTS.kodomoNisa;
  const years = k.lifetime / k.annual;
  const body = `<h2>先に結論：${k.start}から0〜17歳もNISA口座を作れる。使えるのはつみたて投資枠だけで、年${yen(k.annual)}まで</h2>
<p>金融庁によると、${k.start}からNISAの「つみたて投資枠」の年齢要件がなくなり、0歳から17歳までの未成年者もNISA口座を開設できるようになります。「こどもNISA」と呼ばれることがありますが、金融庁の特設サイトではこの名前は使っていません。</p>
<p>大人のNISAとの違いは、金額の上限と、お金を引き出せる時期です。12歳になるまでは、災害などのやむを得ない場合を除いて引き出せません。</p>
<h2>大人のNISAとの違い</h2>
${table('未成年者と18歳以上のNISA（金融庁の案内）', ['項目', '0〜17歳', '18歳以上'], [
  ['使える枠', 'つみたて投資枠だけ', 'つみたて投資枠と成長投資枠'],
  ['年間投資枠', yen(k.annual), `つみたて${yen(k.adultTsumitate)}＋成長${yen(k.adultGrowth)}`],
  ['非課税保有限度額', yen(k.lifetime), yen(k.adultLifetime)],
  ['引き出し', `${k.withdrawAge}歳になるまでは原則できない`, 'いつでもできる'],
])}
<p>年${yen(k.annual)}を毎年上限まで使うと、${years}年で非課税保有限度額の${yen(k.lifetime)}に届きます。0歳の年に始めた場合、9歳の年に上限に届く計算です。</p>
<h2>引き出せる時期と条件</h2>
<ul><li><strong>12歳になるまで：</strong>災害などのやむを得ない場合を除き、引き出せません。</li><li><strong>12歳から17歳まで：</strong>一定の要件のもとで引き出せます。税制改正大綱では、子どものために使うこと、子ども本人の書面での同意、親権者などが金融機関に申出書を出すことが要件として書かれています。</li><li><strong>18歳から：</strong>大人のNISAと同じ扱いになります。</li></ul>
<p>口座を管理するのは親権者などです。子どもの名前の口座でも、運用の判断と手続きは親権者などが行います。</p>
<h2>証券会社での受付の例：松井証券</h2>
<p>松井証券は${k.matsuiReservationFrom}から口座開設の予約受付をしています。税務署の審査など手続きの一部は${k.start}からです。親権者が松井証券に総合口座を持っていない場合は、先に親権者の口座を作る必要があります。</p>
<ul><li>買えるのは、つみたて投資枠の対象の投資信託だけで、積立で買います。ETFとREITは対象外です。</li><li>購入時の手数料は無料です。持っている間は信託報酬などがかかります。</li><li>口座は1人1口座で、別の金融機関に移すことはできません。</li></ul>
<p>ほかの証券会社の受付状況や対象の投資信託は、各社の案内で確認してください。投資信託は元本が保証されず、値下がりすることがあります。</p>
<h2>始める前に決めておくこと</h2>
<ol><li><strong>どの金融機関で作るか。</strong>あとから変更できないため、取扱う投資信託の数と積立の最低額を先に確かめます。</li><li><strong>毎月いくら積み立てるか。</strong>年${yen(k.annual)}を12か月で割ると月${yen(k.annual / 12)}です。上限まで使う必要はありません。</li><li><strong>いつ使うお金か。</strong>12歳までは引き出せないため、それより前に使う予定のお金は預金などに分けておきます。</li></ol>
<div class="endcta"><h3>受付状況と対象の投資信託を公式で確認</h3><p>口座開設の条件と取扱商品は、申込前に公式で確認してください。</p>${cta('matsui', '松井証券の公式サイト', { section: 'securities', placement: 'guide-kodomo-nisa-end' })}</div>`;
  return page({
    slug: 'kodomo-nisa-2027', short: '未成年のNISA（2027年1月から）',
    title: '2027年1月から0歳でもNISA：年60万円・12歳まで引き出せない・始め方',
    description: '2027年1月から0〜17歳もNISAのつみたて投資枠を使えます。年間投資枠60万円、非課税保有限度額600万円、12歳からの引き出しの条件を、金融庁と松井証券の案内で整理しました。',
    eyebrow: 'NISA 2027', section: 'securities', icon: 'chart-bar', concierge: 'securities', updated: SEASONAL_UPDATED,
    lead: '2027年1月から、未成年者もNISA口座を開設できるようになります。大人のNISAとの違い、引き出せる時期、始める前に決めておくことを、金融庁の案内を出典にまとめました。',
    checked: `${k.checkedAt}に金融庁のNISA特設ウェブサイトと松井証券の案内で確認しました。投資の勧誘を目的としたものではありません。`,
    body,
    sources: [['NISAを知る（金融庁 NISA特設ウェブサイト）', k.fsaUrl], ['令和8（2026）年度税制改正について（金融庁）', k.fsaReformUrl], ['「こどもNISA」のお申込みを受け付けます（松井証券）', k.matsuiNewsUrl], ['こどもNISA 取引ルール（松井証券）', k.matsuiRuleUrl]],
    aside: SECURITIES_ASIDE,
  });
}

export const YEAR_TURN_UPDATED = '2026-12-25';

export function nisaYearTurnPage() {
  const t = FACTS.nisaYearTurn; const k = FACTS.kodomoNisa;
  const body = `<h2>先に結論：2027年の枠は、受渡日が2027年になる取引から使える</h2>
<p>NISAの年間投資枠（つみたて${yen(k.adultTsumitate)}・成長${yen(k.adultGrowth)}）は、買付けの受渡日がどの年になるかで、どちらの年の枠を使うかが決まります。日本株は約定の2営業日後が受渡日のため、年末の数日の取引から翌年の枠になります。</p>
<p>松井証券の案内では、日本株は${t.jpLast2026}の取引分までが2026年の枠、${t.jpFirst2027}の取引分からが2027年の枠です。</p>
<h2>年の切り替わり（松井証券の案内）</h2>
${table('2026年の枠と2027年の枠の境目', ['商品', '2026年の枠', '2027年の枠'], [
  ['日本株（現物）', `${t.jpLast2026}の取引分まで`, `${t.jpFirst2027}の取引分から`],
  ['米国株（現物）', `現地${t.usLast2026}の取引分まで`, `現地${t.usFirst2027}の取引分から`],
  ['投資信託', 'ファンドごとに違う', 'ファンドごとに違う'],
])}
<ul><li>投資信託は受渡日がファンドごとに違うため、境目の日もファンドによって変わります。各社の案内で、ファンドごとの受渡日を確かめてください。</li><li>松井証券で2027年に新しくNISA口座を作る場合、2027年の枠の積立設定と買い注文は${t.newAccountOrdersFrom}以降に出せます。</li><li>境目の日は証券会社や市場の休みで変わることがあります。ほかの証券会社は各社の案内で確認してください。</li></ul>
<h2>売った分の枠は翌年に戻る</h2>
<p>金融庁のQ&amp;Aでは、NISA口座の商品を売ると、その商品の簿価（買ったときの金額）の分だけ、非課税保有限度額（${yen(k.adultLifetime)}）の枠を翌年以降に使い直せるとしています。2026年に売った分は、2027年から使えます。同じ年のうちには戻りません。</p>
<h2>1月に確かめること</h2>
<ol><li><strong>積立の設定が2027年の枠で動くか。</strong>松井証券では、受渡日が2027年になる積立は2027年の枠を使います。増額の設定がある場合は、積立設定一覧の「次回予定日」が2027年の日付になっているかを確かめます。</li><li><strong>2027年の枠をどう配分するか。</strong>つみたて投資枠と成長投資枠を合わせて年${yen(k.adultTsumitate + k.adultGrowth)}までです。上限まで使う必要はありません。</li><li><strong>金融機関を変えるか。</strong>変える場合は、2027年の枠で1回でも買付けをする前に手続きを済ませます。その年の枠を使うと、その年のうちは変更できません。</li></ol>
<p>枠の違いは<a href="/guides/nisa-growth/">成長投資枠とつみたて投資枠の違い</a>、口座の開き方は<a href="/guides/nisa-howto/">NISA口座の開設手順</a>にまとめています。投資信託や株式は元本が保証されず、値下がりすることがあります。</p>
<div class="endcta"><h3>年末年始の取引日程を公式で確認</h3><p>枠の境目と積立の扱いは、各社の案内で確認してください。</p>${cta('matsui', '松井証券の公式サイト', { section: 'securities', placement: 'guide-nisa-year-end' })} ${cta('dmm-kabu', 'DMM 株の公式サイト', { section: 'securities', placement: 'guide-nisa-year-end' })}</div>`;
  return page({
    slug: 'nisa-2027-start', short: '2027年のNISA枠はいつから',
    title: '2027年のNISA枠はいつから使える？日本株は12月29日の取引分から',
    description: 'NISAの年間投資枠は受渡日の年で決まります。日本株・米国株・投資信託で2027年の枠が使える日、売った分の枠が戻る時期、1月に確かめる積立の設定を、松井証券と金融庁の案内で整理しました。',
    eyebrow: 'NISA 2027', section: 'securities', icon: 'chart-bar', concierge: 'securities', updated: YEAR_TURN_UPDATED,
    lead: '年末年始は、どの取引から2027年のNISA枠になるかが分かりにくい時期です。受渡日で決まる仕組みと、松井証券が案内している境目の日をまとめました。',
    checked: `${t.checkedAt}に松井証券の案内（2026年9月17日）と金融庁のNISA特設ウェブサイトで確認しました。投資の勧誘を目的としたものではありません。`,
    body,
    sources: [['「NISA」の準備はお済みですか？～2026年→2027年～（松井証券）', t.matsuiUrl], ['NISAに関するQ&A（金融庁）', t.fsaQaUrl], ['NISAを知る（金融庁 NISA特設ウェブサイト）', k.fsaUrl]],
    aside: SECURITIES_ASIDE,
  });
}

export const PAGES = {
  'hikari-3year-cost': hikariThreeYearPage,
  'au-hikari-price-2027': auPriceRevisionPage,
  'hikari-cancel-fee': hikariCancelFeePage,
  'stock-fee-calculator': stockFeePage,
  'flets-hikari-cashback': fletsCashbackPage,
  'hikari-moving': hikariMovingPage,
  'kodomo-nisa-2027': kodomoNisaPage,
  'nisa-2027-start': nisaYearTurnPage,
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [slug, render] of Object.entries(PAGES)) {
    const out = join(ROOT, 'guides', slug, 'index.html');
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, render());
    console.log('wrote', out);
  }
}
