export const selectedArticles = [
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
].map((article) => ({ ...article, source: 'Number Web', category: 'コラム' }));
