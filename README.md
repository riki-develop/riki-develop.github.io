# UNITED FOOTBALL TIMES

マンチェスター・ユナイテッドを中心に、試合日程・結果、プレミアリーグ順位表、公式動画、国内外のサッカーニュースを届ける非公式ファンサイトです。

[公開サイト](https://riki-develop.github.io/)

## 技術構成

| 項目 | 使用技術・構成 |
| --- | --- |
| フロントエンド | HTML、SCSS、JavaScript（ES Modules、DOM API、Fetch API） |
| ビルド | Vite 7.3.8、Dart Sass 1.108.2（`package-lock.json` の解決済みバージョン） |
| 実行環境・依存関係 | Node.js 20（GitHub Actions）、npm、`npm ci` |
| 公開 | GitHub Actionsでデータを取得してビルドし、`dist/` をGitHub Pagesにデプロイする静的サイト |
| 外部サービス | YouTube Data API v3、The Guardian Open Platform、football-data.org v4、BBC Sport RSS、ゲキサカRSS（有効化時）、X公式ウィジェット |
| SEO・計測 | canonical、OGP、Xカード、`WebSite` JSON-LD、SVGファビコン、Google Tag Manager（任意） |

更新スクリプトはGitHub Actions上で外部データを取得し、公開用のJSONを生成します。ブラウザは同一サイト上のJSONを読み込み、YouTubeの再生プレーヤーとXのタイムラインは各サービスから読み込みます。

## マンチェスターUの試合とプレミアリーグ順位表

[更新処理](scripts/update-football.mjs) が [football-data.org](https://www.football-data.org/) の v4 API を2回呼び出し、必要な項目だけを `public/data/football.json` に保存します。

- 試合は `/teams/66/matches` の前後90日間からチームID 66の対戦を抽出。契約プランで取得できる大会が対象です。動画の上に次戦と直近の試合結果を配置し、それぞれ最大5試合まで展開できます。日時は日本時間、左側がホームです。`TIMED` は時刻付き、`SCHEDULED` は時刻未定、`FINISHED` は得点が確定したものだけを表示します。
- 順位表は `/competitions/PL/standings` の総合順位（`TOTAL`）を使用します。上位5クラブとマンUの前後1クラブを初期表示し、ボタンで全順位に切り替えます。スマホでは順位・クラブ・試合数・得失差・勝点を表示します。
- 試合と順位表は個別に更新します。取得失敗時は GitHub Actions のキャッシュにある取得後24時間未満の成功データを使用します。キー未登録や期限切れの場合は各公式サイトのリンクを利用できます。
- [無料プラン](https://www.football-data.org/pricing)は結果・日程の配信に遅れがあります。取得時刻と出典をページ内に表示します。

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
| The Guardian（海外メディア） | [Open Platform](https://open-platform.theguardian.com/access/) の `/search` から `football/manchester-united` タグを新着順で検索 | 直近7日以内の英語記事を最大5件。原文見出し、提供された署名・著作権表示、元記事リンクと公式ロゴを表示 |
| ゲキサカ（国内メディア） | [海外サッカーRSS](https://web.gekisaka.jp/feed?category=foreign) を `GEKISAKA_RSS_APPROVED=true` のときに取得。既定では無効 | 見出しがマンU関連の公開から72時間未満の記事を最大4件表示 |
| 手動選定（海外・国内） | [記事リスト](src/js/selectedArticles.js) を編集して再公開 | The Guardian、Sky Sports、The Independent、サッカーキング、ゲキサカなど |

- [BBC Sport](scripts/update-bbc-news.mjs) と [ゲキサカ](scripts/update-domestic-news.mjs) は [共通RSSパーサー](scripts/rss-articles.mjs) を利用します。[The Guardian](scripts/update-guardian.mjs) は API から取得します。公開用ファイルは `public/data/` の `bbc-news.json`、`domestic-news.json`、`guardian-news.json` です。
- [記事の統合処理](src/js/news.js) は手動記事を優先します。追跡パラメータやURL末尾の差を吸収し、記事IDを含むクエリは保持します。正規化後12文字以上の同一見出しも同じ期間内で1件にまとめます。
- 未来・無効な日付は除外し、24時間未満に NEW を付けます。最新欄は公開後7日未満（ゲキサカRSSは72時間未満）です。それ以前の手動記事は「過去のピックアップ」に残します。日付のみの手動記事は日本時間の0時として扱います。媒体・日付順の絞り込みとGA4記事クリック計測は各欄で共通です。
- Guardian の開発者キーは非商用向けです。[利用規約](https://www.theguardian.com/open-platform/terms-and-conditions) と [出典表示](https://www.theguardian.com/open-platform/logos) を確認し、広告導入時には利用条件を再確認してください。毎回再取得し、失敗時・キー未設定時は空にします。ブラウザでも取得後24時間で表示から除外します。**配信停止・更新障害時は24時間以内に公開JSONも差し替えるか削除してください**。静的ファイルは次のデプロイまで残ります。
- ゲキサカの取得は直近1時間に試行済みならスキップします。取得に失敗した場合、GitHub Actionsキャッシュに取得から48時間未満のスナップショットがあれば再利用します。RSSのJSONが利用できない場合も、手動選定の記事を表示します。 [ゲキサカ利用規約](https://web.gekisaka.jp/agreement)

## Xピックアップ

- [マンチェスターU公式アカウント](https://x.com/ManUtd) の公開タイムラインを表示します。[表示コード](src/js/xTimeline.js) は、欄が画面に近づいたときに `platform.twitter.com/widgets.js` を読み込みます。投稿の取得と描画はXのウィジェットがブラウザ上で行います。X APIキーは不要です。
- 埋め込みが利用できない場合は、Xの公式アカウントへのリンクと、`src/index.html` に登録した公式投稿へのリンクを表示します。公開環境では、Xのタイムライン配信先がHTTP 429を返し、リンク表示になったケースを確認しています。
- 表示先を公開リストに変更する場合は `X_LIST_URL` を設定して再公開します。URL形式は `https://x.com/i/lists/<リストID>` です。 [X公式のタイムライン埋め込み](https://help.x.com/en/using-x/embed-x-feed)

## 更新・デプロイ

[公開ワークフロー](.github/workflows/publish-youtube-highlights.yml) は、`master` へのpush、日本時間の毎時37分ごろ（cron `37 * * * *`）、または `master` を選んだ手動実行で起動します。

1. `npm ci` で依存関係をインストールし、`npm test` を実行します。
2. BBC Sport、The Guardian、ゲキサカ（有効化時）、試合・順位表、YouTubeの公開用JSONを生成します。
3. `npm run build` で `src/` をビルドし、`public/` のファイルと一緒に `dist/` へ出力します。
4. GitHub Pagesのアーティファクトとして `dist/` をアップロードしてデプロイします。

データ生成先は `public/data/` です。生成された各JSONと `dist/` はGitの管理対象外です。手動選定の記事はGitで管理し、変更をpushすると公開に反映されます。

### GitHub Actionsの設定

リポジトリの **Settings → Secrets and variables → Actions** で設定します。変更をすぐ反映する場合は **Actions → Publish site with YouTube highlights → Run workflow** で `master` を選びます。

| 名前 | 種類 | 用途 |
| --- | --- | --- |
| `GUARDIAN_API_KEY` | Secret | [The Guardian のキーを取得](https://open-platform.theguardian.com/access/)。非商用なら Developer を選択 |
| `FOOTBALL_DATA_API_KEY` | Secret | [football-data.org で登録](https://www.football-data.org/client/register)。試合と順位表で共用 |
| `YOUTUBE_API_KEY` | Secret | YouTube Data API v3 の取得用 |
| `GEKISAKA_RSS_APPROVED` | Variable | RSSの見出しをサイトに掲載できることを配信元に確認した後、値を `true` にして国内記事の自動取得を有効化 |
| `X_LIST_URL` | Variable | 任意の公開XリストURL。未設定時はマンU公式のタイムライン |
| `GTM_CONTAINER_ID` | Variable | 任意のWeb用GTMコンテナID（`GTM-` で始まる値） |

APIキーは [GitHub Actions の Secrets](https://github.com/riki-develop/riki-develop.github.io/settings/secrets/actions) で **New repository secret** から個別に登録してください。両サービスは独立して有効になります。キーを `VITE_` 付きの変数、リポジトリや公開用JSONに含めないでください。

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
| `npm run update:news` | BBC SportとThe Guardianのニュースを更新 |
| `npm run update:football` | マンUの試合日程・結果と順位表を更新 |
| `npm test` | 通信不要の単体テストを実行 |
| `npm run build` | `dist/` に公開用ファイルを生成 |
| `npm run preview` | ビルド済みの `dist/` をプレビュー |

ローカルで追加APIを使う場合は、リポジトリ直下の `.env.local` に `GUARDIAN_API_KEY` と `FOOTBALL_DATA_API_KEY` を設定し、各更新コマンドを実行します。ビルドする場合は更新後に `npm run build` を実行してください。

GTMや公開Xリストをローカルで試す場合は、リポジトリ直下の `.env.local` に `GTM_CONTAINER_ID` や `X_LIST_URL` を設定します。GTMは `npm run build` でタグが挿入され、`npm run preview` で確認できます。

| パス | 役割 |
| --- | --- |
| `src/index.html` | ページ構造、メタ情報、Xの代替リンク |
| `src/styles/` | SCSS |
| `src/js/` | 試合・順位表・動画・記事・Xの表示、手動選定データ、クリック計測 |
| `scripts/` | 試合・順位表・YouTube・記事データの取得と変換 |
| `public/` | 画像、ファビコン、公開用JSON |
| `dist/` | GitHub Pagesに公開するビルド成果物 |
