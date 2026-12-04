import '../styles/main.scss';
import { selectedArticles } from './selectedArticles.js';
import { selectedXPosts } from './selectedXPosts.js';

const articlePageSize = 6;
const newsSource = document.querySelector('#news-source');
const newsOrder = document.querySelector('#news-order');

const state = {
  articles: [...selectedArticles],
  videos: [],
  visibleArticles: articlePageSize,
};

const dateFormatter = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
const dayFormatter = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo',
  month: 'numeric',
  day: 'numeric',
});
const dateOnly = /^\d{4}-\d{2}-\d{2}$/;
const parsePublishedAt = (value) => Date.parse(dateOnly.test(value) ? `${value}T00:00:00+09:00` : value);

const escapeHtml = (value = '') => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

const formatDate = (value) => {
  const date = parsePublishedAt(value);
  if (Number.isNaN(date)) return '';
  return (dateOnly.test(value) ? dayFormatter : dateFormatter).format(date);
};

const articleMarkup = (article, index) => {
  const isBbcArticle = article.source === 'BBC Sport';
  return `
  <article class="news-card ${index === 0 ? 'news-card--lead' : ''}">
    <a href="${escapeHtml(article.url)}" target="_blank" rel="noopener noreferrer">
      <div class="news-card__media">
        ${article.image ? `<img src="${escapeHtml(article.image)}" alt="" loading="lazy" />` : '<div class="news-card__fallback" aria-hidden="true">FOOTBALL</div>'}
        <span class="news-card__category">${escapeHtml(article.category || 'NEWS')}</span>
      </div>
      <div class="news-card__body">
        <p class="news-card__meta"><span>${escapeHtml(article.source)}</span><time datetime="${escapeHtml(article.publishedAt)}">${formatDate(article.publishedAt)}</time></p>
        <h3${isBbcArticle ? ' lang="en"' : ''}>${escapeHtml(article.title)}</h3>
        ${index === 0 && article.summary ? `<p class="news-card__summary">${escapeHtml(article.summary)}</p>` : ''}
        <span class="text-link">記事を読む</span>
      </div>
    </a>
  </article>`;
};

const renderArticles = () => {
  const grid = document.querySelector('#news-grid');
  const showMore = document.querySelector('#show-more');
  const source = newsSource.value;
  const direction = newsOrder.value === 'oldest' ? 1 : -1;
  const articles = state.articles
    .filter((article) => !source || article.source === source)
    .sort((a, b) => direction * (parsePublishedAt(a.publishedAt) - parsePublishedAt(b.publishedAt)));

  grid.innerHTML = articles.slice(0, state.visibleArticles).map(articleMarkup).join('');
  showMore.hidden = state.visibleArticles >= articles.length;
};

