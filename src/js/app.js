import '../styles/main.scss';
import { selectedArticles } from './selectedArticles.js';
import { loadXTimeline } from './xTimeline.js';
import { loadVideos } from './videos.js';
import { trackEvent } from './analytics.js';
import { escapeHtml, fetchJson } from './common.js';
import { day, mergeNews } from './news.js';
import { loadFootball } from './matchCentre.js';

const newsSource = document.querySelector('#news-source');
const newsOrder = document.querySelector('#news-order');
const articleDate = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit',
});
const feeds = {};
let articles = [];

function newsCard({ source, title, time, url, guardian }) {
  const fresh = Date.now() - time < day ? '<b class="news-new">NEW</b>' : '';
  const author = guardian && [guardian.byline, guardian.copyright].filter(Boolean).map(escapeHtml).join(' · ');
  return `<article class="news-card">
    <a href="${escapeHtml(url)}" data-article-source="${escapeHtml(source)}" target="_blank" rel="noopener noreferrer">
      <p class="news-card__meta"><span>${escapeHtml(source)}${fresh}</span>
        <time datetime="${new Date(time).toISOString()}">${articleDate.format(time)}</time></p>
      <h4${source === 'BBC Sport' || guardian ? ' lang="en"' : ''}>${escapeHtml(title)}</h4>
      ${author ? `<small lang="en">${author}</small>` : ''}
    </a>
    ${guardian ? `<a class="guardian-credit" href="https://www.theguardian.com/" lang="en">
      <img loading="lazy" src="https://static.guim.co.uk/sys-images/Guardian/Pix/pictures/2010/03/01/poweredbyguardianBLACK.png" alt="Powered by The Guardian" />
    </a>` : ''}
  </article>`;
}

function renderArticles() {
  for (const group of ['international', 'domestic']) {
    const grid = document.querySelector('#news-' + group);
    const visible = articles.filter(a => a.group === group && (!newsSource.value || a.source === newsSource.value));
    grid.parentElement.hidden = Boolean(newsSource.value && !visible.length);
    if (newsOrder.value === 'oldest') visible.reverse();
    const recent = visible.filter(a => !a.archive);
    const older = visible.filter(a => a.archive);
    const open = grid.querySelector('details')?.open || !recent.length;
    grid.innerHTML = recent.map(newsCard).join('') ||
      '<p class="news-empty">過去7日間の該当記事はありません。</p>';
    if (older.length) {
      grid.insertAdjacentHTML('beforeend', `<details class="news-archive" ${open ? 'open' : ''}>
        <summary>過去のピックアップ（${older.length}件）</summary>${older.map(newsCard).join('')}
      </details>`);
    }
  }
}

function refreshArticles() {
  articles = mergeNews(selectedArticles, feeds);
  const sources = [...new Set(articles.map(a => a.source))].sort((a, b) => a.localeCompare(b, 'ja'));
  const previous = newsSource.value;
  newsSource.replaceChildren(new Option('すべての媒体', ''), ...sources.map(s => new Option(s, s)));
  if (sources.includes(previous)) newsSource.value = previous;
  renderArticles();
}

const trackArticleClick = (event) => {
  if (event.type === 'auxclick' && event.button !== 1) return;
  const link = event.target.closest('a[data-article-source]');
  if (!link) return;
  trackEvent('article_click', { article_url: link.href, article_source: link.dataset.articleSource });
};

newsSource.addEventListener('change', renderArticles);
newsOrder.addEventListener('change', renderArticles);
const latest = document.querySelector('#latest');
latest.addEventListener('click', trackArticleClick);
latest.addEventListener('auxclick', trackArticleClick);

refreshArticles();
for (const name of ['bbc', 'guardian', 'domestic']) {
  fetchJson('./data/' + name + '-news.json').then(data => {
    if (!data) return;
    feeds[name] = data;
    if (name === 'guardian') {
      const ttl = Date.parse(data.fetchedAt) + day - Date.now();
      if (ttl > 0 && ttl <= day) setTimeout(() => {
        delete feeds.guardian;
        refreshArticles();
      }, ttl);
    }
    refreshArticles();
  });
}
loadFootball();
loadXTimeline();
loadVideos();
