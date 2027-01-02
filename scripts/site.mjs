import { readFileSync } from 'node:fs';
import { escapeHtml } from '../src/js/common.js';
import { credit, renderMatches, renderStandings } from '../src/js/matchCentre.js';
import { renderNews } from './render/news.mjs';
import { renderSocial } from './render/social.mjs';
import { renderPlayers, renderFormation } from './render/squad.mjs';
import { renderVideos } from './render/videos.mjs';

export const origin = 'https://unitedfootballtimes.com';
const brand = 'UNITED FOOTBALL TIMES';
export const pages = [
  {
    path: '/', label: 'ホーム', title: 'ユナイテッドと世界のサッカー',
    description: 'マンチェスター・ユナイテッドの試合日程・結果、プレミアリーグ順位表、公式動画、国内外の最新ニュースをまとめた非公式ファンサイト。',
  },
  {
    path: '/matches/', label: '試合日程・結果', title: 'ユナイテッドの試合日程・結果',
    description: 'マンチェスター・ユナイテッドの次戦と直近の試合結果を掲載。キックオフは日本時間、左側がホームチームです。',
  },
  {
    path: '/standings/', label: '順位表', title: 'プレミアリーグ順位表',
    description: 'プレミアリーグ各クラブの試合数、得失点差、勝点を一覧で比較。マンチェスター・ユナイテッドの順位と今季の成績も確認できます。',
  },
  {
    path: '/players/', label: '選手一覧', title: 'ユナイテッドの選手一覧',
    description: 'マンチェスター・ユナイテッドの選手をポジション別に紹介。背番号、日本語・英語の選手名、国籍を確認できます。',
  },
  {
    path: '/formation/', label: 'フォーメーション', title: 'ユナイテッドの予想フォーメーション',
    description: '現在はサンプルの配置を掲載しています。次戦の予想や公式の先発発表とは異なります。選手を選ぶと名簿の該当箇所へ移動します。',
  },
  {
    path: '/videos/', label: '動画', title: 'ユナイテッドの動画と試合ハイライト',
    description: 'マンチェスター・ユナイテッドの公式動画、U-NEXT フットボールとプレミアリーグ公式の試合ハイライト、WOWOWサッカーの映像を紹介します。',
  },
  {
    path: '/news/', label: 'ニュース', title: 'ユナイテッドの最新ニュース',
    description: 'マンチェスター・ユナイテッドの試合や移籍をめぐる報道を海外・国内メディア別に掲載。気になる見出しから各媒体の元記事へ進めます。',
  },
];

export function readData(directory = 'public/data') {
  function read(name) {
    try {
      return JSON.parse(readFileSync(`${directory}/${name}.json`, 'utf8'));
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      if (!(error instanceof SyntaxError)) throw error;
      console.warn(`Ignoring invalid ${name}.json`);
      return null;
    }
  }
  return {
    football: read('football') || {}, videos: read('youtube-highlights'),
    feeds: { guardian: read('guardian-news'), bbc: read('bbc-news'), domestic: read('domestic-news') },
  };
}

function metadata(page) {
  const url = origin + page.path;
  const title = page.path === '/' ? brand + ' | ' + page.title : page.title + ' | ' + brand;
  const schema = page.path === '/' ? {
    '@context': 'https://schema.org', '@type': 'WebSite', name: brand, url, inLanguage: 'ja',
  } : {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: page.title, url, inLanguage: 'ja',
    isPartOf: { '@type': 'WebSite', name: brand, url: origin + '/' },
    breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'ホーム', item: origin + '/' },
      { '@type': 'ListItem', position: 2, name: page.label, item: url },
    ] },
  };
  return `<title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(page.description)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="ja_JP" />
    <meta property="og:site_name" content="${brand}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(page.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${origin}/images/united-night.jpg" />
    <meta property="og:image:width" content="1774" />
    <meta property="og:image:height" content="887" />
    <meta property="og:image:alt" content="赤い旗と照明に彩られた夜のサッカースタジアム" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>`;
}

function introduction({ label, title, description }) {
  const heading = title.split(/(?<=ユナイテッドの)/).map(part => `<span>${escapeHtml(part)}</span>`).join('');
  return `<header class="page-intro">
    <div>
      <nav aria-label="パンくず"><a href="/">ホーム</a><span aria-hidden="true"> / </span><span aria-current="page">${label}</span></nav>
      <h1>${heading}</h1><p>${description}</p>
    </div>
  </header>`;
}

function content(path, { football, videos, feeds }, now, listUrl) {
  switch (path) {
    case '/matches/': return renderMatches(football.matches, now, true) + credit;
    case '/standings/': return renderStandings(football.standings, now, true) + credit;
    case '/players/': return renderPlayers();
    case '/formation/': return renderFormation();
    case '/videos/': return renderVideos(videos, now, true);
    case '/news/': return renderNews(feeds, now, true);
    case '/': return [
      readFileSync('src/home.html', 'utf8'),
      renderMatches(football.matches, now, false),
      renderStandings(football.standings, now, false),
      credit,
      renderVideos(videos, now, false),
      renderNews(feeds, now, false),
      renderSocial(football.matches, now, listUrl),
      `<div class="manifesto"><p class="eyebrow">OUR GAME. OUR STORIES.</p>
        <p class="manifesto__copy">ユナイテッドから、<br />世界のフットボールへ。</p></div>`,
    ].join('\n');
    default: throw new Error('Unknown page ' + path);
  }
}

export function renderPage(template, page, data, now, listUrl) {
  const nav = pages.slice(1).map(({ path, label }) =>
    `<a href="${path}"${path === page.path ? ' aria-current="page"' : ''}>${label}</a>`).join('\n');
  const intro = page.path === '/' ? '' : introduction(page);
  return template.replace('<!--metadata-->', () => metadata(page))
    .replace('<!--navigation-->', () => nav + '<a href="/#social">X</a>')
    .replace('<!--content-->', () => intro + content(page.path, data, now, listUrl));
}

export function sitemap() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(page => `  <url><loc>${origin}${page.path}</loc></url>`).join('\n')}
</urlset>\n`;
}
