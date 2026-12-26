import SiteFooter from '../shared/SiteFooter.jsx';
import AdSlot from '../shared/AdSlot.jsx';
import { useMemo, useRef, useState } from 'react';
import DecisionBar from '../shared/DecisionBar.jsx';
import SiteHeader from '../shared/SiteHeader.jsx';
import SiteConcierge from '../shared/SiteConcierge.jsx';
import { recordOutboundClick } from '../shared/outboundClient.js';
import { CARD_SERVICES, CHECKED_AT, HIKARI_SERVICES, HOKEN_SERVICES, SIM_SERVICES } from './catalog.js';
import { detailValue } from './freshness.js';
import { rankCards, rankHikari, rankSim, sortByMonthlyPrice, sortCardsByFee, sortCardsByRate } from './score.js';
import { serviceLink } from './affiliate.js';
import { AREA_PAGES, CARD_DETAIL_PAGES, HIKARI_DETAIL_PAGES, SIM_DETAIL_PAGES, SIM_PAIRS } from './pages.js';
import SavingsPlanner from './SavingsPlanner.jsx';
import { selectorAnswers } from './selectorState.js';
import { recordFunnelEvent } from '../shared/outboundClient.js';
import './services.css';

const ENV = import.meta.env;
const yen = n => n.toLocaleString('ja-JP') + '円';

const CATEGORY_PAGES = {
  sim: {
    path: '/sim/', kicker: 'MOBILE PLAN', title: '格安SIM・スマホ料金比較', h1: ['毎月のスマホ代を、', '使い方に合わせて最安に。'],
    lead: 'データ量・通話・店舗サポートを選ぶと、主要9社の公式料金から、条件への適合度が高い順に並べます。並び替えで価格の安い順にもできます。',
    questions: [
      { id: 'usage', label: '毎月のデータ量', options: [['3', '〜3GB（あまり使わない）'], ['10', '〜10GB（SNS・地図）'], ['30', '〜30GB（動画もよく見る）'], ['unlimited', '無制限・大容量']] },
      { id: 'calls', label: '通話', options: [['few', 'ほとんどしない'], ['5min', '短い通話が多い'], ['unlimited', '長電話もする']] },
      { id: 'support', label: 'サポート', options: [['online', 'オンラインでOK'], ['store', '店舗で相談したい']] },
      { id: 'carrier', label: '自宅の光回線', options: [['none', 'なし・わからない'], ['au', 'au系（auひかり等）'], ['softbank', 'ソフトバンク系']] },
    ],
    rank: rankSim, priceLabel: row => (row.monthly !== null ? `月額 ${yen(row.monthly)}` : '公式で確認'),
    sorts: [
      { id: 'fit', label: 'おすすめ順（適合度）' },
      { id: 'price', label: '価格の安い順', apply: sortByMonthlyPrice, caption: '選択したデータ量に合う掲載プランの月額が安い順です。合うプランが掲載されていないサービスは末尾に並びます。' },
    ],
    note: '料金は税込・割引前の基本料金です（通話料・オプション・端末代は含みません）。',
  },
  hikari: {
    path: '/hikari/', kicker: 'HOME INTERNET', title: '光回線比較', h1: ['光回線は、', 'スマホとのセット割で選ぶ。'],
    lead: '住まい・地域・使っているスマホから、セット割と提供エリアに合う光回線を並べます。',
    questions: [
      { id: 'housing', label: '住まい', options: [['house', '戸建て'], ['mansion', 'マンション・アパート']] },
      { id: 'carrier', label: '使っているスマホ', options: [['docomo', 'ドコモ・ahamo'], ['au', 'au・UQモバイル'], ['softbank', 'ソフトバンク・ワイモバイル'], ['rakuten', '楽天モバイル'], ['none', 'その他・格安SIM']] },
      { id: 'area', label: '地域', options: [['hokkaido', '北海道'], ['tohoku', '東北'], ['kanto', '関東'], ['hokuriku', '北陸・甲信越'], ['tokai', '東海'], ['kansai', '関西'], ['chugoku', '中国'], ['shikoku', '四国'], ['kyushu', '九州'], ['okinawa', '沖縄']] },
    ],
    rank: rankHikari, priceLabel: row => (row.monthly ? `月額目安 ${yen(row.monthly)}` : '公式で確認'),
    sorts: [
      { id: 'fit', label: 'おすすめ順（適合度）' },
      { id: 'price', label: '価格の安い順', apply: sortByMonthlyPrice, caption: '選択した住まい（戸建て／マンション）の月額目安が安い順です。月額目安が掲載されていないサービスは末尾に並びます。' },
    ],
    note: '月額は標準プランの目安（税込）です。キャッシュバック・工事費・契約期間で実質負担は大きく変わるため、申込前に公式の条件を確認してください。',
  },
  card: {
    path: '/card/', kicker: 'CREDIT CARD', title: 'クレジットカード比較', h1: ['年会費無料カードを、', 'よく使うお店で選ぶ。'],
    lead: '年会費無料の主要カードを、基本還元率とポイント経済圏・年齢条件で比較します。29歳以下限定で、条件を満たすと年会費が実質無料になるゴールドカードも1枚掲載しています。「最大◯%」ではなく、どこで使っても付く基本還元率を基準にしています。',
    questions: [
      { id: 'ecosystem', label: 'よく使うサービス', options: [['none', '特になし'], ['rakuten', '楽天'], ['paypay', 'PayPay・Yahoo!'], ['docomo', 'ドコモ・dポイント'], ['au', 'au・Ponta'], ['vpoint', 'コンビニ・Vポイント']] },
      { id: 'age', label: '年齢', options: [['u39', '39歳以下'], ['o40', '40歳以上']] },
      { id: 'priority', label: '重視すること', options: [['rate', '還元率'], ['conveni', 'コンビニ・飲食店'], ['simple', 'どこでも同じ還元']] },
    ],
    rank: rankCards, priceLabel: row => (row.priceRecheck ? '公式で確認' : `還元率 ${row.service.rate.toFixed(1)}%`),
    sorts: [
      { id: 'fit', label: 'おすすめ順（適合度）' },
      { id: 'fee', label: '年会費の安い順', apply: sortCardsByFee, caption: '年会費が安い順です。年会費が同額の場合は基本還元率が高い順に並びます。' },
      { id: 'rate', label: '還元率順', apply: sortCardsByRate, caption: '基本還元率が高い順です。条件つきの「最大◯%」上乗せは含みません。' },
    ],
    note: '還元率は通常利用時の基本値です。キャンペーンや「最大◯%」の上乗せは条件つきのため、各社公式で確認してください。',
  },
};

