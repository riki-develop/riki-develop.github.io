# UNITED FOOTBALL TIMES

[公開サイト](https://riki-develop.github.io/) ｜ マンチェスター・ユナイテッドの試合、動画、国内外のニュースをまとめた非公式ファンサイトです。

## サイト構成

トップ（`/`）には各コーナーの要点を掲載し、次の4ページから詳しく見られます。

| ページ | 内容 |
| --- | --- |
| `/matches/` | 前後90日以内に取得できた試合日程・結果 |
| `/standings/` | プレミアリーグ全クラブの順位とマンUの成績 |
| `/videos/` | チャンネルごとに最大12本、合計最大36本 |
| `/news/` | 海外・国内のニュースと過去のピックアップ |

## トップページの掲載内容と更新方法

GitHub Actions が **毎時37分ごろ（日本時間）** にデータを取得し、サイトを更新します。自動更新のために毎回コードを変更する必要はありません。

| コンテンツ | 更新方法 | サイトで見られるもの |
| --- | --- | --- |
| マンUの試合日程・結果 | 自動 · football-data.org | 次戦と直近の結果。日程・結果をそれぞれ最大5試合まで展開可能 |
| 動画・ハイライト | 自動 · YouTube Data API | 新着順にマンU公式3本、プレミアリーグ公式6本、WOWOWサッカー公式3本。ページ内で再生 |
| 海外ニュース | 自動＋手動 | The Guardian（API）最大5件、BBC Sport（RSS）最大4件と手動で選んだ記事 |
| 国内ニュース | 現在は手動 | サッカーキング、ゲキサカの選定記事と各媒体のマンUページへのリンク |
| Xピックアップ | 公式埋め込み＋リンク | [@ManUtd](https://x.com/ManUtd) のタイムライン、6アカウント、次の対戦相手を公式投稿から探す検索リンク |
| プレミアリーグ順位表 | 自動 · football-data.org | 上位5クラブとマンU、その前後1クラブを表示。全20クラブに切り替え可能 |

- **試合**は日本時間で表示し、左がホームチームです。配信に遅れがあるため、取得時刻も表示します。
- **記事**は媒体で絞り込み、新しい順・古い順に並べ替えられます。見出しを選ぶと元記事が開きます。重複するURLや見出しはまとめ、手動で選んだ記事を優先します。
- **最新ニュース**には公開から7日未満の記事を掲載し、24時間未満の記事には `NEW` を付けます。7日以上経過した手動記事は「過去のピックアップ」に残ります。

## 手動で更新するには

- **記事を追加する**ときは、[selectedArticles.js](src/js/selectedArticles.js) に既存の形式で媒体名・見出し・URL・公開日を追加します。国内は `domestic`、海外は `international` です。
- **Xのアカウントを変更する**ときは、[social.mjs](scripts/render/social.mjs) の `accounts` を編集します。対戦相手の検索リンクは試合日程から自動で作ります。

変更したファイルを `master` に push すると、[公開ワークフロー](.github/workflows/publish-youtube-highlights.yml) がテスト・データ取得・ビルドを実行し、GitHub Pages に公開します。

データだけを今すぐ更新する場合は、[GitHub Actions](https://github.com/riki-develop/riki-develop.github.io/actions/workflows/publish-youtube-highlights.yml) で **Run workflow** を開き、`master` を選んで実行します。

## 技術構成

| 用途 | 使用技術 |
| --- | --- |
| 画面 | HTML、SCSS、JavaScript（ES Modules） |
| データ取得・テスト | Node.js 20、npm、GitHub Actions |
| ビルド・公開 | Vite 7（静的サイト生成）、Dart Sass、GitHub Pages |
| アクセス計測 | Google タグ マネージャー（GTM）、Google Analytics 4（GA4） |

[取得スクリプト](scripts/) が公開用のデータを `public/data/` に保存し、Vite がビルド時に試合・順位・動画・記事をHTMLに埋め込みます（SSG）。JavaScriptを無効にしても情報を読めます。絞り込み、動画のページ内再生、Xの埋め込みにはJavaScriptを使います。生成した JSON と `dist/` は Git の管理対象外です。

[ページ定義](scripts/site.mjs) から、ページ別のタイトル・説明・正規URL・OGP・構造化データと `sitemap.xml` を生成します。ドメイン変更時は同ファイルの `origin` と [robots.txt](public/robots.txt) のサイトマップURLを更新します。

<details>
<summary>GitHub Actions の設定とアクセス計測</summary>

[Settings → Secrets and variables → Actions](https://github.com/riki-develop/riki-develop.github.io/settings/secrets/actions) で設定します。APIキーは取得処理だけで使い、コードや公開ファイルには含めません。

| 種類 | 名前 | 用途 |
| --- | --- | --- |
| Secret | `FOOTBALL_DATA_API_KEY` | [football-data.org](https://www.football-data.org/client/register) の試合日程・結果と順位表 |
| Secret | `GUARDIAN_API_KEY` | [The Guardian Open Platform](https://open-platform.theguardian.com/access/) のマンU関連記事 |
| Secret | `YOUTUBE_API_KEY` | YouTube Data API v3 の動画検索 |
| Variable | `GEKISAKA_RSS_APPROVED` | 掲載許可を確認後、`true` でゲキサカのRSS取得を有効化 |
| Variable | `X_LIST_URL` | 公開XリストのURL（`https://x.com/i/lists/<リストID>`）。未設定時はマンU公式 |
| Variable | `GTM_CONTAINER_ID` | 本番ビルド時に埋め込むGTMコンテナID |

[クリック計測](src/js/analytics.js) では、GTM のデータレイヤーを通じて次のイベントを GA4 に送ります。

| 操作 | イベント名 | パラメータ |
| --- | --- | --- |
| 動画カードをクリック | `video_click` | `video_id`、`video_source` |
| 元記事へのリンクをクリック | `article_click` | `article_url`、`article_source` |

</details>

<details>
<summary>データの取得条件と更新に失敗した場合の動作</summary>

- [試合・順位表](scripts/update-football.mjs) は football-data.org v4 からマンU（ID 66）の前後90日分の試合とプレミアリーグの総合順位を別々に取得します。失敗した場合は取得後24時間未満の前回データを使い、利用できなければ公式サイトへ案内します。
- [動画検索](scripts/update-youtube-highlights.mjs) は各チャンネルから最大36本を取得します。件数が不足した場合や取得から48時間以上経過した場合は、[登録済みの動画](scripts/render/videos.mjs) で補います。
- [BBC Sport](scripts/update-bbc-news.mjs) はマンU向けRSS、[The Guardian](scripts/update-guardian.mjs) はマンUのタグを使って取得します。[記事の統合処理](src/js/news.js) で未来の日付や無効な日付を除外します。
- The Guardian の開発者キーは非商用向けです。取得に失敗した場合や取得から24時間経過した場合はAPI記事を表示しません。**更新が止まった場合は取得から24時間以内に、該当記事を含むトップ・ニュースのHTMLと `guardian-news.json` を再生成して公開するか、配信を停止してください。** 広告導入前に[利用規約](https://www.theguardian.com/open-platform/terms-and-conditions)と[出典表示](https://www.theguardian.com/open-platform/logos)を再確認してください。
- [ゲキサカのRSS](scripts/update-domestic-news.mjs) を有効にすると、公開から72時間未満のマンU関連記事を最大4件掲載します。取得は1時間に1回までで、失敗時は取得後48時間未満のデータを再利用します。
- [Xの埋め込み](src/js/xTimeline.js) はX公式ウィジェットを使います。X APIキーは不要で、投稿をサイト側に保存しません。

</details>

<details>
<summary>ローカル開発とテスト</summary>

GitHub Actions と同じ Node.js 20 系を使う場合は 20.19 以降が必要です。APIキーがなくても画面を確認できます。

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
