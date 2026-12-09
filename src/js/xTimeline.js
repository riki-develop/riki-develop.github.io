export function loadXTimeline() {
  const container = document.querySelector('#x-timeline');
  const embed = container.querySelector('.twitter-timeline');
  const fallback = document.querySelector('#x-fallback-post');
  if (__X_LIST_URL__) {
    document.querySelector('#x-timeline-link').href = __X_LIST_URL__;
    embed.href = __X_LIST_URL__.replace('https://x.com/', 'https://twitter.com/');
    embed.textContent = '公開リストのタイムラインをXで開く';
  }

  const loadWidget = () => {
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(() => {
        const frame = container.querySelector('iframe');
        fallback.hidden = (frame?.getBoundingClientRect().height ?? 0) > 140;
      });
      observer.observe(container);
    }
    const script = document.createElement('script');
    script.src = 'https://platform.twitter.com/widgets.js';
    script.async = true;
    document.head.append(script);
  };

  if (!('IntersectionObserver' in window)) {
    loadWidget();
    return;
  }

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    loadWidget();
  }, { rootMargin: '300px' });
  observer.observe(container);
}
