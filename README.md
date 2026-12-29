# UNITED FOOTBALL TIMES

[UNITED FOOTBALL TIMES](https://unitedfootballtimes.com/) は、マンチェスター・ユナイテッドの試合日程・結果、プレミアリーグ順位表、動画、国内外のニュースをまとめた非公式ファンサイトです。

## サイト構成

試合日程・結果と順位表では、クラブ名を英語（Manchester United など）で表示します。日本語での略称は「ユナイテッド」に統一しています。

トップページ（`/`）では、メインビジュアルと主要リーグの公式サイトへのリンクに続き、次の5つのコーナーを上から順に表示します。

| コーナー | トップページ | 専用ページ |
| --- | --- | --- |
| 1. 試合日程・結果 | 次戦と直近の結果を表示。日程・結果をそれぞれ最大5試合まで展開可能 | [`/matches/`](https://unitedfootballtimes.com/matches/) 取得できた前後90日分の試合を一覧表示 |
| 2. プレミアリーグ順位表 | 上位5クラブとユナイテッド、その前後1クラブを表示。全20クラブに切り替え可能 | [`/standings/`](https://unitedfootballtimes.com/standings/) 全20クラブの順位とユナイテッドの勝点・勝敗成績 |
| 3. 動画・ハイライト | ユナイテッド公式3本、プレミアリーグのハイライト6本、WOWOWサッカー公式3本の計12本。ハイライトはU-NEXT（日本語）とPL公式（英語）を切り替え可能 | [`/videos/`](https://unitedfootballtimes.com/videos/) 4チャンネル各最大12本、計最大48本 |
| 4. 最新ニュース | 海外・国内メディア別に新着記事を表示。媒体での絞り込みと公開日順の並べ替えに対応 | [`/news/`](https://unitedfootballtimes.com/news/) 海外・国内の各欄に直接移動でき、過去のピックアップも展開して表示 |
| 5. Xピックアップ | 6アカウントへのリンク、次の対戦相手に関する投稿の検索リンク、ユナイテッド公式タイムライン | [トップページ内のX欄](https://unitedfootballtimes.com/#social) のみ |

## コンテンツの更新方法

GitHub Actions が **3時間ごと（1日8回）** に試合・順位表・動画・海外記事のデータを取得し、5ページをまとめて再公開します。実行予定は日本時間の 00:37、03:37、06:37、09:37、12:37、15:37、18:37、21:37 です。

- **試合・順位表**は football-data.org から取得します。試合は日本時間で表示し、左がホームチームです。配信に遅れがあるため、取得時刻も表示します。
- **動画**は YouTube Data API で取得し、ページ内で再生できます。トップのプレミアリーグ欄では、最初にU-NEXT フットボールを表示します。
- **海外記事**は The Guardian（API、最大5件）と BBC Sport（RSS、最大4件）から自動取得し、手動で選んだ記事も掲載します。
- **国内記事**は現在、サッカーキングとゲキサカから手動で選んでいます。各媒体のユナイテッド関連ページにもリンクしています。
- **X**は閲覧時に [@ManUtd](https://x.com/ManUtd) のタイムラインを読み込みます。埋め込みが表示されない場合も各アカウントへのリンクを使えます。次戦が決まっているときは、対戦相手の名前でユナイテッド公式の投稿を検索できます。

記事は重複を整理し、手動で選んだものを優先します。「最新ニュース」には公開から7日未満の記事を掲載し、24時間未満の記事には `NEW` を付けます。7日以上経過した手動記事は「過去のピックアップ」に残ります。

## 手動で更新するには

- **トップページの掲載順を変える**ときは、[site.mjs](scripts/site.mjs) の `content()` にある `case '/'` の順番と、このREADMEの「サイト構成」を合わせて更新します。ヘッダーのメニュー順は同じファイルの `pages` で定義し、末尾にXを追加しています。
- **記事を追加する**ときは、[selectedArticles.js](src/js/selectedArticles.js) に既存の形式で媒体名・見出し・URL・公開日を追加します。国内は `domestic`、海外は `international` です。
- **Xのアカウントを変更する**ときは、[social.mjs](scripts/render/social.mjs) の `accounts` を編集します。対戦相手の検索リンクは試合日程から自動で作ります。

変更したファイルを `master` に push すると、[公開ワークフロー](.github/workflows/publish-youtube-highlights.yml) がテスト・データ取得・ビルドを実行し、Cloudflare Workers に公開します。

データだけを今すぐ更新する場合は、[GitHub Actions](https://github.com/riki-develop/riki-develop.github.io/actions/workflows/publish-youtube-highlights.yml) で **Run workflow** を開き、`master` を選んで実行します。

## Cloudflare Workers への公開

GitHub Actions は3時間ごと、master へのサイト関連の push 時、手動実行時に、既存の Worker `united-football-times` を更新します。公開先は `https://unitedfootballtimes.com/` です。独自ドメインは初回のみ設定し、通常の更新時はDNSを変更しません。workers.dev とプレビューURLは無効です。

| コマンド | 用途 |
| --- | --- |
| `npm run build:cloudflare` | APIデータをHTMLに埋め込み、公開ファイルを `.cloudflare/output/` に生成。取得したJSONは配信しません |
| `npm run deploy:cloudflare -- --dry-run` | 生成済みのファイルと設定を確認 |
| `npm run deploy:cloudflare` | 直前に生成したファイルを本番へ公開。通常は最新のAPIデータとGTMを使えるActionsから実行 |
| `npm run domain:cloudflare` | 初回の独自ドメイン設定専用。Workerの配信設定だけを反映 |

旧 GitHub Pages は [移転案内](scripts/moved.mjs) を変更した場合だけ更新されます。各旧ページには対応する新ページへのリンクを掲載し、自動転送は行いません。別の実験サイトに使う際は [.github/workflows/moved.yml](.github/workflows/moved.yml) を外してください。

## 技術構成

| 用途 | 使用技術 |
| --- | --- |
| 画面 | HTML、SCSS、JavaScript（ES Modules） |
| データ取得・テスト | Node.js 24、npm、GitHub Actions |
| ビルド・公開 | Vite 7（静的サイト生成）、Dart Sass、Cloudflare Workers Static Assets |
| アクセス計測 | Google タグ マネージャー（GTM）、Google Analytics 4（GA4） |

[取得スクリプト](scripts/) が公開用のデータを `public/data/` に保存し、Vite がビルド時に試合・順位・動画・記事をHTMLに埋め込みます（SSG）。JavaScriptを無効にしても情報を読めます。絞り込み、動画のページ内再生、Xの埋め込みにはJavaScriptを使います。生成した JSON と `dist/` は Git の管理対象外です。

[ページ定義](scripts/site.mjs) から、ページ別のタイトル・説明・正規URL・OGP・構造化データと `sitemap.xml` を生成します。ドメインは同ファイルの `origin` と [robots.txt](public/robots.txt) で管理します。

<details>
<summary>GitHub Actions の設定とアクセス計測</summary>

[Settings → Secrets and variables → Actions](https://github.com/riki-develop/riki-develop.github.io/settings/secrets/actions) で設定します。外部データ取得用のAPIキーは取得処理だけで使い、コードや公開ファイルには含めません。

| 種類 | 名前 | 用途 |
| --- | --- | --- |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | 配信先のアカウントID |
| Secret | `CLOUDFLARE_API_TOKEN` | 対象Workerを更新するためのトークン。デプロイ時のみ使用 |
| Secret | `FOOTBALL_DATA_API_KEY` | [football-data.org](https://www.football-data.org/client/register) の試合日程・結果と順位表 |
| Secret | `GUARDIAN_API_KEY` | [The Guardian Open Platform](https://open-platform.theguardian.com/access/) のユナイテッド関連記事 |
| Secret | `YOUTUBE_API_KEY` | YouTube Data API v3 の動画検索 |
| Variable | `GEKISAKA_RSS_APPROVED` | 掲載許可を確認後、`true` でゲキサカのRSS取得を有効化 |
| Variable | `X_LIST_URL` | 公開XリストのURL（`https://x.com/i/lists/<リストID>`）。未設定時はユナイテッド公式 |
| Variable | `GTM_CONTAINER_ID` | 本番ビルド時に埋め込むGTMコンテナID |

[クリック計測](src/js/analytics.js) では、GTM のデータレイヤーを通じて次のイベントを GA4 に送ります。

| 操作 | イベント名 | パラメータ |
| --- | --- | --- |
| 動画カードをクリック | `video_click` | `video_id`、`video_source` |
| 元記事へのリンクをクリック | `article_click` | `article_url`、`article_source` |

</details>

<details>
<summary>データの取得条件と更新に失敗した場合の動作</summary>

- [試合・順位表](scripts/update-football.mjs) は football-data.org v4 からユナイテッド（ID 66）の前後90日分の試合とプレミアリーグの総合順位を別々に取得します。失敗した場合は取得後24時間未満の前回データを使い、利用できなければ公式サイトへ案内します。
- [動画取得](scripts/update-youtube-highlights.mjs) は、U-NEXT公式の最新投稿50本から、日本で視聴・埋め込み可能なプレミアリーグのハイライトを選びます。日本語音声はAPIの言語情報、未設定時は概要欄の実況・解説表記で判定します。他の3チャンネルは各最大36本を検索します。件数不足や取得から48時間経過した際は[登録済みの動画](scripts/render/videos.mjs)で補います。
- [BBC Sport](scripts/update-bbc-news.mjs) はユナイテッド向けRSS、[The Guardian](scripts/update-guardian.mjs) はユナイテッドのタグを使って取得します。[記事の統合処理](src/js/news.js) で未来の日付や無効な日付を除外します。
- The Guardian の開発者キーは非商用向けです。取得に失敗した場合や取得から24時間経過した場合はAPI記事を表示しません。**更新が止まった場合は取得から24時間以内に、該当記事を含むトップ・ニュースのHTMLと `guardian-news.json` を再生成して公開するか、配信を停止してください。** 広告導入前に[利用規約](https://www.theguardian.com/open-platform/terms-and-conditions)と[出典表示](https://www.theguardian.com/open-platform/logos)を再確認してください。
- [ゲキサカのRSS](scripts/update-domestic-news.mjs) を有効にすると、公開から72時間未満のユナイテッド関連記事を最大4件掲載します。取得は1時間に1回までで、失敗時は取得後48時間未満のデータを再利用します。
- [Xの埋め込み](src/js/xTimeline.js) はX公式ウィジェットを使います。X APIキーは不要で、投稿をサイト側に保存しません。

</details>

<details>
<summary>ローカル開発とテスト</summary>

GitHub Actions と同じ Node.js 24 を使用します。APIキーがなくても画面を確認できます。

```sh
npm ci
npm run dev
```

| コマンド | 用途 |
| --- | --- |
| `npm run update:news` | BBC Sport と The Guardian の記事を取得 |
| `npm run update:football` | 試合日程・結果と順位表を取得 |
| `node --env-file=.env.local scripts/update-youtube-highlights.mjs` | YouTube動画を取得 |
| `npm test` | データ処理と5ページの静的生成をテスト |
| `npm run build` | 公開用ファイルを `dist/` に出力 |
| `npm run preview` | ビルド結果を確認 |

ローカルでAPIを使う場合は、リポジトリ直下の `.env.local` に必要なキーを上記の Secret と同じ名前で設定します。GitHub の Secrets はローカルには引き継がれません。最新データでビルドする場合は、先に各取得コマンドを実行します。

</details>
