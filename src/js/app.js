import '../styles/main.scss';
import { loadXTimeline } from './xTimeline.js';
import { loadVideos } from './videos.js';
import { trackEvent } from './analytics.js';
import { day } from './news.js';

function enableNews(latest) {
  const source = latest.querySelector('#news-source');
  const order = latest.querySelector('#news-order');
  const groups = [...latest.querySelectorAll('.news-grid')].map(grid => ({
    grid, cards: [...grid.querySelectorAll('.news-card')],
  }));
  function filter() {
    const now = Date.now();
    const sources = new Set();
    let expires = Infinity;
    for (const { grid, cards } of groups) {
      const recent = [];
      const older = [];
      for (const card of cards) {
        const end = Number(card.dataset.expires || Infinity);
        if (now >= end) continue;
        expires = Math.min(expires, end);
        const published = Number(card.dataset.time);
        if (now - published >= day) card.querySelector('.news-new')?.remove();
        const publisher = card.querySelector('[data-article-source]').dataset.articleSource;
        sources.add(publisher);
        if (source.value && publisher !== source.value) continue;
        (now - published >= 7 * day ? older : recent).push(card);
      }
      if (order.value === 'oldest') {
        recent.reverse();
        older.reverse();
      }
      grid.parentElement.hidden = Boolean(source.value && !recent.length && !older.length);
      grid.querySelector('.news-recent').replaceChildren(...recent);
      grid.querySelector('.news-empty').hidden = Boolean(recent.length);
      const archive = grid.querySelector('details');
      archive.hidden = !older.length;
      if (!recent.length) archive.open = true;
      archive.querySelector('summary').textContent = '過去のピックアップ（' + older.length + '件）';
      grid.querySelector('.news-older').replaceChildren(...older);
    }
    const previous = source.value;
    source.replaceChildren(new Option('すべての媒体', ''), ...[...sources].sort((a,b) => a.localeCompare(b,'ja')).map(s => new Option(s, s)));
    if (sources.has(previous)) source.value = previous;
    else if (previous) return filter();
    clearTimeout(timer);
    if (Number.isFinite(expires)) timer = setTimeout(filter, expires - now);
  }
  let timer;
  source.addEventListener('change', filter);
  order.addEventListener('change', filter);
  filter();
  latest.querySelector('.news-controls').hidden = false;
  function track(event) {
    if (event.type === 'auxclick' && event.button !== 1) return;
    const link = event.target.closest('a[data-article-source]');
    if (link) trackEvent('article_click', { article_url: link.href, article_source: link.dataset.articleSource });
  }
  latest.addEventListener('click', track);
  latest.addEventListener('auxclick', track);
}

function enableFootball() {
  for (const block of document.querySelectorAll('#matches [data-expires], #standings [data-expires]')) {
    if (Date.now() >= Number(block.dataset.expires)) {
      block.nextElementSibling.hidden = false;
      block.remove();
    }
  }
  for (const fixture of document.querySelectorAll('[data-kickoff]')) {
    if (Number(fixture.dataset.kickoff) > Date.now()) continue;
    const group = fixture.closest('.match-group');
    fixture.remove();
    const details = group.querySelector('details');
    if (!group.querySelector('.fixture')) group.remove();
    else if (details) {
      details.before(details.querySelector('.fixture'));
      const count = details.querySelectorAll('.fixture').length;
      if (!count) details.remove();
      else details.querySelector('summary').textContent = '試合日程をもっと見る（あと' + count + '件）';
    }
  }
  const button = document.querySelector('#table-toggle');
  const extra = document.querySelectorAll('#table-body [data-extra]');
  if (!button || !extra.length) return;
  const label = button.textContent;
  function expand(all) {
    for (const row of extra) row.hidden = !all;
    for (const gap of document.querySelectorAll('.table-gap')) gap.hidden = all;
    button.setAttribute('aria-expanded', String(all));
    button.textContent = all ? '表示を戻す' : label;
  }
  expand(false);
  button.hidden = false;
  button.addEventListener('click', () => expand(button.getAttribute('aria-expanded') !== 'true'));
}

const latest = document.querySelector('#latest');
if (latest) enableNews(latest);
enableFootball();
loadVideos();
if (document.querySelector('#x-timeline')) loadXTimeline();

if (document.querySelector('#formation')) import('./formation.js').then(module => module.enableFormation());
