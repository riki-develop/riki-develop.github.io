# THE FOOTBALL TIMES

国内外のサッカーニュースと、おすすめの YouTube 動画をまとめたサイトです。

[公開サイトを見る](https://riki-develop.github.io/)

## 使っている技術

- **HTML・SCSS・JavaScript** — ページの骨組み、見た目、記事や動画の表示を担当します。SCSS は見た目を整える CSS を書きやすくしたものです。
- **Vite** — 開発中にサイトを確認したり、公開用のファイルにまとめたりする道具です。
- **GitHub Pages・GitHub Actions** — Pages がサイトを公開し、Actions が記事と動画のデータを定期的に取得します。

静的サイトなので、専用のサーバーやデータベースを用意せずに公開できます。

## ニュースと動画の更新

GitHub Actions が毎時17分に、ゲキサカと BBC Sport の記事、Jリーグ公式・FIFA・サッカーキングの YouTube 動画の新着情報を取得します。各サイトの RSS（新着情報の一覧）を読み込み、結果を JSON というデータファイルに保存します。

公開サイトはそのデータを読み込み、ニュースを新しい順に表示します。動画は候補からランダムに3本を表示し、ボタンで選び直せます。

「最新ニュース」には、ゲキサカの記事（最大18件）、BBC Sport のサッカー記事（最大6件）、サッカーキングと Number Web の記事（手動で選んだ各5件）が並びます。BBC Sport は英語の見出し・媒体名・公開日時を表示し、元記事へリンクします。サッカーキングと Number Web の紹介見出し・リンク・公開日は `src/js/selectedArticles.js` で手動更新します。

「Xピックアップ」には、登録した公開投稿から3件を選んで表示します。候補は `src/js/selectedXPosts.js` で手動更新します。

## YouTube の試合ハイライト

プレミアリーグ公式とマンチェスター・ユナイテッド公式の YouTube から、ページを開くたびに各チャンネル1本以上、合計3本をランダムに表示します。毎時37分に YouTube Data API v3 で検索し、1回の更新で検索枠を2回分使います。結果は公開用のファイルに保存します。取得できた動画が少ないときや、結果が48時間以上古いときは、事前に選んだ公式動画で補います。

ハイライトの自動取得を有効にするには、Google Cloud で YouTube Data API v3 を有効にし、APIキーを GitHub のリポジトリシークレット `YOUTUBE_API_KEY` に登録します。GitHub の **Settings → Pages → Source** で **GitHub Actions** を選び、**Actions → Publish site with YouTube highlights** を実行してください。

## ユナイテッド試合ガイドの更新

試合ごとに `src/index.html` の `#united` を編集します。結果・公式ハイライト・試合レポートを差し替え、次戦の対戦相手と日本時間、視聴先を確認します。次戦の `time` は表示文と `datetime` の両方を更新します。キックオフを過ぎると日程の案内はクラブ公式ページに切り替わります。

## 主なフォルダ

- `src/` — ページの見た目や動きを編集する場所
- `public/` — サイトで使う画像とニュース・動画のデータ
- `dist/` — ビルドで生成する公開用フォルダ。GitHub Actions がビルドして GitHub Pages に公開します
- `scripts/` — データを取得する処理
- `.github/workflows/` — 自動更新の設定

## 手元で確認する

Node.js が入っていれば、プロジェクトのフォルダで次のコマンドを実行できます。

```sh
npm ci
npm run dev
```

ターミナルに表示された URL をブラウザで開くと、サイトを確認できます。

公開用ファイルを手元で確認するには、`npm run build` で `dist/` を作り、`npm run preview` を実行します。
