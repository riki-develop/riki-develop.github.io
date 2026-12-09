# UNITED FOOTBALL TIMES

マンチェスター・ユナイテッドを中心に、公式動画と国内外のサッカーニュースを届ける非公式ファンサイトです。

[公開サイト](https://riki-develop.github.io/)

## 技術構成

| 項目 | 使用技術・構成 |
| --- | --- |
| フロントエンド | HTML、SCSS、JavaScript（ES Modules、DOM API、Fetch API） |
| ビルド | Vite 4.5.14、Dart Sass 1.108.2（`package-lock.json` の解決済みバージョン） |
| 実行環境・依存関係 | Node.js 20（GitHub Actions）、npm、`npm ci` |
| 公開 | GitHub Actionsでデータを取得してビルドし、`dist/` をGitHub Pagesにデプロイする静的サイト |
| 外部サービス | YouTube Data API v3、BBC Sport RSS、ゲキサカRSS（有効化時）、X公式ウィジェット |
| SEO・計測 | canonical、OGP、Xカード、`WebSite` JSON-LD、SVGファビコン、Google Tag Manager（任意） |

更新スクリプトはGitHub Actions上で外部データを取得し、公開用のJSONを生成します。ブラウザは同一サイト上のJSONを読み込み、YouTubeの再生プレーヤーとXのタイムラインは各サービスから読み込みます。

## 動画・ハイライト

### 取得

[動画取得スクリプト](scripts/update-youtube-highlights.mjs) が YouTube Data API v3 の `search.list` をチャンネルごとに1回呼び出します。各リクエストは `order=date`、`regionCode=JP`、`videoEmbeddable=true`、`videoSyndicated=true` で最大36件を検索します。

| 表示順 | チャンネル | チャンネルID | 検索語 | 表示上限 |
| --- | --- | --- | --- | --- |
| 1 | マンチェスターU公式 | `UC6yW44UGJJBvYTlfC7CRg2Q` | チャンネル内の新着 | 3本 |
| 2 | プレミアリーグ公式 | `UCG5qGWdu8nIRZqJ_GgDwQ-w` | `highlights\|every goal` | 6本 |
| 3 | WOWOWサッカー公式 | `UCJQj2lbG_3w8UrncJd7JZXw` | チャンネル内の新着 | 3本 |

取得結果は、更新時刻 `refreshedAt` とチャンネル別の `{ id, title }` を `public/data/youtube-highlights.json` に保存します。APIキーはGitHub Actionsの取得ステップで使用します。

### 表示・再生

[動画の表示コード](src/js/videos.js) は、チャンネル別に新着順で表示し、動画IDの重複を除きます。取得結果が不足している場合や、データがない、または48時間以上経過している場合は、同ファイル内の登録済み公式動画で補います。サムネイルは `i.ytimg.com` から遅延読み込みし、幅540px以下は2列、それより広い画面は3列です。

動画カードを通常クリックすると、HTMLの `<dialog>` を開き、`youtube-nocookie.com` の埋め込みプレーヤーを生成します。「×」、背景クリック、Escキーで閉じると iframe を破棄します。モーダル内の「YouTubeで見る」から元動画を開けます。

## 記事

| 取得元 | 更新方法 | 掲載条件・件数 |
| --- | --- | --- |
| BBC Sport（海外メディア） | [マンU向けRSS](https://feeds.bbci.co.uk/sport/football/teams/manchester-united/rss.xml) を公開ワークフローで取得 | BBC Sport のサッカー記事URLに絞り、英語のRSS見出しを最大4件表示 |
| ゲキサカ（国内メディア） | [海外サッカーRSS](https://web.gekisaka.jp/feed?category=foreign) を `GEKISAKA_RSS_APPROVED=true` のときに取得。既定では無効 | 見出しがマンU関連の公開から72時間未満の記事を最大4件表示 |
| 手動選定（海外・国内） | [記事リスト](src/js/selectedArticles.js) を編集して再公開 | The Guardian、Sky Sports、The Independent、サッカーキング、ゲキサカなど |

- 取得処理は [BBC Sport](scripts/update-bbc-news.mjs) と [ゲキサカ](scripts/update-domestic-news.mjs) に分かれています。[共通のRSSパーサー](scripts/rss-articles.mjs) が `{ title, url, publishedAt }` に変換し、それぞれ `public/data/bbc-news.json` と `public/data/domestic-news.json` に保存します。
- [ブラウザ側](src/js/app.js) は手動選定の記事を先に表示し、RSSのJSONを読み込んで同じ一覧に追加します。重複URLは手動選定の記事を優先します。海外・国内の2つの欄に分け、媒体で絞り込み、新着順・古い順を切り替えられます。公開日は日本時間で表示します。
- 記事カードには媒体名・見出し・公開日を表示し、元記事へリンクします。手動選定データの項目は `group`（`international` / `domestic`）、`source`、`title`、`url`、`publishedAt` です。日付のみの `YYYY-MM-DD` は日本時間の0時として扱います。
- ゲキサカの取得は直近1時間に試行済みならスキップします。取得に失敗した場合、GitHub Actionsキャッシュに取得から48時間未満のスナップショットがあれば再利用します。RSSのJSONが利用できない場合も、手動選定の記事を表示します。 [ゲキサカ利用規約](https://web.gekisaka.jp/agreement)

## Xピックアップ

- [マンチェスターU公式アカウント](https://x.com/ManUtd) の公開タイムラインを表示します。[表示コード](src/js/xTimeline.js) は、欄が画面に近づいたときに `platform.twitter.com/widgets.js` を読み込みます。投稿の取得と描画はXのウィジェットがブラウザ上で行います。X APIキーは不要です。
- 埋め込みが利用できない場合は、Xの公式アカウントへのリンクと、`src/index.html` に登録した公式投稿へのリンクを表示します。公開環境では、Xのタイムライン配信先がHTTP 429を返し、リンク表示になったケースを確認しています。
- 表示先を公開リストに変更する場合は `X_LIST_URL` を設定して再公開します。URL形式は `https://x.com/i/lists/<リストID>` です。 [X公式のタイムライン埋め込み](https://help.x.com/en/using-x/embed-x-feed)

## 更新・デプロイ

[公開ワークフロー](.github/workflows/publish-youtube-highlights.yml) は、`master` へのpush、日本時間の毎時37分ごろ（cron `37 * * * *`）、または `master` を選んだ手動実行で起動します。

1. `npm ci` で依存関係をインストールします。
2. BBC Sport、ゲキサカ（有効化時）、YouTubeの公開用JSONを生成します。
3. `npm run build` で `src/` をビルドし、`public/` のファイルと一緒に `dist/` へ出力します。
4. GitHub Pagesのアーティファクトとして `dist/` をアップロードしてデプロイします。

データ生成先は `public/data/` です。生成された各JSONと `dist/` はGitの管理対象外です。手動選定の記事はGitで管理し、変更をpushすると公開に反映されます。

### GitHub Actionsの設定

リポジトリの **Settings → Secrets and variables → Actions** で設定します。変更をすぐ反映する場合は **Actions → Publish site with YouTube highlights → Run workflow** で `master` を選びます。

| 名前 | 種類 | 用途 |
| --- | --- | --- |
| `YOUTUBE_API_KEY` | Secret | YouTube Data API v3 の取得用 |
| `GEKISAKA_RSS_APPROVED` | Variable | RSSの見出しをサイトに掲載できることを配信元に確認した後、値を `true` にして国内記事の自動取得を有効化 |
| `X_LIST_URL` | Variable | 任意の公開XリストURL。未設定時はマンU公式のタイムライン |
| `GTM_CONTAINER_ID` | Variable | 任意のWeb用GTMコンテナID（`GTM-` で始まる値） |

## アクセス計測

`GTM_CONTAINER_ID` を設定すると、本番ビルド時に [Viteの設定](vite.config.js) がGTMのタグを挿入します。GTMでGA4の測定ID（`G-` で始まる値）を使うGoogleタグを全ページで実行するよう設定し、コンテナを公開します。クリックをGA4で集計する場合は、次のデータレイヤーイベントに対応するカスタムイベントトリガーとGA4イベントタグも設定します。 [GTMでGA4を設定する](https://support.google.com/tagmanager/answer/9442095?hl=ja)

| イベント名 | 発火条件 | パラメータ |
| --- | --- | --- |
| `video_click` | 動画カードを開く | `video_id`、`video_source` |
| `article_click` | 記事カードから元記事へのリンクを開く | `article_url`、`article_source` |

## ローカル開発

GitHub Actionsと同じ Node.js 20 系（20.19以降）を使います。

```sh
npm ci
npm run dev
```

| コマンド | 用途 |
| --- | --- |
| `npm run dev` | Vite開発サーバーを起動 |
| `npm run update:news` | BBC SportのRSSを取得してローカルのJSONを更新 |
| `npm run build` | `dist/` に公開用ファイルを生成 |
| `npm run preview` | ビルド済みの `dist/` をプレビュー |

GTMや公開Xリストをローカルで試す場合は、リポジトリ直下の `.env.local` に `GTM_CONTAINER_ID` や `X_LIST_URL` を設定します。GTMは `npm run build` でタグが挿入され、`npm run preview` で確認できます。

| パス | 役割 |
| --- | --- |
| `src/index.html` | ページ構造、メタ情報、Xの代替リンク |
| `src/styles/` | SCSS |
| `src/js/` | 動画・記事・Xの表示、手動選定データ、クリック計測 |
| `scripts/` | YouTube・記事データの取得と変換 |
| `public/` | 画像、ファビコン、公開用JSON |
| `dist/` | GitHub Pagesに公開するビルド成果物 |