const initializeNewsControls = () => {
  const sources = [...new Set(state.articles.map((article) => article.source))];
  sources.sort((a, b) => a.localeCompare(b, 'ja'));
  for (const source of sources) {
    newsSource.add(new Option(source, source));
  }
  newsSource.disabled = false;
  newsOrder.disabled = false;
  renderArticles();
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
  const posts = shuffle(selectedXPosts).slice(0, 3);
  grid.innerHTML = posts.map(({ account, id }) => `
    <li class="x-post">
      <div class="x-post__embed"></div>
      <a class="x-post__link" href="https://x.com/${escapeHtml(account)}/status/${escapeHtml(id)}"
        target="_blank" rel="noopener noreferrer">@${escapeHtml(account)} の投稿をXで見る</a>
    </li>`).join('');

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

const renderVideos = () => {
  const grid = document.querySelector('#video-grid');
  const selected = shuffle(state.videos).slice(0, 3);

  grid.innerHTML = selected.map((video, index) => `
    <article class="video-card">
      <a href="${escapeHtml(video.url)}" target="_blank" rel="noopener noreferrer">
        <div class="video-card__media">
          <img src="${escapeHtml(video.thumbnail)}" alt="" loading="lazy" />
          <span class="play-button" aria-hidden="true"></span>
          <span class="video-card__number">0${index + 1}</span>
        </div>
        <div class="video-card__body">
          <p>${escapeHtml(video.channel)}</p>
          <h3>${escapeHtml(video.title)}</h3>
          <time datetime="${escapeHtml(video.publishedAt)}">${formatDate(video.publishedAt)}</time>
        </div>
      </a>
    </article>`).join('');
};

const highlightSources = [
  {
    key: 'premier-league',
    label: 'プレミアリーグ公式',
    fallback: ['ECy9JJndqBY', '7bwGAuuKEuQ'],
  },
  {
    key: 'manchester-united',
    label: 'マンチェスター・ユナイテッド公式',
    fallback: ['ktIYwUO4hzg', '6yRcbNZcKgg'],
  },
];

const fetchHighlights = async () => {
  try {
    const response = await fetch('./data/youtube-highlights.json', {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return;
    const { refreshedAt, videos } = await response.json();
    const age = Date.now() - Date.parse(refreshedAt);
    if (age >= 0 && age < 48 * 60 * 60 * 1000) return videos;
  } catch {
    // The curated videos cover missing or unavailable API results.
  }
};

const loadHighlights = async () => {
  const videos = await fetchHighlights();
  const sources = highlightSources.map(({ key, label, fallback }) => {
    const results = [videos?.[key]].flat();
    const ids = results.filter((id) => typeof id === 'string' && /^[A-Za-z0-9_-]{11}$/.test(id));
    const fresh = shuffle([...new Set(ids)]).map((id) => ({ id, label }));
    const curated = shuffle(fallback).map((id) => ({ id, label }));
    return { fresh, curated };
  });

  const selected = sources.map(({ fresh, curated }) => fresh[0] ?? curated[0]);
  const isUnselected = ({ id }) => selected.every((video) => video.id !== id);
  const moreFresh = sources.flatMap(({ fresh }) => fresh).filter(isUnselected);
  const moreCurated = sources.flatMap(({ curated }) => curated).filter(isUnselected);
  const third = shuffle(moreFresh.length ? moreFresh : moreCurated)[0];

  document.querySelector('#highlights-grid').innerHTML = shuffle([...selected, third]).map(({ id, label }) => `
    <article>
      <h4>${label}</h4>
      <div class="highlights__player">
        <iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${label}のハイライト（YouTube）"
          loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
      </div>
      <a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener noreferrer">YouTubeで見る</a>
    </article>`).join('');
};

const showError = () => {
  document.querySelector('#news-error').hidden = false;
  document.querySelector('#video-grid').innerHTML = '<div class="error-card error-card--dark"><strong>動画を読み込めませんでした。</strong></div>';
  document.querySelector('#last-updated').textContent = '取得エラー';
};

const fetchContent = async (url) => {
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`Content request failed: ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data.articles) || !data.articles.length ||
      !Array.isArray(data.videos) || data.videos.length < 3) {
    throw new Error('Content is incomplete');
  }
  return data;
};

const loadContent = async () => {
  try {
    const localContent = './data/content.json';
    const freshContent = 'https://raw.githubusercontent.com/riki-develop/riki-develop.github.io/master/public/data/content.json';
    const data = location.hostname === 'riki-develop.github.io'
      ? await fetchContent(freshContent).catch(() => fetchContent(localContent))
      : await fetchContent(localContent);

    state.articles = [...data.articles, ...selectedArticles];
    state.videos = data.videos;

    document.querySelector('#last-updated').textContent = `${formatDate(data.generatedAt)} JST`;
    renderVideos();
  } catch (error) {
    console.error(error);
    showError();
  }
  initializeNewsControls();
};

for (const control of [newsSource, newsOrder]) {
  control.addEventListener('change', () => {
    state.visibleArticles = articlePageSize;
    renderArticles();
  });
}

document.querySelector('#show-more').addEventListener('click', () => {
  state.visibleArticles += articlePageSize;
  renderArticles();
});

document.querySelector('#shuffle-videos').addEventListener('click', renderVideos);

const nextKickoff = document.querySelector('#next-match-kickoff');
if (Date.parse(nextKickoff.dateTime) <= Date.now()) {
  document.querySelector('#next-match-details').hidden = true;
  document.querySelector('#next-match-expired').hidden = false;
}

loadContent();
renderXPosts();
loadHighlights();
