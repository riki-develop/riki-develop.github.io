# UNITED FOOTBALL TIMES

[本番サイト](https://unitedfootballtimes.com/) · [本番の更新履歴](https://github.com/riki-develop/riki-develop.github.io/actions/workflows/publish-youtube-highlights.yml) · [Cloudflare](https://dash.cloudflare.com/) · [Search Console](https://search.google.com/search-console?resource_id=sc-domain%3Aunitedfootballtimes.com) · [GA4](https://analytics.google.com/analytics/web/#/a215767954p569640401/reports/intelligenthome)

マンチェスター・ユナイテッドの試合日程・結果、プレミアリーグ順位表、動画、国内外のニュースを掲載する非公式ファンサイトです。**Cloudflare が3時間ごとに GitHub Actions を起動し、生成した6ページのHTMLを別の Worker が独自ドメインで配信します。** 本番のデータ取得時刻は[順位表](https://unitedfootballtimes.com/standings/)と[試合日程](https://unitedfootballtimes.com/matches/)で確認できます。

## 保守の入口

| やりたいこと | 最初に開く場所 |
| --- | --- |
| 最新のデータで再公開する | [本番ワークフロー](https://github.com/riki-develop/riki-develop.github.io/actions/workflows/publish-youtube-highlights.yml) → **Run workflow** → **master** → スキップ用のチェックは外したまま **Run workflow** |
| サイトが開かない、更新が止まった | [障害の切り分け](#障害の切り分け) → [復旧手順](#復旧手順) |
| どのサービスを管理するか知りたい | [全体構成](#全体構成) · [Cloudflare の設定](#cloudflare-の設定) · [権限と環境変数](#権限と環境変数) |
| 記事や画面を変更する | [画面と変更箇所](#画面と変更箇所) → [ローカル開発](#ローカル開発) → [公開後の確認](#公開後の確認) |
| 順位・動画・記事が欠けている | [データ取得と有効期限](#データ取得と有効期限) · [GitHub Actions の動作](#github-actions-の動作) |
| 検索流入やクリック数を調べる | [検索とアクセス計測](#検索とアクセス計測) |

## 全体構成

```mermaid
flowchart TD
    Repo["GitHub 上の master"] --> CI["GitHub Actions<br/>テストとデータ取得"]
    Timer["Cloudflare Cron<br/>united-football-times-scheduler"] -->|3時間ごと| Check["Actions で公開済みのビルド時刻を確認"]
    Fallback["GitHub schedule"] -->|30分後に再確認| Check
    Check -->|未更新または確認不能| CI
    Feeds["football-data.org・YouTube・Guardian・RSS"] --> CI
    CI --> Build["Vite で6ページを静的生成"]
    Build -->|cf deploy| Worker["Cloudflare Workers Static Assets<br/>united-football-times"]
    Reg["XServer ドメイン<br/>登録・更新・ネームサーバー指定"] -->|DNS を委任| DNS["Cloudflare DNS"]
    DNS -->|独自ドメイン| Worker
    Worker -->|HTTPS| Site["ブラウザ<br/>unitedfootballtimes.com"]
    Site --> GTM["Google タグ マネージャー"]
    GTM --> GA["GA4"]
    Repo -->|移転案内の変更時のみ| Old["GitHub Pages<br/>旧URLの案内ページ"]
    Old -.->|読者がリンクをクリック| Site
```

**閲覧時に必要なのは生成済みの静的ファイルです。** 試合・順位・動画一覧・記事はビルド時にHTMLへ埋め込みます。データ取得用のAPIキーはブラウザに渡しません。起動専用Workerは閲覧リクエストを処理しません。常駐のアプリサーバーやデータベースは使いません。動画再生、Xの埋め込み、アクセス計測は閲覧時に外部サービスへ接続します。

| 管理対象 | 管理場所と設定の基準 |
| --- | --- |
| ドメイン | [XServerドメイン](https://secure.xserver.ne.jp/xapanel/login/xdomain/) で `unitedfootballtimes.com` の登録、更新期限、自動更新、支払方法を管理。レンタルサーバーの契約とは別に確認 |
| DNS・HTTPS | Cloudflare の `unitedfootballtimes.com` ゾーン（Free）。XServer側のネームサーバーは `raina.ns.cloudflare.com` と `vicente.ns.cloudflare.com` |
| ソース・自動更新 | [GitHub リポジトリ](https://github.com/riki-develop/riki-develop.github.io) の `master` と [.github/workflows](.github/workflows/) |
| 実行環境 | Ubuntu の GitHub ホストランナー、Node.js 24、npm。`npm ci` は [package-lock.json](package-lock.json) を使用。リポジトリに残る `pnpm-lock.yaml` はCIで参照しない |
| 画面・ビルド | HTML、JavaScript ES Modules、SCSS。Vite 7 と Dart Sass。[package.json](package.json) にコマンド、[vite.config.js](vite.config.js) に生成処理を定義 |
| 配信 | [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)。公式CLI `cf` と `@cloudflare/build-output-utils` のバージョンは `package.json` に固定 |
| 旧URL | [riki-develop.github.io](https://riki-develop.github.io/) は移転案内のみ。各ページに新URLへのリンクと canonical を設定し、自動転送は行わない |

## GitHub Actions の動作

### 本番の更新

[Publish UNITED FOOTBALL TIMES to Cloudflare](.github/workflows/publish-youtube-highlights.yml) の `publish` ジョブが担当します。ファイル名は旧名称のままですが、6ページすべてを更新します。

| 起動条件 | 動作 |
| --- | --- |
| Cloudflare Cron | `37 */3 * * *`（UTC）。日本時間の 00:37、03:37、06:37、09:37、12:37、15:37、18:37、21:37 に開始予定 |
| GitHubの予備実行 | `7 1,4,7,10,13,16,19,22 * * *`（UTC）。日本時間の 01:07、04:07、07:07、10:07、13:07、16:07、19:07、22:07 に再確認 |
| push | `master` の変更が対象。`README.md`、`.gitignore`、`scripts/moved.mjs`、`.github/workflows/moved.yml`、`scheduler/**` だけの変更は対象外。対象ファイルを一緒に変更すると実行される |
| 手動 | **Actions → Publish UNITED FOOTBALL TIMES to Cloudflare → Run workflow**。ブランチは `master` を選び、強制更新する場合は `Skip if this three-hour slot has already been published` をオフにする。ほかのブランチではジョブをスキップ |

最初に `check` ジョブが [check-publication.mjs](scripts/check-publication.mjs) を実行します。Cloudflareからの起動（`workflow_dispatch`、`scheduled: true`）と予備実行では、[本番の build.json](https://unitedfootballtimes.com/build.json) の `builtAt`（UTC）を、判定時点で直近の更新予定時刻と比較します。たとえば日本時間10:07の確認で09:37以降のビルドが公開済みなら、`publish` をスキップし、データ取得用のAPIを呼び出しません。取得不能・不正値・未来の時刻なら更新を試みます。対象のpushと通常の手動実行では毎回更新します。

`publish` が必要な場合だけ次の処理が走ります。

1. **準備とテスト** — `actions/checkout@v4`、`actions/setup-node@v4`、`npm ci`、`npm test` の順に実行します。テストは外部APIの本番応答を保証しません。
2. **データ取得** — BBC・Guardian → 試合と順位 → 国内ニュース → YouTube の順に取得します。試合と国内ニュースでは前回分を復元し、取得後にキャッシュを保存します。
3. **本番ビルド** — `npm run build:cloudflare` でHTMLと静的ファイルを作ります。サイトマップ、robots.txt の参照先、全ページの canonical、旧ホスト名や `noindex` の混入を検査します。Actions ではGTMタグの欠落もエラーになります。
4. **事前確認と公開** — `npm run deploy:cloudflare -- --dry-run` が成功したら、同じ成果物を `npm run deploy:cloudflare` で公開します。Cloudflareの認証情報を渡すのは最後のステップだけです。

`check` の上限は3分、`publish` の上限は15分です。`concurrency` グループは `united-football-times-production` で、後続の実行が進行中の公開をキャンセルしない設定です。ジョブ内の `GITHUB_TOKEN` の権限は `contents: read` のみです。キャッシュの復元・保存と国内ニュースの取得は、ステップが失敗しても続行します。

> **3時間は実行予定の間隔です。** [GitHubの定期実行仕様](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)では混雑による遅延や未実行があり、公開リポジトリでは60日間活動がないと定期実行が無効になります。更新が止まったらワークフローの有効状態と最終成功時刻を確認してください。

### 定期更新の点検

1. [Cloudflare起動と手動実行](https://github.com/riki-develop/riki-develop.github.io/actions/workflows/publish-youtube-highlights.yml?query=event%3Aworkflow_dispatch) で `Cloudflare Cron` を探し、[予備実行](https://github.com/riki-develop/riki-develop.github.io/actions/workflows/publish-youtube-highlights.yml?query=event%3Aschedule) の `Scheduled backup check` と比較します。両方ともGitHub Actionsで動くため、Actions全体の停止中は公開できません。
2. 成功した実行でも `publish` がスキップされることがあります。`check` のログで `Live build` と `Slot` を確認します。実際の取得時刻は[順位表](https://unitedfootballtimes.com/standings/)・[試合日程](https://unitedfootballtimes.com/matches/)で確認します。ビルド時刻だけ進んだ場合はデータを再利用した可能性があります。
3. 予定を過ぎても更新されず進行中のジョブもなければ、`master` で手動実行します。Cloudflare起動だけ抜ける場合は、[起動専用Workerの保守](#起動専用workerの保守)を確認します。

### 旧 GitHub Pages の更新

[Publish GitHub Pages move notices](.github/workflows/moved.yml) は、`master` への push に [scripts/moved.mjs](scripts/moved.mjs) の変更が含まれる場合だけ起動します。`node scripts/moved.mjs` で `moved/` に案内ページを作り、`github-pages` 環境へ公開します。こちらだけが `pages: write` と `id-token: write` を使います。

- 案内ページは [scripts/site.mjs](scripts/site.mjs) の `pages` と `origin` を参照します。これらだけの変更では旧サイトは再生成されません。
- 旧URLを実験用に転用するときは、先に `moved.yml` を無効化または削除し、後日の案内更新で実験サイトが上書きされるのを防ぎます。

## Cloudflare の設定

| 項目 | 設定と確認場所 |
| --- | --- |
| Worker | **Workers & Pages → united-football-times**。[cloudflare.config.ts](cloudflare.config.ts) で名前と `compatibilityDate`（`2026-09-17`）を管理。スクリプトのエントリーポイントを持たない静的配信 |
| 公開ホスト | **Settings → Domains & Routes** で `unitedfootballtimes.com` が Custom Domain になっていることを確認。`workersDev: false`、`previewUrls: false` |
| HTTPS・URL | ゾーンの **SSL/TLS → Edge Certificates → Always Use HTTPS** は有効。`htmlHandling: 'force-trailing-slash'` により、ページURLは `/standings/` のように末尾に `/` を付ける |
| 配信履歴 | **Deployments** で配信中のバージョンを確認。Actions のデプロイログにある `Current Version ID` と照合 |
| DNS | **DNS → Records** で管理。独自ドメイン用のレコードはWorkersが管理する。Google所有権確認用のTXTレコードは維持する |

### ビルドと配信を分ける

| 操作 | 出力と影響 |
| --- | --- |
| `npm run build` | ローカル確認用の `dist/` を生成。`public/` の内容がコピーされるため、取得済みJSONを含む場合がある |
| `npm run build:cloudflare` | [scripts/cloudflare.mjs](scripts/cloudflare.mjs) が `.cloudflare/output/` を作り直す。Viteの生成物に `images/`、`favicon.svg`、`robots.txt` をコピーし、`build.json` を生成。`public/data/` は除外 |
| `npm run deploy:cloudflare -- --dry-run` | 直前のCloudflare用成果物を検査。アップロードや本番の認証確認は行わない |
| `npm run deploy:cloudflare` | **本番を更新**。`cf deploy --prebuilt --mode production` で生成済みファイルを送る。再取得・再ビルドは行わない |
| `npm run domain:cloudflare` | **配信先を変更**。初回接続・復旧用。`origin` のホスト名を含めてビルドし、`cf workers triggers deploy` でドメインを紐付ける。サイト本体の公開は別途必要 |

通常の更新には本番のActionsを使います。ローカルの古いデータで本番を上書きしないよう注意してください。ドメイン設定用のビルドを試した後は、通常の `npm run build:cloudflare` で成果物を作り直します。

認証済みの保守端末では、リポジトリ直下から以下の読み取り操作で確認できます。初回は `npm ci` 後に `npx cf auth login` を実行します。

```sh
npx cf auth whoami
npx cf zones list --name unitedfootballtimes.com
npx cf zones settings get always_use_https --zone unitedfootballtimes.com
npx cf workers get united-football-times
npx cf workers deployments list --worker united-football-times
```

### 起動専用Workerの保守

[united-football-times-scheduler](scheduler/worker.mjs) は [Cron Trigger](scheduler/cloudflare.config.ts) から [GitHubの起動API](https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event) を呼びます。公開URLはありません。スケジュール変更時は判定スクリプトの間隔・開始分、予備のcron、[テスト](test/scheduler.test.mjs)も合わせて変更します。

- **認証** — [GitHubのFine-grained token](https://github.com/settings/personal-access-tokens) で所有者 `riki-develop`、対象リポジトリ `riki-develop/riki-develop.github.io` のみ、Actions を Read and write、必須の Metadata を Read-only にします。権限は対象リポジトリのほかのワークフローにも及びます。
- **交換** — 有効期限前に同じ権限のトークンを発行し、起動専用Workerの本番Secret `GH_DISPATCH_TOKEN` を更新します。次の `Cloudflare Cron` がActionsに届いたら旧トークンを失効させます。値をリポジトリ、ログ、コマンド引数に残さないでください。
- **障害時** — Workerの実行ログで `Missing GH_DISPATCH_TOKEN` はSecret未設定、HTTP 401・403は期限や権限、404・422は対象リポジトリへのアクセス、ワークフロー名、ブランチ、入力項目を確認します。
- **コード変更** — サイトのActionsは起動専用Workerを更新しません。リポジトリ直下で以下を実行し、対象を確認してから `npm run deploy:scheduler` で反映します。[ビルド](scheduler/build.mjs) の出力先は `scheduler/.cloudflare/output/` です。反映後はSecretと次回の起動を確認します。

```sh
npm test
npm run deploy:scheduler -- --dry-run
npx cf workers get united-football-times-scheduler
npx cf workers secrets list --worker united-football-times-scheduler
```

## 権限と環境変数

以下はサイト公開用の設定です。[リポジトリの Settings → Secrets and variables → Actions](https://github.com/riki-develop/riki-develop.github.io/settings/secrets/actions) で管理します。保守の引き継ぎではGitHub、Cloudflare、XServer、データ提供元、GTM、GA4、Search Consoleの各管理画面に必要な権限で入れることを確認します。キーの値や認証画面のスクリーンショットはリポジトリに残しません。

| 種別 | 名前 | 使用先・未設定時の影響 |
| --- | --- | --- |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | Workerの所属アカウントを指定。ゾーンIDと区別する |
| Secret | `CLOUDFLARE_API_TOKEN` | デプロイに使用。期限切れや権限不足では公開に失敗 |
| Secret | `FOOTBALL_DATA_API_KEY` | [football-data.org](https://www.football-data.org/client/register) の試合・順位。未設定時はキャッシュも使わず公式リンクを表示 |
| Secret | `GUARDIAN_API_KEY` | [The Guardian](https://open-platform.theguardian.com/access/) の見出し取得。未設定時は次のビルドでAPI記事を除外 |
| Secret | `YOUTUBE_API_KEY` | YouTube Data API v3。未設定時のクリーンビルドでは手選びの動画を使用 |
| Variable | `GTM_CONTAINER_ID` | GTMウェブコンテナ。形式は `GTM-…`。未設定・不正な設定は本番ビルドで検出 |
| Variable | `GEKISAKA_RSS_APPROVED` | 掲載許可を確認した場合だけ `true` にする。それ以外は国内RSSを取得しない |
| Variable | `X_LIST_URL` | `https://x.com/i/lists/<リストID>`。未設定・形式不正時はユナイテッド公式を使用 |

**Cloudflareトークンの交換** — 現行のアカウントトークン名は `united-football-times-github-actions`。権限は対象Workerの **Individual Workers Editor** と `unitedfootballtimes.com` の **Workers Routes Write** です。[権限の範囲](https://developers.cloudflare.com/workers/authorization/workers/)を確認し、ほかのWorkerやドメインに広げないでください。

1. [Account API tokens](https://dash.cloudflare.com/?to=/:account/api-tokens) で対象アカウントを確認し、新しいトークンを発行します。
2. GitHubの **Repository secrets** で `CLOUDFLARE_API_TOKEN` を更新します。ローカルの `cf auth login` はActionsの認証を更新しません。
3. 本番ワークフローを手動実行し、公開成功とWorkerのバージョンを照合してから旧トークンを失効させます。漏えい時は対象トークンを直ちに失効させ、履歴を調査します。

## データ取得と有効期限

[readData()](scripts/site.mjs) が `public/data/` を読み、各ページにデータを渡します。以下のJSONはビルド用の中間ファイルです。**Actionsが成功していても、一部のデータは代替表示になり得ます。** 取得ステップのログと本番画面の両方を確認してください。

| 取得元・処理 | 内容・ファイル | 取得失敗時と期限 |
| --- | --- | --- |
| [football-data.org v4](scripts/update-football.mjs) | チームID 66、前後90日の試合とPL総合順位。 `football.json` | 試合と順位を別々に判定。取得後24時間未満の前回分を使い、なければ公式リンクを表示 |
| [BBC Sport RSS](scripts/update-bbc-news.mjs) | ユナイテッド関連の最大4件。 `bbc-news.json` | 失敗時は書き込みをスキップ。CIに前回分の復元はなく、ローカルでは既存ファイルが残る。公開後7日未満が対象 |
| [The Guardian API](scripts/update-guardian.mjs) | footballセクションのユナイテッド関連記事を最大5件。 `guardian-news.json` | 失敗時は `null`。取得後24時間と記事公開後7日のうち、早く到来する期限まで表示 |
| [ゲキサカ RSS](scripts/update-domestic-news.mjs) | 有効時のみ公開後72時間未満の記事を最大4件。 `domestic-news.json` | 前回試行から1時間以内の再取得を抑制。成功から48時間未満のキャッシュを再利用 |
| [YouTube Data API](scripts/update-youtube-highlights.mjs) | 4チャンネルを個別取得。 `youtube-highlights.json` | 件数不足、失敗、取得後48時間以上の場合に[手選びの動画](scripts/render/videos.mjs)で補完 |
| [Xタイムライン](src/js/xTimeline.js) | スクロールで表示領域に近づいたときに公式ウィジェットを読み込む | XのAPIキーとJSON保存は不要。埋め込みが使えなくてもアカウントへのリンクは残る |

- **キャッシュ** — `actions/cache@v4` の restore/save で `public/data/football.json`（`football-v1-`）と `.cache/domestic-news.json`（`domestic-news-v1-`）を復元・保存します。国内ニュースのキャッシュは取得を試みた回だけ保存します。互換性のない形式変更では、該当する保存キー、復元キー、接頭辞をまとめて更新します。
- **動画選定** — U-NEXTは公式の最新投稿50本から、日本で埋め込み可能な日本語実況のプレミアリーグ・ハイライトを選びます。残り3チャンネルは各最大36件を検索します。
- **記事選定** — [news.js](src/js/news.js) がURLや見出しの重複を除き、手動記事を優先します。公開24時間未満は `NEW`、7日以上経過した手動記事は「過去のピックアップ」に移ります。未来日付と無効な日付は表示しません。

> **更新が止まった場合** — ブラウザで期限切れの記事を非表示にしても、配信中のHTMLや保存済みファイルは残ります。[Guardianの利用条件](https://www.theguardian.com/open-platform/terms-and-conditions)に従い、取得から24時間以内にデータを更新または削除してください。復旧が間に合わない場合はGuardian取得を無効にして再ビルド・公開し、古い成果物や保存分も確認します。古いバージョンへの復旧時も同じ注意が必要です。
>
> [Guardianの開発者キー](https://open-platform.theguardian.com/access/)は非商用向けです。広告を導入する前に利用条件と[出典表示](https://www.theguardian.com/open-platform/logos)を確認してください。別ドメインでの検証・複製時には [football-data.orgの単一ドメイン条件（2.3）](https://www.football-data.org/about)を確認し、テスト用データを使います。

## 画面と変更箇所

試合時刻は日本時間、左側がホームチームです。表内のクラブ名は英語、本文中の略称は「ユナイテッド」に統一します。[トップ](https://unitedfootballtimes.com/)ではメインビジュアルと主要リーグへのリンクに続き、以下の順で表示します。

| コーナー | トップページ | 専用ページ |
| --- | --- | --- |
| 1. 試合日程・結果 | 次戦と直近の結果を表示。日程・結果をそれぞれ最大5試合まで展開可能 | [`/matches/`](https://unitedfootballtimes.com/matches/) 取得できた前後90日分の試合を一覧表示 |
| 2. プレミアリーグ順位表 | 上位5クラブとユナイテッド、その前後1クラブを表示。全20クラブに切り替え可能 | [`/standings/`](https://unitedfootballtimes.com/standings/) 全20クラブの順位とユナイテッドの勝点・勝敗成績 |
| 3. 動画・ハイライト | ユナイテッド公式3本、プレミアリーグのハイライト6本、WOWOWサッカー公式3本の計12本。ハイライトはU-NEXT（日本語）とPL公式（英語）を切り替え可能 | [`/videos/`](https://unitedfootballtimes.com/videos/) 4チャンネル各最大12本、計最大48本 |
| 4. 最新ニュース | 海外・国内メディア別に新着記事を表示。媒体での絞り込みと公開日順の並べ替えに対応 | [`/news/`](https://unitedfootballtimes.com/news/) 海外・国内の各欄に直接移動でき、過去のピックアップも展開して表示 |
| 5. Xピックアップ | 6アカウントへのリンク、次の対戦相手に関する投稿の検索リンク、ユナイテッド公式タイムライン | [トップページ内のX欄](https://unitedfootballtimes.com/#social) のみ |

### 選手とフォーメーション

- [選手一覧](https://unitedfootballtimes.com/players/) は [players.json](src/data/players.json) で管理します。選手は `players`、監督は `manager` を手動更新します。背番号が変わっても選手の `id` は維持します。
- [予想フォーメーション](https://unitedfootballtimes.com/players/#formation) の初期配置は [formation.json](src/data/formation.json) に攻撃側から順に指定します。旧URL `/formation/` は選手一覧のピッチへ移動します。
- ピッチまたは名簿から選手を選択します。出場中の選手同士は位置を交換します。編集はブラウザ内だけで、再読み込みすると初期配置に戻ります。画像はPNG（1080×1350）で保存できます。

### 変更するファイルの選び方

| 変更内容 | 実装・注意点 |
| --- | --- |
| ページ追加、タイトル、ナビ、表示順 | [scripts/site.mjs](scripts/site.mjs) の `pages` と `content()`。ページ数・パスを固定する [test/site.test.mjs](test/site.test.mjs) とこの表も更新 |
| 共通レイアウト・トップ画像・デザイン | [src/index.html](src/index.html)、[src/home.html](src/home.html)、[main.scss](src/styles/main.scss)、[公開画像](public/images/)。新しい種類の静的ファイルを追加したら [Cloudflareへのコピー対象](scripts/cloudflare.mjs) も確認 |
| 試合と順位表 | [football.js](src/js/football.js) が試合を選定し、[matchCentre.js](src/js/matchCentre.js) がHTMLを生成。[app.js](src/js/app.js) が期限判定、全件表示・折りたたみを制御 |
| 記事の手動追加 | [selectedArticles.js](src/js/selectedArticles.js) に `group`（国内は `domestic`、海外は `international`）、`source`、`title`、HTTPSの `url`、`publishedAt` を追加。日付だけなら日本時間の午前0時扱い |
| ニュースの表示・並べ替え | [render/news.mjs](scripts/render/news.mjs) と [app.js](src/js/app.js)。RSSの共通処理は [rss-articles.mjs](scripts/rss-articles.mjs) |
| 動画タブ・再生 | [render/videos.mjs](scripts/render/videos.mjs) の `sources` と [videos.js](src/js/videos.js)。カードをクリックするとYouTubeプレーヤーを生成 |
| Xのアカウント・対戦相手の検索 | [social.mjs](scripts/render/social.mjs) の `accounts` と次戦の対戦相手を使う検索リンク |

## ローカル開発

Node.js 24 と npm を用意し、リポジトリ直下で実行します。初回はAPIキーなしで起動できます。データがない場合は公式リンクや手選びの記事・動画で表示を確認します。

```sh
npm ci
npm run dev
```

開発サーバーは通常 `http://localhost:5173/` です。ターミナルに表示されたURLを開きます。作業後は別のターミナルまたはサーバー停止後に次を実行します。

```sh
npm test
npm run build
npm run build:cloudflare
npm run deploy:cloudflare -- --dry-run
```

- `npm run preview` で確認するのは `dist/` です。本番固有のファイルは `.cloudflare/output/` で確認します。
- [データ処理テスト](test/content.test.mjs)、[ページ生成テスト](test/site.test.mjs)、[動画テスト](test/videos.test.mjs) は `node --test` で実行します。ローカルの事前確認で本番のSecretsや配信先は変更しません。
- 実データが必要な場合だけ、ルートの `.env.local` に取得用のキーを `名前=値` 形式で保存します。GitHub Secretsはローカルに同期されません。キーを `VITE_` 付きの変数、ログ、コミットに含めないでください。
- `npm run update:football` と `npm run update:news` はViteの環境変数を読み込みます。YouTubeは `node --env-file=.env.local scripts/update-youtube-highlights.mjs`、国内RSSは `node --env-file=.env.local scripts/update-domestic-news.mjs` を使います。取得後に再ビルドします。

## 公開後の確認

1. Actions の最新実行で対象コミット・起動理由・終了状態を確認します。取得ログの `football-data.org matches`、`football-data.org standings`、`Guardian articles`、`YouTube highlights available` を確認します。テスト内の模擬エラーと実際の取得ステップを区別してください。
2. 最後のデプロイステップでバージョンIDを確認します。通常の公開ではドメインを設定し直さないため、`No targets deployed` と表示される場合があります。Workerの履歴と実際のURLで結果を判定します。
3. 次のコマンドで6ページと検索用ファイルがすべてHTTP 200、存在しないページとデータファイルが404、HTTPからHTTPSが301になることを確認します。
4. ブラウザで試合・順位表の取得時刻、全20クラブの展開、動画タブと再生、記事の絞り込みを確認します。変更したページの正規URL、画像、CSS・JavaScriptが正しく読み込まれることも確認します。

```sh
for url_path in / /matches/ /standings/ /players/ /videos/ /news/ /robots.txt /sitemap.xml /missing-page/ /data/football.json
do
  curl -sS -o /dev/null -w '%{http_code} %{url_effective}\n' "https://unitedfootballtimes.com${url_path}"
done
curl -sSI http://unitedfootballtimes.com/standings/
```

## 障害の切り分け

| 症状 | 調べる順番 |
| --- | --- |
| 更新が遅い・実行履歴がない | Actions の有効状態、実行イベント、ブランチ、除外パス、待機中のジョブを確認。必要なら `master` で手動実行 |
| Actions は成功したが順位や動画が欠ける | 実際の取得ステップの件数、`using previous data`、`no fresh data`、APIの利用枠・キー・有効期限、キャッシュ復元結果を確認 |
| `Missing GTM tag`、`Invalid metadata` | Actions Variables の `GTM_CONTAINER_ID`、`origin`、ページ定義、robots.txt、旧ホスト名・`noindex` の混入を確認 |
| デプロイ時に401・403 | 失敗したAPI、対象アカウント、トークンの有効性とWorkerの範囲を確認。DNSやルート変更は通常の更新と切り分ける |
| 旧サイトだけ変わらない | 案内ページのワークフローと `scripts/moved.mjs` の変更有無を確認。本番の再実行では更新されない |
| 独自ドメインが開かない | XServerの更新期限・ネームサーバー、Cloudflareのゾーン状態、DNS、Custom Domain、証明書、最後の配信バージョンを順に確認 |

### DNSとHTTPSを切り分ける

```sh
dig +short NS unitedfootballtimes.com
dig +short A unitedfootballtimes.com
dig +short @1.1.1.1 unitedfootballtimes.com A
dig +short @raina.ns.cloudflare.com unitedfootballtimes.com A
curl -sSI https://unitedfootballtimes.com/
```

通常の接続だけが名前解決に失敗する場合は、別回線で比較します。必要なら、直前の権威DNSの応答からIPv4アドレスを1件選び、次のようにそのリクエストだけ接続先を指定します。証明書検証は有効のままです。

```sh
ip=$(dig +short @raina.ns.cloudflare.com unitedfootballtimes.com A | head -n 1)
curl -sSI --resolve "unitedfootballtimes.com:443:${ip}" https://unitedfootballtimes.com/
```

これで200が返れば、端末や利用回線のDNSキャッシュ・リゾルバーも調べます。Cloudflareの配信IPは固定せず、診断で得たIPをDNS設定やhostsファイルへ転記しないでください。

## 復旧手順

**デプロイ前に失敗した場合** は、直近の公開版が正常か確認します。取得元の一時障害なら回復後に本番ワークフローを手動実行します。コードや設定が原因なら、修正してテストを通し、`master` に反映します。失敗ログだけで配信中のバージョンは判断できません。

**公開した変更でサイトが壊れた場合** は、次の順で復旧します。

1. 影響したURL、発生時刻、Actionsの実行URL、コミット、問題のWorkerバージョンIDを控えます。正常だった直近の実行ログから復旧候補のIDを探します。
2. 次の定期実行が修正前の状態を再公開するおそれがあれば、[本番ワークフローを一時停止](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)します。すでに進行中の実行も確認します。
3. コードだけを戻せる場合は、問題の変更を打ち消すコミットを作成し、テスト後に最新データで再公開します。緊急時は **Cloudflare → Workers & Pages → united-football-times → Deployments → 正常なバージョンのメニュー → Rollback** を使います。[Cloudflareの復旧手順](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)
4. 古いバージョンには当時のHTMLとデータも含まれます。取得時刻と記事の利用期限を確認してください。Workerを戻してもGitのコード、Secrets、DNSは元に戻りません。
5. 修正済みの `master` を確認し、停止したワークフローを再有効化します。手動で再実行し、[公開後の確認](#公開後の確認)を行います。次の定期実行でも取得時刻とバージョンが進むことを確認します。

## 検索とアクセス計測

- **Google Search Console** — [ドメインプロパティ](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Aunitedfootballtimes.com) で [sitemap.xml](https://unitedfootballtimes.com/sitemap.xml) の取得結果と検出数を確認します。6ページの検出とインデックス登録は別の状態です。登録状況は「URL 検査」、検索流入は「検索パフォーマンス」で確認します。
- **正規URL** — [site.mjs](scripts/site.mjs) の `origin` と `pages` から canonical、OGP、構造化データ、サイトマップを生成します。ドメイン変更時は [robots.txt](public/robots.txt)、WorkerのCustom Domain、旧サイト案内、Search Console、GA4のストリームURLも更新します。
- **GTM・GA4** — [Google タグ マネージャー](https://tagmanager.google.com/) の `GTM-5K2LXNB4` をビルド時に埋め込み、[GA4](https://analytics.google.com/analytics/web/#/a215767954p569640401/reports/intelligenthome) の既存ストリーム **UNITED FOOTBALL TIMES**（測定ID `G-NJPVPZ5JC1`）へ送ります。トップと順位表を開き、リアルタイムページで `/` と `/standings/` を確認します。

[クリック計測](src/js/analytics.js) は次のイベントを `window.dataLayer` に送ります。計測に問題がある場合は、ブラウザでのイベント発生、GTMのトリガーとタグ、GA4での受信の順に確認します。

| 操作 | イベント名 | パラメータ |
| --- | --- | --- |
| 動画カードをクリック | `video_click` | `video_id`、`video_source` |
| 元記事へのリンクをクリック | `article_click` | `article_url`、`article_source` |

保守で起動条件、配信先、権限、データの期限を変更したときは、該当する設定ファイルとこのREADMEを同じ変更で更新してください。
