import { trackEvent } from './analytics.js';

function enableHighlightTabs(list) {
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const more = list.parentElement.querySelector('[data-highlight-link]');
  function select(index) {
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
    });
    more.hash = tabs[index].id.replace(/-tab$/, '');
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', event => {
      const next = {
        ArrowLeft: (i + tabs.length - 1) % tabs.length,
        ArrowRight: (i + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      tabs[next].focus();
    });
  });
  list.hidden = false;
}

function bindVideo(link, player, frame, external) {
  const { videoId: id, videoSource: label } = link.dataset;
  const title = link.querySelector('.video-title').textContent;
  const trackVideoClick = () => trackEvent('video_click', { video_id: id, video_source: label });
  link.addEventListener('click', (event) => {
    trackVideoClick();
    if (!player.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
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
}

export function loadVideos() {
  const player = document.querySelector('#video-player');
  if (!player) return;
  const tabs = document.querySelector('.video-tabs');
  if (tabs) enableHighlightTabs(tabs);
  const frame = document.querySelector('#video-frame');
  const external = document.querySelector('#video-external');
  for (const fallback of player.parentElement.querySelectorAll('template[data-expiry]')) {
    if (Date.now() >= Number(fallback.dataset.expiry)) {
      fallback.previousElementSibling.replaceChildren(fallback.content);
    }
    fallback.remove();
  }
  for (const link of document.querySelectorAll('[data-video-id]')) bindVideo(link, player, frame, external);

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
}
