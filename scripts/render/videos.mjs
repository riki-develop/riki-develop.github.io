import { escapeHtml } from '../../src/js/common.js';
import { day } from '../../src/js/news.js';

const videoId = /^[\w-]{11}$/;

const sources = [
  {
    key: 'manchester-united',
    url: 'https://www.youtube.com/channel/UC6yW44UGJJBvYTlfC7CRg2Q',
    label: 'ユナイテッド公式',
    // GA4 の video_source は過去の集計と同じ値を使う。
    analyticsLabel: 'マンチェスターU公式',
    limit: 3,
    curated: [
      ['0Qy_G8K1xbM', 'ユナイテッド vs コヴェントリー｜試合ハイライト'],
      ['ktIYwUO4hzg', 'ウルヴス vs ユナイテッド｜試合ハイライト'],
      ['6yRcbNZcKgg', 'ユナイテッド｜2025/26 プレミアリーグ全試合'],
    ],
  },
  {
    key: 'u-next',
    tab: 'U-NEXT（日本語）',
    heading: 'U-NEXT フットボール｜プレミアリーグ',
    url: 'https://www.youtube.com/channel/UCMjvvElkdLRTgcTKklAUkSw',
    label: 'U-NEXT フットボール',
    limit: 6,
    curated: [
      ['WEMclzYUDJs', 'ハル vs トッテナム｜第15節 ハイライト'],
      ['ke7VfSchYDw', 'チェルシー vs リヴァプール｜第14節 ハイライト'],
      ['mDZqGQUGlr8', 'ブレントフォード vs マンチェスター・シティ｜第14節 ハイライト'],
      ['DNV_tQSSS_8', 'ニューカッスル vs ユナイテッド｜第13節 ハイライト'],
      ['1bSmoy0Rhqs', 'ブレントフォード vs アーセナル｜第13節 ハイライト'],
      ['ZqIyvwPelUk', 'ユナイテッド vs イプスウィッチ｜第2節 ハイライト'],
    ],
  },
  {
    key: 'premier-league',
    tab: 'PL公式（英語）',
    heading: 'プレミアリーグ公式 ハイライト',
    url: 'https://www.youtube.com/channel/UCG5qGWdu8nIRZqJ_GgDwQ-w',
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
    url: 'https://www.youtube.com/@wowowsoccer',
    label: 'WOWOWサッカー公式',
    limit: 3,
    curated: [
      ['bzs4d6t781c', 'バイエルン vs スラヴィア・プラハ｜CLハイライト'],
      ['PGusGVE5uDs', 'アンデルレヒト vs リヨン｜ELハイライト'],
      ['-kIWoOV42Sc', 'バルセロナ vs フェイエノールト｜CLハイライト'],
    ],
  },
];

const dialog = `<dialog id="video-player" class="video-player" aria-label="YouTube 動画プレーヤー">
          <div class="video-player__toolbar">
            <a id="video-external" target="_blank" rel="noopener noreferrer">YouTube で見る</a>
            <form method="dialog">
              <button class="video-player__close" type="submit" aria-label="動画を閉じる" autofocus></button>
            </form>
          </div>
          <div id="video-frame"></div>
        </dialog>`;

function cards(items, { label, analyticsLabel = label }, level) {
  return items.map(([id, title]) => `<article class="video-card">
    <a href="https://www.youtube.com/watch?v=${id}" data-video-id="${id}" data-video-source="${analyticsLabel}" target="_blank" rel="noopener noreferrer">
      <div class="video-card__media">
        <img src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt="" width="320" height="180" loading="lazy" />
        <span class="play-button" aria-hidden="true"></span>
      </div>
      <div class="video-card__body"><p>${label}</p><h${level} class="video-title">${escapeHtml(title)}</h${level}></div>
    </a>
  </article>`).join('\n');
}

export function renderVideos(snapshot, now, full) {
  const fetched = Date.parse(snapshot?.refreshedAt);
  const valid = fetched <= now && now - fetched < 2 * day;
  const level = full ? 2 : 3;
  function grid(source) {
    const { key, limit, curated } = source;
    const items = valid && snapshot.videos?.[key];
    const videos = new Map();
    for (const item of Array.isArray(items) ? items : []) {
      if (typeof item?.id === 'string' && videoId.test(item.id) && typeof item.title === 'string' && item.title.trim()) {
        const title = item.title.replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&');
        videos.set(item.id, title);
      }
    }
    const fallback = videos.size ? `<template data-expiry="${fetched + 2 * day}">${cards(curated, source, level + 1)}</template>` : '';
    if (videos.size < limit) {
      for (const [id, title] of curated) if (!videos.has(id)) videos.set(id, title);
    }
    const visible = [...videos].slice(0, full ? 12 : limit);
    return `<div id="${key}-videos" class="video-grid">${cards(visible, source, level + 1)}</div>
      ${fallback}`;
  }

  function group(source) {
    const { key, label, heading, url } = source;
    return `<section class="video-group" id="${key}" aria-labelledby="${key}-videos-title">
      <div class="video-group__heading">
        <h${level} id="${key}-videos-title">${heading || label}</h${level}>
        <a href="${url}" target="_blank" rel="noopener noreferrer">公式チャンネルを見る ↗</a>
      </div>
      ${grid(source)}
    </section>`;
  }

  const targets = sources.filter(source => source.tab);
  const groups = sources.map(source => {
    if (full || !source.tab) return group(source);
    if (source !== targets[0]) return '';
    return `<section class="video-group" id="premier-league" aria-labelledby="premier-league-videos-title">
      <div class="video-group__heading">
        <h3 id="premier-league-videos-title">プレミアリーグ ハイライト</h3>
        <a data-highlight-link href="/videos/#${source.key}">ハイライト一覧へ →</a>
      </div>
      <div class="video-tabs" role="tablist" aria-label="プレミアリーグの配信元" hidden>
        ${targets.map(({ key, tab }, i) => `<button type="button" role="tab" id="${key}-tab" aria-controls="${key}-panel" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${tab}</button>`).join('')}
      </div>
      ${targets.map((target, i) => `<div role="tabpanel" id="${target.key}-panel" aria-labelledby="${target.key}-tab"${i ? ' hidden' : ''}>
        ${grid(target)}
      </div>`).join('')}
      <noscript><a href="/videos/#premier-league">プレミアリーグ公式（英語）の動画を見る →</a></noscript>
    </section>`;
  });
  return `<section id="videos" class="section section--videos" aria-label="動画・ハイライト">
    ${full ? `<nav class="jump-links" aria-label="チャンネル">${sources.map(s => `<a href="#${s.key}">${s.label}</a>`).join('')}</nav>` :
      '<div class="section-heading section-heading--light"><div><p class="eyebrow">WATCH</p><h2 id="videos-title">動画・ハイライト</h2></div><a class="more-link" href="/videos/">動画一覧へ →</a></div>'}
    ${groups.join('\n')}
    ${dialog}
  </section>`;
}