// Per-service detail pages (K1). Services without a detail page (料金が未確認の
// eo光・コミュファ光) simply get no link here.
const DETAIL_PAGES = { sim: SIM_DETAIL_PAGES, hikari: HIKARI_DETAIL_PAGES, card: CARD_DETAIL_PAGES };
const DETAIL_LABELS = { sim: '全プランと注意点', hikari: '料金目安と提供エリア', card: '申込条件などの詳細' };
const detailPath = (category, id) => (DETAIL_PAGES[category] || []).find(p => p.id === id)?.path;

function ServiceLink({ service, placement, label = '公式サイトで確認' }) {
  const link = serviceLink(service, ENV);
  return <a className="sv-cta" href={link.url} target="_blank" rel={link.sponsored ? 'sponsored noopener' : 'noopener noreferrer'}
    onClick={() => recordOutboundClick({ section: 'life', merchant: service.id, placement, sponsored: link.sponsored })}>
    {label} ↗{link.sponsored && <em className="sv-pr">PR</em>}</a>;
}

function HikariProviderLinks() {
  const targets = ['nuro-hikari', 'au-hikari', 'docomo-hikari'].map(id => HIKARI_SERVICES.find(service => service.id === id));
  const price = value => (value ? yen(value) : '公式で確認');
  return <section className="sv-wrap sv-guide" aria-labelledby="hikari-provider-links-title">
    <h2 id="hikari-provider-links-title">NURO光・auひかり・ドコモ光の詳細と公式確認</h2>
    <p>上の結果は、入力した条件との適合度で並び替わります。このブロックは3回線それぞれの詳細ページと、住所ごとの提供可否や最終条件を確認する公式サイトへの案内です。掲載順は順位ではありません。</p>
    <ul className="sv-area-list">{targets.map(service => <li key={service.id}>
      <strong>{service.name}</strong>
      <span>{service.summary}</span>
      <small>戸建て月額目安：{price(service.house)}／マンション月額：{price(service.mansion)}</small>
      <p className="sv-detail"><a href={detailPath('hikari', service.id)}>{service.name}の詳細（料金目安と提供エリア）を見る →</a></p>
      <ServiceLink service={service} placement="hikari-list-provider" label="公式サイトで条件を確認" />
    </li>)}</ul>
  </section>;
}

