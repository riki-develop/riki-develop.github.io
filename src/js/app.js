import '../styles/main.scss';
import { selectedArticles } from './selectedArticles.js';
import { loadXTimeline } from './xTimeline.js';
import { loadVideos } from './videos.js';
import { trackEvent } from './analytics.js';

const newsSource = document.querySelector('#news-source');
const newsOrder = document.querySelector('#news-order');
const bbcSource = 'BBC Sport';
const articles = [...selectedArticles];
const dateOnly = /^\d{4}-\d{2}-\d{2}$/;
const publishedTime = (date) => Date.parse(dateOnly.test(date) ? `${date}T00:00:00+09:00` : date);
const dayFormatter = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo',
  month: 'numeric',
  day: 'numeric',
});

const escapeHtml = (value) => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

const renderArticles = () => {
  const direction = newsOrder.value === 'oldest' ? 1 : -1;
  for (const group of ['international', 'domestic']) {
    const visible = articles
      .filter((article) => article.group === group && (!newsSource.value || article.source === newsSource.value))
      .sort((a, b) => direction * (publishedTime(a.publishedAt) - publishedTime(b.publishedAt)));

    const grid = document.querySelector(`#news-${group}`);
    grid.innerHTML = visible.map(({ source, title, publishedAt, url }) => `
      <article class="news-card">
        <a href="${escapeHtml(url)}" data-article-source="${escapeHtml(source)}" target="_blank" rel="noopener noreferrer">
          <p class="news-card__meta"><span>${escapeHtml(source)}</span>
            <time datetime="${escapeHtml(publishedAt)}">${dayFormatter.format(publishedTime(publishedAt))}</time></p>
          <h4${source === bbcSource ? ' lang="en"' : ''}>${escapeHtml(title)}</h4>
        </a>
      </article>`).join('') || '<p class="news-empty">該当する記事はありません。</p>';
  }
};

const trackArticleClick = (event) => {
  if (event.type === 'auxclick' && event.button !== 1) return;
  const link = event.target.closest('a[data-article-source]');
  if (!link) return;
  trackEvent('article_click', { article_url: link.href, article_source: link.dataset.articleSource });
};

const fetchJson = async (url) => {
  try {
    const response = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
};

const addFeedArticles = (items, { group, source, articleUrl }) => {
  if (!Array.isArray(items)) return;
  const urls = new Set(articles.map((article) => article.url.replace(/=$/, '')));
  const hasSource = articles.some((article) => article.source === source);
  const originalCount = articles.length;
  for (const item of items) {
    if (typeof item?.title !== 'string' || !item.title.trim() ||
      typeof item.url !== 'string' || !articleUrl.test(item.url) ||
      typeof item.publishedAt !== 'string' || !Number.isFinite(publishedTime(item.publishedAt))) continue;
    const key = item.url.replace(/=$/, '');
    if (urls.has(key)) continue;
    urls.add(key);
    articles.push({ ...item, group, source });
  }
  if (articles.length === originalCount) return;
  if (!hasSource) newsSource.add(new Option(source, source), 1);
  renderArticles();
};

const sources = [...new Set(selectedArticles.map((article) => article.source))];
for (const source of sources.sort((a, b) => a.localeCompare(b, 'ja'))) {
  newsSource.add(new Option(source, source));
}
newsSource.addEventListener('change', renderArticles);
newsOrder.addEventListener('change', renderArticles);

const latest = document.querySelector('#latest');
latest.addEventListener('click', trackArticleClick);
latest.addEventListener('auxclick', trackArticleClick);

renderArticles();
fetchJson('./data/bbc-news.json').then((items) => addFeedArticles(items, {
  group: 'international',
  source: bbcSource,
  articleUrl: /^https:\/\/www\.bbc\.(?:co\.uk|com)\/sport\/football\//i,
}));
fetchJson('./data/domestic-news.json').then((items) => addFeedArticles(items, {
  group: 'domestic',
  source: 'ゲキサカ',
  articleUrl: /^https:\/\/web\.gekisaka\.jp\/news\//i,
}));
loadXTimeline();
loadVideos();
