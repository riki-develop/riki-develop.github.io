export function loadXTimeline() {
  const container = document.querySelector('#x-timeline');
  const search = document.querySelector('.match-search');
  if (search && Date.now() >= Number(search.dataset.until)) search.remove();
  function loadWidget() {
    const script = document.createElement('script');
    script.src = 'https://platform.twitter.com/widgets.js';
    script.async = true;
    document.head.append(script);
  }
  if (!('IntersectionObserver' in window)) return loadWidget();
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    loadWidget();
  }, { rootMargin: '300px' });
  observer.observe(container);
}