function RakutenCardLink() {
  const service = CARD_SERVICES.find(candidate => candidate.id === 'rakuten-card');
  return <section className="sv-wrap sv-guide" aria-labelledby="rakuten-card-link-title">
    <h2 id="rakuten-card-link-title">楽天カードの年会費・還元率を詳しく見る</h2>
    <p>{service.summary}年会費は{service.fee}、基本還元率は{service.rate.toFixed(1)}%（100円につき1ポイントの楽天ポイント）です。楽天市場での上乗せ還元は条件つきのため、この数字には含んでいません。</p>
    <p className="sv-detail"><a href={detailPath('card', service.id)}>楽天カードの詳細（申込条件などの詳細）を見る →</a></p>
    <div className="sv-cta-row"><ServiceLink service={service} placement="card-list-rakuten" label="公式サイトで条件を確認" /></div>
  </section>;
}

function RakutenMobileLink() {
  const service = SIM_SERVICES.find(candidate => candidate.id === 'rakuten-mobile');
  const plans = service.plans.map(plan => `${plan.label || (Number.isFinite(plan.gb) ? plan.gb + 'GB' : '無制限')} ${yen(plan.price)}`).join('、');
  return <section className="sv-wrap sv-guide" aria-labelledby="rakuten-mobile-link-title">
    <h2 id="rakuten-mobile-link-title">楽天モバイルの段階制プランを詳しく見る</h2>
    <p>{service.summary}掲載プランは{plans}です。税込・割引前の基本料金で、通話料・オプション・端末代は含みません。</p>
    <p className="sv-detail"><a href={detailPath('sim', service.id)}>楽天モバイルの全プランと注意点を見る →</a></p>
    <div className="sv-cta-row"><ServiceLink service={service} placement="sim-list-rakuten" label="公式サイトで条件を確認" /></div>
  </section>;
}

