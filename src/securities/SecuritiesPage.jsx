import SiteFooter from '../shared/SiteFooter.jsx';
import AdSlot from '../shared/AdSlot.jsx';
import SiteHeader from '../shared/SiteHeader.jsx';
import { CHECKED_AT, GROUPS, getServices } from './catalog.js';
import { outboundLink, recordOutbound } from './affiliate.js';
import './securities.css';

function OfficialLink({ service, placement = 'securities-card' }) {
  const destination = outboundLink(service);
  return (
    <a
      className="sc-visit"
      href={destination.url}
      target="_blank"
      rel={destination.sponsored ? 'sponsored noopener noreferrer' : 'noopener noreferrer'}
      onClick={() => recordOutbound(service, destination.sponsored, placement)}
    >
      {destination.sponsored ? '広告リンクで公式サイトへ' : '公式サイトで確認'}
      <span aria-hidden="true"> ↗</span>
    </a>
  );
}

function ServiceCard({ service, group }) {
  return (
    <article className="sc-card">
      <div className="sc-card-top">
        <div className="sc-company">
          <span className="sc-monogram" style={{ background: service.accent }} aria-hidden="true">{service.mark}</span>
          <div>
            <div className="sc-company-name">{service.name}</div>
            <p>{service.operator}／{service.kind}</p>
          </div>
        </div>
      </div>
      <div className="sc-card-content">
        <p className="sc-summary">{service.summary}</p>
        <dl className="sc-facts">
          {service.facts.map(fact => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
        <div className="sc-prose">
          <b>向いている人</b>
          <p>{service.fit}</p>
        </div>
        <div className="sc-caution">
          <b>注意点</b>
          <p>{service.cautions.join('／')}</p>
        </div>
        <p className="sc-risk-near">{group.risk}</p>
      </div>
      <div className="sc-card-actions">
        <OfficialLink service={service} />
        <a className="sc-detail-link" href={`/securities/${service.id}/`}>{service.name}の手数料・条件の詳細を見る →</a>
      </div>
      <a className="sc-source" href={service.sourceUrl} target="_blank" rel="noopener noreferrer">情報の確認元（公式） ↗</a>
    </article>
  );
}


const MEDIA_CATEGORIES = [
  {
    id: 'stocks', title: '株式口座', detail: '口座開設・手数料・税金の基礎',
    articles: [
      ['/guides/stock-guide/', '株式口座の選び方', '1約定ごとと1日合計の手数料体系、米国株、単元未満株の見方。'],
      ['/guides/stock-beginner/', '株式投資の始め方', '口座開設の手順、特定口座と一般口座、NISAとの関係。'],
      ['/guides/securities-fees/', '証券口座の手数料と取扱商品の比べ方', '為替手数料、信託報酬、取扱商品の確認ポイント。'],
      ['/guides/dividend-tax/', '配当金の税金と確定申告', '源泉徴収、申告不要制度、配当控除、損益通算の制度。'],
      ['/guides/stock-tax-loss/', '株式の譲渡損失と繰越控除', '損益通算できる範囲と、翌年以後3年間の繰越の要件。'],
      ['/guides/tax-return-securities/', '証券・FXの確定申告の手順', '年間取引報告書、口座の区分、申告期間とe-Taxの流れ。'],
      ['/guides/securities-campaign/', '証券口座キャンペーンの確認ポイント', '対象・条件・期限・受取方法の読み方。'],
    ],
  },
  {
    id: 'fx', title: 'FX口座', detail: 'スプレッド・取引単位・税金',
    articles: [
      ['/guides/fx-guide/', 'FX口座の選び方', 'スプレッド、最小取引単位、手数料、ロスカットの水準。'],
      ['/guides/fx-beginner/', 'FXの始め方', '口座開設の手順、必要書類、証拠金の仕組み。'],
      ['/guides/fx-spread/', 'FXのスプレッドの見方・比べ方', '原則固定の時間帯と、拡大する条件の確認ポイント。'],
      ['/guides/fx-deposit/', 'FXの入出金と手数料の確認ポイント', '入金方法と反映時間、出金の手数料と条件。'],
      ['/guides/fx-tax/', 'FXの税金と確定申告', '申告分離課税、損益通算、損失の繰越控除の制度。'],
    ],
  },
  {
    id: 'cfd', title: 'CFD', detail: '株価指数・商品の差金決済取引',
    articles: [
      ['/guides/cfd-guide/', 'CFDとは', '仕組み、FXとの違い、証拠金とレバレッジ上限、リスク。'],
      ['/guides/fx-tax/', 'FX・CFDの税金と確定申告', 'CFDも同じ区分で損益通算できる制度の整理。'],
    ],
  },
  {
    id: 'nisa-tax', title: 'NISA・税制', detail: '非課税枠と税金の制度',
    articles: [
      ['/guides/nisa-guide/', '新NISAの証券口座の選び方', '手数料無料の範囲、取扱商品、積立額の決め方。'],
      ['/guides/nisa-growth/', 'NISA成長投資枠とつみたて投資枠の違い', '年間投資枠、対象商品、非課税保有限度額。'],
      ['/guides/nisa-howto/', 'NISA口座の開設手順と金融機関の選び方', '1人1口座、金融機関の変更手続き。'],
      ['/guides/nisa-year-end/', 'NISA枠の確認ポイント', '年間投資枠の残り、未使用枠の扱い、金融機関変更の期限。'],
      ['/guides/dividend-tax/', '配当金の税金と確定申告', '課税方式の選択肢と配当控除。'],
      ['/guides/tax-return-securities/', '証券・FXの確定申告の手順', '年間取引報告書と口座の区分、申告期間。'],
    ],
  },
  {
    id: 'data', title: 'データで調べる', detail: '企業データ・指標で確認する',
    articles: [
      ['/markets/', 'Vivlica マーケット', '国の落札実績などの公開データから、上場企業の動きを毎週まとめた記事。'],
      ['/rankings', '企業ランキング', '公開データをもとに、指標の順に企業を並べて確認できます。'],
      ['/screener', 'スクリーナー', '条件を指定して、公開データから企業を絞り込んで確認できます。'],
      ['/database', '企業データベース', '上場企業の公開情報を社名から調べられます。'],
      ['/guides/database-free/', '企業データを無料で調べる', '無料で使える範囲と、調べ方の手順。'],
      ['/guides/large-holding/', '大量保有報告書の読み方', '5%ルールと提出期限、報告書のどこを読むか。'],
    ],
  },
];

function OfficialCtaBlock({ placement, heading }) {
  const services = [...getServices('stocks'), ...getServices('fxcfd')];
  return (
    <section className="sc-cta-block sc-wrap" aria-label={heading}>
      <h2>{heading}</h2>
      <p>申込前に、各社の公式サイトで最新の手数料・条件とリスク説明を確認してください。株式・投資信託は元本割れの可能性があり、FX・CFDは預けた証拠金を上回る損失が発生する可能性があります。</p>
      <ul className="sc-cta-list">
        {services.map(service => (
          <li key={service.id}>
            <span>{service.name}（{service.kind}）</span>
            <OfficialLink service={service} placement={placement} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function MediaCategories() {
  return (
    <section className="sc-media sc-wrap" aria-label="金融ガイドのカテゴリ">
      <div className="sc-section-head">
        <div>
          <span className="sc-overline">金融ガイド</span>
          <h2>制度・手順・条件を、カテゴリ別に読む</h2>
          <p>口座選びの前に、制度と条件の読み方を整理したガイドです。個別の銘柄や取引の推奨は行わず、中立な事実と確認手順だけを扱います。企業データのページも、公開情報の確認先として案内します。</p>
        </div>
      </div>
      <div className="sc-media-grid">
        {MEDIA_CATEGORIES.map(category => (
          <section key={category.id} className="sc-media-category" aria-label={category.title}>
            <h3>{category.title}</h3>
            <p className="sc-media-detail">{category.detail}</p>
            <ul>
              {category.articles.map(([href, title, description]) => (
                <li key={href + title}>
                  <a href={href}>{title}</a>
                  <span>{description}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}

export default function SecuritiesPage() {
  return (
    <div className="sc-page">
      <SiteHeader active="securities" />

      <main id="main-content">
        <section className="sc-hero">
          <div className="sc-wrap">
            <p className="sc-pr">PR（広告を含みます）：このページのリンクの一部は広告リンクです。経由して口座開設等が成立した場合、当サイトが報酬を受け取ることがあります。</p>
            <span className="sc-eyebrow"><span className="sc-dot" /> 証券・FXの比較と金融ガイド</span>
            <h1>手数料と条件で選び、<br /><em>制度と手順をガイドで確認する。</em></h1>
            <p className="sc-lead">株式・NISA口座と、FX・CFDはリスクの性質が違うため、グループを分けて掲載します。あわせて、NISA・税制・口座開設の手順・手数料の読み方をカテゴリ別のガイドで整理し、企業データで調べる入口も案内します。各社の手数料・取扱範囲は公式ページで確認した事実だけを載せ、広告報酬の額で並び順を変えることはしません。</p>
            <div className="sc-trust"><span>✓ 根拠は公式サイト</span><span>✓ 広告表示を明示</span><span>✓ リスクも併記</span></div>
          </div>
        </section>

        <section className="sc-method sc-wrap" aria-label="選定基準">
          <h2>このページの選定基準</h2>
          <ul>
            <li>掲載数値はすべて各社の公式ページで確認し、出典URLと確認日（{CHECKED_AT}）を併記しています。</li>
            <li>並び順は手数料体系や取扱範囲など、確認できる事実の説明順です。広告報酬額は並び順・評価に使用しません。</li>
            <li>株式・投資信託と、レバレッジ取引であるFX・CFDは、同じランキングに混ぜずグループを分けています。</li>
            <li>投資に「必ず利益が出る」ことはありません。申込前に各社の公式サイトで最新の条件とリスク説明を確認してください。</li>
            <li>ガイドは制度・手順・条件の読み方だけを扱い、個別の銘柄や取引の推奨は行いません。</li>
          </ul>
        </section>

        <MediaCategories />

        <OfficialCtaBlock placement="securities-hub-mid" heading="口座の公式条件を確認する" />

        {GROUPS.map(group => (
          <section key={group.id} className="sc-group sc-wrap" aria-label={group.title}>
            <div className="sc-section-head">
              <div>
                <span className="sc-overline">{group.detail}</span>
                <h2>{group.title}</h2>
                <p>{group.basis}</p>
              </div>
              <span className="sc-counter">{getServices(group.id).length}件を掲載</span>
            </div>
            <p className="sc-risk-box">{group.risk}</p>
            <div className="sc-cards">
              {getServices(group.id).map(service => <ServiceCard key={service.id} service={service} group={group} />)}
            </div>
          </section>
        ))}

        <OfficialCtaBlock placement="securities-hub-end" heading="申込前に、公式サイトで最終確認する" />

        <section className="sc-notes sc-wrap" aria-label="投資に関する注意事項">
          <h2>申込前に確認すること</h2>
          <ul>
            <li>株式や投資信託は価格変動により投資元本を割り込む（元本割れ）可能性があります。元本や収益が保証された商品ではありません。</li>
            <li>FX・CFDはレバレッジ取引のため、価格変動により預けた証拠金を上回る損失（元本を上回る損失）が発生する可能性があります。失っても生活に支障のない余裕資金の範囲で検討してください。</li>
            <li>口座開設には年齢などの申込条件があります。対象かどうかは各社の公式サイトで確認してください。</li>
            <li>掲載した手数料・スプレッド・取扱銘柄は {CHECKED_AT} 時点で公式ページを確認した内容です。変更されることがあるため、申込前に必ず公式サイトで最新情報を確認してください。</li>
          </ul>
        </section>
      </main>

      <footer className="sc-footer">
        <div className="sc-wrap sc-footer-disclosure" id="disclosure">
          <h3>広告・アフィリエイトに関する開示</h3>
          <p>当サイトは広告・アフィリエイトプログラムから報酬を受け取る場合があります。提携が承認された広告リンクには「広告リンク」と表示します。広告契約のないサービスも掲載し、並び順には広告報酬額を使用しません。現時点でリンクの承認・報酬発生は保証されません。</p>
          <h3>プライバシー</h3>
          <p>このページでは氏名・メールアドレスを収集しません。ページ種別、外部リンクのサービスID・配置・広告リンクの有無を、運営上の集計目的で当サイトに送信します。外部サイトでのデータ取扱いはリンク先の規定をご確認ください。</p>
          <p>情報確認日：{CHECKED_AT}</p>
        </div>
        <div className="sc-wrap sc-footer-bottom">© 2026 Vivlica <a href="#main-content">ページ上部へ ↑</a></div>
      </footer>
      <AdSlot placement="footer" />
      <SiteFooter />
    </div>
  );
}
