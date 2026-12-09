import { trackEvent } from './analytics.js';

const player = document.querySelector('#video-player');
const frame = document.querySelector('#video-frame');
const external = document.querySelector('#video-external');
const videoId = /^[\w-]{11}$/;

const sources = [
  {
    key: 'manchester-united',
    label: 'マンチェスターU公式',
    limit: 3,
    curated: [
      ['0Qy_G8K1xbM', 'マンチェスターU vs コヴェントリー｜試合ハイライト'],
      ['ktIYwUO4hzg', 'ウルヴス vs マンチェスターU｜試合ハイライト'],
      ['6yRcbNZcKgg', 'マンチェスターU｜2025/26 プレミアリーグ全試合'],
    ],
  },
  {
    key: 'premier-league',
    label: 'プレミアリーグ公式',
    limit: 6,
    curated: [
      ['NQlZ2ADavLQ', '2026/27 プレミアリーグ第14節｜全ゴール'],
      ['_ySYnsbuXtE', '2026/27 プレミアリーグ第13節｜全ゴール'],
      ['69ls1Q31Teo', 'プレミアリーグ 2026/27 シーズン序盤のベストゴール'],
      ['ECy9JJndqBY', 'プレミアリーグ 2025/26 ベストゴール Part 1'],
      ['7bwGAuuKEuQ', 'プレミアリーグ 2025/26 ベストゴール Part 2'],
      ['Ne-YYlb2faM', 'プレミアリーグ 2020–2025 ベストゴール'],
    ],
  },
  {
    key: 'wowow-soccer',
    label: 'WOWOWサッカー公式',
    limit: 3,
    curated: [
      ['bzs4d6t781c', 'バイエルン vs スラヴィア・プラハ｜CLハイライト'],
      ['PGusGVE5uDs', 'アンデルレヒト vs リヨン｜ELハイライト'],
      ['-kIWoOV42Sc', 'バルセロナ vs フェイエノールト｜CLハイライト'],
    ],
  },
];

const fetchVideos = async () => {
  try {
    const response = await fetch('./data/youtube-highlights.json', {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return {};
    const { refreshedAt, videos } = await response.json();
    const age = Date.now() - Date.parse(refreshedAt);
    return age >= 0 && age < 48 * 60 * 60 * 1000 ? videos ?? {} : {};
  } catch {
    return {};
  }
};

function makeCard({ id, title, label }) {
  const card = document.createElement('article');
  card.className = 'video-card';
  const link = document.createElement('a');
  link.href = `https://www.youtube.com/watch?v=${id}`;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.innerHTML = `
    <div class="video-card__media">
      <img alt="" loading="lazy" />
      <span class="play-button" aria-hidden="true"></span>
    </div>
    <div class="video-card__body"><p></p><h4></h4></div>`;
  link.querySelector('img').src = `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
  link.querySelector('p').textContent = label;
  link.querySelector('h4').textContent = title;
  const trackVideoClick = () => trackEvent('video_click', { video_id: id, video_source: label });
  link.addEventListener('click', (event) => {
    trackVideoClick();
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const iframe = document.createElement('iframe');
    iframe.title = title;
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    external.href = link.href;
    frame.replaceChildren(iframe);
    player.showModal();
  });
  link.addEventListener('auxclick', (event) => {
    if (event.button === 1) trackVideoClick();
  });
  card.append(link);
  return card;
}

const isBackdrop = (event) => {
  if (event.target !== player) return false;
  const { left, right, top, bottom } = player.getBoundingClientRect();
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
};

let pointerStartedOnBackdrop = false;
player.addEventListener('pointerdown', (event) => {
  pointerStartedOnBackdrop = isBackdrop(event);
});
player.addEventListener('click', (event) => {
  if (pointerStartedOnBackdrop && isBackdrop(event)) player.close();
  pointerStartedOnBackdrop = false;
});
player.addEventListener('close', () => {
  pointerStartedOnBackdrop = false;
  frame.replaceChildren();
});

export async function loadVideos() {
  const data = await fetchVideos();
  for (const { key, label, limit, curated } of sources) {
    const items = Array.isArray(data[key]) ? data[key] : [];
    const videos = new Map();
    for (const item of items) {
      if (typeof item?.id === 'string' && videoId.test(item.id)
        && typeof item.title === 'string' && item.title.trim() && !videos.has(item.id)) {
        videos.set(item.id, { id: item.id, title: item.title, label });
      }
    }
    for (const [id, title] of curated) {
      if (!videos.has(id)) videos.set(id, { id, title, label });
    }
    const cards = Array.from(videos.values()).slice(0, limit).map(makeCard);
    document.querySelector(`#${key}-videos`).replaceChildren(...cards);
  }
}