function Selector({ category }) {
  const config = CATEGORY_PAGES[category];
  const [answers, setAnswers] = useState(() => selectorAnswers(config.questions, category, typeof window === 'undefined' ? '' : window.location.search));
  const [sort, setSort] = useState('fit');
  const ranking = useMemo(() => config.rank(answers), [config, answers]);
  const activeSort = config.sorts.find(s => s.id === sort) || config.sorts[0];
  const displayRows = activeSort.apply ? activeSort.apply(ranking) : ranking;
  const top = ranking[0];
  const recommendationRef = useRef(null);
  return <section className="sv-wrap sv-selector" id="selector" aria-labelledby="sv-selector-title">
    <div ref={recommendationRef} className="sv-top-pick" aria-live="polite">
      <span>いまの条件での1位</span>
      <strong>{top.service.name}</strong>
      <b>{config.priceLabel(top)}</b>
      <small>{top.reasons[0]}</small>
      <ServiceLink service={top.service} placement={category + '-toppick'} label="公式サイトで条件を確認" />
      {detailPath(category, top.service.id) && <a className="sv-top-more" href={detailPath(category, top.service.id)}>{top.service.name}の詳細（{DETAIL_LABELS[category]}）を見る →</a>}
      <a className="sv-top-more" href="#sv-selector-title">条件を変えて比べる ↓</a>
    </div>
    <div className="sv-selector-grid">
      <aside className="sv-form" aria-label="条件">
        <h2 id="sv-selector-title">あなたの条件</h2>
        {config.questions.map((q, index) => <fieldset key={q.id}>
          <legend><span>{String(index + 1).padStart(2, '0')}</span>{q.label}</legend>
          <div className="sv-options">{q.options.map(([id, label]) => <button type="button" key={id} aria-pressed={answers[q.id] === id} className={answers[q.id] === id ? 'active' : ''}
            onClick={() => { setAnswers(a => ({ ...a, [q.id]: id })); recordFunnelEvent('selector_change'); }}>{label}</button>)}</div>
        </fieldset>)}
        <p className="sv-form-note">広告掲載の有無や紹介報酬額は、順位の計算に使いません。</p>
      </aside>
      <div className="sv-results" aria-live="polite">
        <div className="sv-sort" role="group" aria-label="並び替え">
          <span>並び替え</span>
          {config.sorts.map(s => <button type="button" key={s.id} aria-pressed={activeSort.id === s.id} className={activeSort.id === s.id ? 'active' : ''}
            onClick={() => { setSort(s.id); recordFunnelEvent('sort_change'); }}>{s.label}</button>)}
        </div>
        <p className="sv-note">{config.note}</p>
        {activeSort.caption && <p className="sv-note">{activeSort.caption}</p>}
        <ol className="sv-list">{displayRows.map((row, index) => <li key={row.service.id} className={'sv-item' + (activeSort.id === 'fit' && index === 0 ? ' is-top' : '') + (row.score < 30 ? ' is-dim' : '')}>
          <div className="sv-item-head">
            <span className="sv-rank">{index + 1}</span>
            <div><strong>{row.service.name}</strong><small>{row.service.networkLabel || (row.service.fee ? '年会費 ' + row.service.fee : '')}</small></div>
            <div className="sv-price"><b>{config.priceLabel(row)}</b><span>適合度 {row.score}</span></div>
          </div>
          <p className="sv-summary">{row.service.summary}</p>
          {detailPath(category, row.service.id) && <p className="sv-detail"><a href={detailPath(category, row.service.id)}>{row.service.name}の詳細（{DETAIL_LABELS[category]}）を見る →</a></p>}
          <div className="sv-cols">
            <ul className="sv-good">{[...row.reasons, ...(row.service.facts || [])].slice(0, 4).map(text => <li key={text}>{text}</li>)}</ul>
            <ul className="sv-caution">{row.cautions.slice(0, 3).map(text => <li key={text}>{text}</li>)}</ul>
          </div>
          {row.service.plans && <details className="sv-plans"><summary>料金表を見る</summary><table><tbody>{row.service.plans.map(plan => <tr key={plan.gb + '-' + plan.price}><th>{plan.label || (Number.isFinite(plan.gb) ? plan.gb + 'GB' : '無制限')}</th><td>{row.priceRecheck ? '公式で確認' : yen(plan.price)}</td></tr>)}</tbody></table></details>}
          {row.service.details && <details className="sv-plans"><summary>申込条件・詳細を見る</summary><table><tbody>{row.service.details.map(pair => <tr key={pair[0]}><th>{pair[0]}</th><td>{detailValue(row.service, pair)}</td></tr>)}</tbody></table></details>}
          <ServiceLink service={row.service} placement={category + '-rank'} />
        </li>)}</ol>
      </div>
    </div>
    <DecisionBar anchorRef={recommendationRef} name={top.service.name} detail={config.priceLabel(top)} section="life" merchant={top.service.id} link={serviceLink(top.service, ENV)} placement={category + '-decision-bar'} caution={category === 'card' ? '還元の対象条件は公式で確認' : '通話・初期費用・割引条件は公式で確認'} />
  </section>;
}

