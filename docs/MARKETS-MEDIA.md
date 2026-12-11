# Vivlica マーケット（/markets/）

公開データから上場企業の動きを読む記事群。証券口座の制度ガイド（/securities/、E21）とは役割を分け、こちらは「データの記事」を扱う。

## なぜ作るか
- 集客がいちばんの詰まり（A8クリックは11月20件）。制度ガイドは競合が多いが、官公需×上場企業の週次データは他にほぼない。社名・件名の検索と、毎週の更新が取れる。
- 記事は無料版（前週号）を全件解説し、最新号は上位3社だけ見せて `/signals`（官公需シグナル有料版）へ送る。/signals 自体と同じ見せ方なので、有料版を食わない。
- 記事の脇に /database と /securities/ を置き、企業データと証券口座比較に流す。

## 毎週の更新（月曜、/signals の新しい号が出たあと）
1. vividatabase の `data/signals/editions/<前週号>.json` を `data/markets/kankoju/<前週号>.json` にコピーし、`newlyPublished`（有料版のみの一覧）を消す。
2. `vivlicaUpdated` に公開日、`commentary` に「この号で目立った点」を2〜4段落で書く。件名・金額・売上高比など、データに書いてあることだけを使い、外部の裏付けを書くときはリンクを付ける。
3. `data/markets/kankoju/teaser.json` を最新号の上位3社（/signals の無料表示と同じ範囲）に差し替える。
4. `node scripts/generate-markets.mjs <公開日>` を実行（ハブ・各号・vite入力・sitemapを更新）。
5. `node --test tests/markets-kankoju.test.mjs` と通常のテスト・ビルド。

## 書かないこと
- 個別銘柄の売買推奨、株価の予想、「注目銘柄」などの表現（テストで固定）。
- 有料版でしか見られない一覧（今週公表の落札一覧、最新号の4社目以降）。
- 落札額を1年の売上として扱う書き方。
- マーケット各ページの右欄にAPIの案内がある。Free枠や料金が変わったら scripts/generate-markets.mjs の aside() とテストの文言を直す（正本は vividatabase の src/lib/plans.ts と /pricing）。
