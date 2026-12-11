import './site-footer.css';

export default function SiteFooter() {
  return <><nav className="vl-footer-links" aria-label="Vivlicaについて">
    <a href="/about/">Vivlicaについて</a>
    <a href="/editorial-policy/">比較・広告の方針</a>
    <a href="/privacy/">プライバシー</a>
    <a href="/life/#savings">固定費の診断</a>
    <a href="/markets/">Vivlica マーケット</a>
    <a href="/database">企業データ</a>
    <a href="/guides/database-free/">企業データの無料の調べ方</a>
    <a href="/guides/">選び方ガイド一覧</a>
  </nav><p className="vl-amazon-associate-notice">Amazonのアソシエイトとして、Vivlicaは適格販売により収入を得ています。</p></>;
}