const RELATED = {
  sim: [['/guides/sim-guide/', '格安SIMの選び方ガイド', 'データ量・通話・サポートを決めてから比べる'], ['/guides/sim-switch/', '格安SIMの乗り換え方', '今の契約と端末、MNP・eSIM・申込の確認手順'], ['/guides/sim-campaign/', '格安SIMキャンペーンの確認ポイント', '対象・達成条件・期限・受取方法の読み方'], ['/hikari/', '光回線もセット割で見直す', 'UQモバイル・ワイモバイルは自宅の光回線とのセット割あり']],
  hikari: [['/guides/hikari-guide/', '光回線の選び方ガイド', '提供エリア・建物・セット割を先に確認する'], ['/guides/hikari-single-guide/', '一人暮らしの光回線ガイド', 'マンション料金・契約期間・スマホ1回線分のセット割で比べる'], ['/guides/hikari-compare/', 'NURO光・auひかり・ドコモ光の比べ方', '戸建て月額・提供エリア・セット割を3回線で並べて確認する'], ['/guides/hikari-switch/', '光回線の乗り換え方', '解約時の費用・工事・乗り換え先の月額を順番に確認する'], ['/sim/', 'スマホ代も一緒に見直す', 'セット割の対象ブランドに乗り換えると合計が下がることも']],
  card: [['/guides/card-guide/', 'クレジットカードの選び方ガイド', '基本還元率とポイント経済圏で候補を絞る'], ['/guides/card-campaign/', '入会キャンペーンの確認ポイント', '対象・利用条件・期限・受取方法の読み方'], ['/sim/', '経済圏をそろえてスマホ代も見直す', '楽天・PayPay・ドコモ・auなど同じポイントで貯める']],
  hoken: [['/life/', '固定費をまとめて見直す', 'スマホ・光回線・カードの比較と、スマホ代の見直し診断はこちら'], ['/card/', '固定費の支払いカードも見直す', '保険料・通信費をポイント還元のあるカードで支払う']],
  life: [['/securities/', '証券口座・FX口座も比べる', '株式・NISA・FXの手数料と条件を出典付きで比較']],
};

function Related({ category }) {
  const list = [...(RELATED[category] || []), ['/compare/', '日用品・家電は全ショップで最安比較', '楽天・Yahoo!の実売価格を同じ商品で比較']];
  const deep = category === 'sim' ? ['2社を比べる', SIM_PAIRS.map(p => [p.path, p.title])]
    : category === 'hikari' ? ['地域別に見る', AREA_PAGES.map(p => [p.path, p.title])]
    : category === 'card' ? ['各カードの詳細', CARD_DETAIL_PAGES.map(p => [p.path, p.title])] : null;
  return <section className="sv-wrap sv-related" aria-label="あわせて見直す">
    {deep && <><h2>{deep[0]}</h2><div className="sv-link-list">{deep[1].map(([href, title]) => <a key={href} href={href}>{title}</a>)}</div><br /></>}
    <h2>あわせて見直す</h2>
    <div>{list.map(([href, title, text]) => <a key={href} href={href}><strong>{title} →</strong><span>{text}</span></a>)}</div>
  </section>;
}

function InsurancePage() {
  return <>
    <section className="sv-wrap sv-guide" aria-labelledby="sv-guide-title">
      <h2 id="sv-guide-title">保険を見直す前に整理すること</h2>
      <ol className="sv-steps">
        <li><b>公的保障を確認する</b>健康保険の高額療養費制度、遺族年金、傷病手当金など、すでに受けられる保障を先に把握します。</li>
        <li><b>必要な保障額を考える</b>家族構成・住宅ローン・貯蓄から、万一のときに不足する金額だけを民間保険で備えます。</li>
        <li><b>保険料の上限を決める</b>毎月払える額を決めてから相談すると、必要以上の契約を避けやすくなります。</li>
        <li><b>複数の提案を比べる</b>1社の提案で即決せず、保障内容・保険料・解約時の扱いを書面で比べます。</li>
      </ol>
    </section>
    <section className="sv-wrap sv-guide" aria-labelledby="sv-soudan-title">
      <h2 id="sv-soudan-title">無料の保険相談サービス</h2>
      <p>複数の保険会社の商品を扱う相談窓口では、ファイナンシャルプランナー等に無料で相談できます。相談窓口は契約が成立すると保険会社から手数料を受け取る仕組みのため、提案理由と他の選択肢を必ず確認しましょう。</p>
      <p>相談方法や窓口の形はサービスごとに異なります。当サイトで確認できた事実だけを、表に整理しました。</p>
      <div className="sv-table-scroll"><table className="sv-table sv-hoken-table">
        <thead><tr><th scope="col">サービス</th><th scope="col">相談方法</th><th scope="col">店舗網</th><th scope="col">取扱いの特徴</th><th scope="col">相談料</th><th scope="col">公式サイト</th></tr></thead>
        <tbody>{HOKEN_SERVICES.map(service => <tr key={service.id}>
          <th scope="row">{service.name}</th>
          <td>{service.consultMethods || '―'}</td>
          <td>{service.storeNetwork || '―'}</td>
          <td>{service.feature || '―'}</td>
          <td>{service.fee}</td>
          <td><ServiceLink service={service} placement="hoken-list" label="公式サイトで相談方法を確認" /></td>
        </tr>)}</tbody>
      </table></div>
      <p className="sv-note">掲載は五十音順で、順位やおすすめ度ではありません。Vivlicaは特定の保険商品の比較・推奨・募集は行いません。表の「―」は当サイトの確認データに記載がない項目です。取扱保険会社数や相談方法は変わることがあるため、各公式サイトで確認してください。</p>
    </section>
  </>;
}

