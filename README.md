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

Jリーグ公式ハイライト動画チャンネルとプレミアリーグ公式チャンネルを YouTube Data API v3 で検索し、埋め込み可能なハイライトを各1本表示します。毎時37分に検索し、1回の更新で検索枠を2回分使います。検索結果は公開用のファイルだけに保存し、Git の履歴には入れません。結果がないときや48時間以上古いときは、YouTube の検索リンクを表示します。

有効にするには、Google Cloud で YouTube Data API v3 を有効にし、APIキーを GitHub のリポジトリシークレット `YOUTUBE_API_KEY` に登録します。GitHub の **Settings → Pages → Source** で **GitHub Actions** を選び、**Actions → Publish site with YouTube highlights** を実行してください。

## 主なフォルダ

- `src/` — ページの見た目や動きを編集する場所
- `public/data/` — ニュースと動画のデータの保存先
- `scripts/` — データの取得や公開用ファイルの準備をする処理
- `.github/workflows/` — 自動更新の設定

## 手元で確認する

Node.js が入っていれば、プロジェクトのフォルダで次のコマンドを実行できます。

```sh
npm ci
npm run dev
```

ターミナルに表示された URL をブラウザで開くと、サイトを確認できます。
