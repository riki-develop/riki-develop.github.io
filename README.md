# UNITED FOOTBALL TIMES

マンチェスター・ユナイテッドを中心に、公式動画と国内外のサッカーニュースを届ける非公式ファンサイトです。

[公開サイトを見る](https://riki-develop.github.io/)

## 使っている技術

- **HTML・SCSS・JavaScript** — ページの構成、見た目、記事や動画の表示。
- **Vite** — 手元での確認と公開用ファイルの生成。
- **GitHub Actions・GitHub Pages** — 動画一覧の更新、ビルド、公開。

## 動画と記事の更新

- **動画・ハイライト** — YouTube Data API で、マンチェスターU公式の新着を3本、プレミアリーグ公式のハイライトを6本、WOWOWサッカー公式の新着を3本取得します。PCは3列、スマホは2列です。取得件数が足りない場合は、事前に選んだ公式動画で補います。
- **ニュース** — 海外・国内に分けて新しい順に表示します。BBC Sport のマンチェスターU向けRSSは公開時に自動で更新します。ゲキサカの自動更新を有効にすると、海外サッカーRSSからマンU関連記事を最大4件取得します。手動で選んだ記事は `src/js/selectedArticles.js` に登録します。
- **Xピックアップ** — マンチェスターU公式の公開タイムラインをX公式ウィジェットで表示します。投稿はX側で更新されます。埋め込みが表示されない場合は、選定した公式投稿とアカウントへのリンクからXを開けます。

YouTube の自動更新には、GitHub のリポジトリシークレット `YOUTUBE_API_KEY` が必要です。GitHub Actions が `master` への push 時と毎時37分に動画を取得し、`dist/` を GitHub Pages に公開します。

## 国内ニュースの自動更新とXリストの設定

- **ゲキサカ** — 公式RSSの見出しをサイトに掲載できることを配信元に確認したら、GitHubの **Settings → Secrets and variables → Actions → Variables** に `GEKISAKA_RSS_APPROVED` を `true` で登録します。毎時37分ごろの公開時に取得し、媒体名・見出し・公開日・元記事へのリンクを表示します。
- **X** — 公開リストへ切り替えるには、GitHubの **Settings → Secrets and variables → Actions → Variables** に `X_LIST_URL` として `https://x.com/i/lists/…` を登録し、再公開します。 [X公式のタイムライン埋め込み](https://help.x.com/en/using-x/embed-x-feed)

設定後は **Actions → Publish site with YouTube highlights → Run workflow** から公開できます。国内ニュースの取得が一時的に失敗したときは、前回の取得結果を一定期間使い、その後も手動で登録した記事が表示されます。

## アクセス計測

GitHub の **Settings → Secrets and variables → Actions → Variables** に、Web用のGTMコンテナIDを `GTM_CONTAINER_ID` として登録します。登録後の公開から、サイトがGTMを読み込みます。手元で試す場合は、プロジェクト直下の `.env.local` に同じ変数を設定してビルドします。

GTMでは、GA4の測定ID（`G-` で始まるID）を使う **Google タグ**を全ページで実行するよう設定します。クリックもGA4で集計するには、次のカスタムイベントをトリガーに、それぞれ同じ名前のGA4イベントタグを設定してコンテナを公開します。

| イベント名 | 計測する操作 | データレイヤーの変数 |
| --- | --- | --- |
| `video_click` | 公式動画カードを開く | `video_id`、`video_source` |
| `article_click` | 元記事へのリンクを開く | `article_url`、`article_source` |

[GTMでGA4を設定する](https://support.google.com/tagmanager/answer/9442095?hl=ja)

## 主なフォルダ

- `src/` — ページ、スタイル、表示処理。
- `public/` — メインビジュアルなど、ビルドに含める素材。
- `scripts/` — YouTube データの取得処理。
- `dist/` — ビルドで生成される公開用フォルダ。

## 手元で確認する

GitHub Actions と同じ Node.js 20 を使います。

```sh
npm ci
npm run dev
```

公開用のビルドは `npm run build`、そのプレビューは `npm run preview` です。