const HUB = [
  ['/sim/', '📱', '格安SIM・スマホ料金', 'データ量・通話・店舗サポートから、主要9社の月額を比較。'],
  ['/hikari/', '🌐', '光回線', '住まい・地域・スマホから、セット割と提供エリアで比較。'],
  ['/card/', '💳', 'クレジットカード', '年会費無料カードを基本還元率とポイント経済圏で比較。'],
  ['/hoken/', '🛡️', '保険の見直し', '必要な保障の整理と、無料保険相談の使い方。'],
  ['/securities/', '📈', '証券口座・FX口座', '株式・NISA口座とFX・CFDの手数料・条件を、出典と確認日つきで比較。'],
];

export default function ServicesPage({ category }) {
  if (category === 'life') {
    return <PageShell category="life" current="/life/" kicker="LIFE COSTS" h1={['毎月の固定費を、', '条件に合わせて見直す。']} lead="スマホ・光回線・クレジットカード・保険。毎月かかるお金を、公式情報にもとづいて比べられます。">
      <SavingsPlanner />
      <section className="sv-wrap sv-hub">{HUB.map(([href, icon, title, text]) => <a key={href} href={href}><span aria-hidden="true">{icon}</span><strong>{title}</strong><p>{text}</p><b>比較する →</b></a>)}</section>
    </PageShell>;
  }
  if (category === 'hoken') {
    return <PageShell category="hoken" current="/hoken/" kicker="INSURANCE" h1={['保険は、', '入る前に「整理」から。']} lead="保険商品をランキングで選ぶのではなく、必要な保障を整理してから無料相談で比べるための手順をまとめました。">
      <InsurancePage />
    </PageShell>;
  }
  const config = CATEGORY_PAGES[category];
  return <PageShell category={category} current={config.path} kicker={config.kicker} h1={config.h1} lead={config.lead}>
    <Selector category={category} />
    {category === 'hikari' && <HikariProviderLinks />}
    {category === 'sim' && <RakutenMobileLink />}
    {category === 'card' && <RakutenCardLink />}
  </PageShell>;
}

function PageShell({ kicker, h1, lead, current, category, children }) {
  return <div className="sv-page">
    <SiteHeader active="life" />
    <main id="main-content">
      <section className="sv-hero"><div className="sv-wrap">
        <nav className="sv-tabs" aria-label="通信・お金の比較">{[['/sim/', '格安SIM'], ['/hikari/', '光回線'], ['/card/', 'クレジットカード'], ['/hoken/', '保険の見直し']].map(([href, label]) =>
          <a key={href} href={href} aria-current={href === current ? 'page' : undefined}>{label}</a>)}</nav>
        <span className="sv-kicker">✳ {kicker}</span>
        <h1>{h1[0]}<br /><em>{h1[1]}</em></h1>
        <p>{lead}</p>
        <p className="sv-checked">情報の確認日：{CHECKED_AT}（公式サイト・公式発表をもとに編集部が確認）</p>
      </div></section>
      {children}
      <Related category={category} />
      <section className="sv-wrap sv-disclosure">
        <h2>広告・情報について</h2>
        <p>「PR」表示のリンクはアフィリエイト広告です。リンク経由で申込みが成立すると、Vivlicaが紹介料を受け取る場合があります。順位は入力した条件との適合度で決めており、報酬額は使っていません。</p>
        <p>料金・特典・条件は変更されることがあります。申込前に必ず各社の公式サイトで最新の内容を確認してください。誤りに気づいた場合は修正します。</p>
      </section>
    </main>
    <SiteConcierge section="site" />
    <AdSlot placement="footer" />
    <SiteFooter />
  </div>;
}
