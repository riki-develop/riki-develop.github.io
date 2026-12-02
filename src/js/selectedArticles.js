const numberWebArticles = [
  {
    title: 'パラグアイ戦終盤、鈴木彩艶はなぜゴール前を離れたのか',
    url: 'https://number.bunshun.jp/articles/-/872885',
    publishedAt: '2026-12-01T17:00:00+09:00',
  },
  {
    title: '鈴木彩艶のプレーを英国の識者とチームメイトはどう見ているか',
    url: 'https://number.bunshun.jp/articles/-/872852',
    publishedAt: '2026-11-30T07:07:00+09:00',
  },
  {
    title: '谷村海那が語る日本代表デビューと横浜FMでの目標',
    url: 'https://number.bunshun.jp/articles/-/872849',
    publishedAt: '2026-11-28T17:03:00+09:00',
  },
  {
    title: '写真で振り返る、鎌田大地との対戦前に見せた久保建英のプレー',
    url: 'https://number.bunshun.jp/articles/-/872853',
    publishedAt: '2026-11-28T17:00:00+09:00',
  },
  {
    title: 'ブラジル人記者が振り返る森保ジャパンの最終戦',
    url: 'https://number.bunshun.jp/articles/-/872818',
    publishedAt: '2026-11-26T06:02:00+09:00',
  },
];

const soccerKingArticles = [
  {
    title: 'U-17日本代表が韓国に勝利し、W杯の16強へ',
    url: 'https://www.soccer-king.jp/news/world/wc/20261201/2233736.html',
    publishedAt: '2026-12-01',
    category: '日本代表',
  },
  {
    title: 'カイトがベルギー1部ルーヴェンの監督に就任',
    url: 'https://www.soccer-king.jp/news/world/world_other/20261201/2233709.html',
    publishedAt: '2026-12-01',
    category: '海外',
  },
  {
    title: '郷家友太のゴールで神戸がACLEのニューカッスル戦に勝利',
    url: 'https://www.soccer-king.jp/news/japan/acl/20261201/2233681.html',
    publishedAt: '2026-12-01',
    category: '国内',
  },
  {
    title: '清水のGK佐々木智太郎がU-21の試合で恩師・玉田圭司と再会',
    url: 'https://www.soccer-king.jp/news/japan/jl/20261201/2233616.html',
    publishedAt: '2026-12-01',
    category: '国内',
  },
  {
    title: 'モナコがヒートマップで紹介した南野拓実の運動量',
    url: 'https://www.soccer-king.jp/news/world/fra/20261201/2233541.html',
    publishedAt: '2026-12-01',
    category: '海外',
  },
];

export const selectedArticles = [
  ...numberWebArticles.map((article) => ({ ...article, source: 'Number Web', category: 'コラム' })),
  ...soccerKingArticles.map((article) => ({ ...article, source: 'サッカーキング' })),
];
