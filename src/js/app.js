import '../styles/main.scss';
import { selectedArticles } from './selectedArticles.js';
import { selectedXPosts } from './selectedXPosts.js';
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

const loadBbcArticles = async () => {
  try {
    const response = await fetch('./data/bbc-news.json', {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return;
    const items = await response.json();
    if (!Array.isArray(items)) return;

    const feed = items.filter((item) =>
      typeof item?.title === 'string' && item.title.trim() &&
      typeof item.url === 'string' && /^https:\/\/www\.bbc\.(?:co\.uk|com)\/sport\/football\//i.test(item.url) &&
      typeof item.publishedAt === 'string' && Number.isFinite(publishedTime(item.publishedAt)));
    if (!feed.length) return;

    articles.push(...feed.map((item) => ({ ...item, group: 'international', source: bbcSource })));
    if (!selectedArticles.some((item) => item.source === bbcSource)) {
      newsSource.add(new Option(bbcSource, bbcSource), 1);
    }
    renderArticles();
  } catch {
    // Manually selected articles are already displayed.
  }
};

const shuffle = (items) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

const renderXPosts = () => {
  const grid = document.querySelector('#x-posts');
  const previous = document.querySelector('#x-previous');
  const next = document.querySelector('#x-next');
  const position = document.querySelector('#x-position');
  const posts = shuffle(selectedXPosts).slice(0, 9);
  grid.innerHTML = posts.map(({ account, id }) => `
    <li class="x-post">
      <div class="x-post__header">
        <a class="x-post__link" href="https://x.com/${escapeHtml(account)}/status/${escapeHtml(id)}"
          target="_blank" rel="noopener noreferrer" aria-label="@${escapeHtml(account)} の投稿をXで見る">
          @${escapeHtml(account)} <span aria-hidden="true">↗</span>
        </a>
        <span class="x-post__swipe">左右にスワイプ</span>
      </div>
      <div class="x-post__embed"></div>
    </li>`).join('');

  const cards = grid.children;
  const getScrollPosition = () => {
    const columns = Number(getComputedStyle(grid).getPropertyValue('--x-columns'));
    const step = cards.length > 1
      ? cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left
      : grid.clientWidth;
    const last = Math.max(0, cards.length - columns);
    const index = Math.min(last, Math.max(0, Math.round(grid.scrollLeft / (step || 1))));
    return { columns, index, last, step };
  };
  const updateControls = () => {
    const { columns, index, last } = getScrollPosition();
    const start = index + 1;
    const end = Math.min(index + columns, cards.length);
    const range = start < end ? `${start}–${end}` : end;
    const label = `${range} / ${cards.length}`;
    if (position.textContent !== label) position.textContent = label;
    previous.setAttribute('aria-disabled', index === 0);
    next.setAttribute('aria-disabled', index === last);
  };
  const scrollPosts = (direction) => {
    const { columns, index, last, step } = getScrollPosition();
    const target = Math.min(last, Math.max(0, index + direction * columns));
    if (target !== index) grid.scrollTo({ left: target * step });
  };
  previous.addEventListener('click', () => scrollPosts(-1));
  next.addEventListener('click', () => scrollPosts(1));
  let scrollTimer;
  grid.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(updateControls, 120);
  }, { passive: true });
  window.addEventListener('resize', updateControls);
  updateControls();

  const loadWidgets = () => {
    const script = document.createElement('script');
    script.src = 'https://platform.twitter.com/widgets.js';
    script.async = true;
    script.addEventListener('load', () => {
      const widgets = window.twttr?.widgets;
      if (!widgets) return;
      grid.querySelectorAll('.x-post__embed').forEach((container, index) => {
        widgets.createTweet(posts[index].id, container, { lang: 'ja', dnt: true, conversation: 'none' })
          .catch(() => { /* The post link remains available. */ });
      });
    }, { once: true });
    document.head.append(script);
  };

  if (!('IntersectionObserver' in window)) {
    loadWidgets();
    return;
  }

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    loadWidgets();
  }, { rootMargin: '300px' });
  observer.observe(grid);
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
loadBbcArticles();
renderXPosts();
loadVideos();
