export const day = 86400000;
const publishers = {
  'BBC Sport': { group: 'international', path: /^www\.bbc\.(co\.uk|com)\/sport\/football\/(articles\/[a-z0-9]+|\d+)\/?$/i },
  'The Guardian': { group: 'international', path: /^www\.theguardian\.com\/football\/.+/ },
  'ゲキサカ': { group: 'domestic', path: /^web\.gekisaka\.jp\/news\/[a-z0-9-]+\/detail\/$/i },
};

export function articleKey(href) {
  const url = new URL(href);
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|at_|fbclid$|gclid$|cmp$|cmpid$|ref_src$)/i.test(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  const host = url.hostname.replace(/^www\./, '').replace(/^bbc\.co\.uk$/, 'bbc.com');
  const query = url.searchParams.toString().replace(/=$/, '');
  return host + url.pathname.replace(/\/+$/, '') + (query ? '?' + query : '');
}

// Date-only editorial picks are published at midnight in Japan.
const timestamp = value => Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value + 'T00:00:00+09:00' : value);

export function mergeNews(picks, feeds, now = Date.now()) {
  const candidates = [];
  const fetched = Date.parse(feeds.guardian?.fetchedAt);
  function collect(items, source) {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (typeof item?.title !== 'string' || !item.title.trim() || typeof item.publishedAt !== 'string') continue;
      let link;
      try { link = new URL(item.url); } catch { continue; }
      if (link.protocol !== 'https:' || link.username || link.password || link.port) continue;
      const time = timestamp(item.publishedAt);
      const age = now - time;
      if (!Number.isFinite(age) || age < 0) continue;
      if (source) {
        if (!publishers[source].path.test(link.hostname + link.pathname)) continue;
        if (source === 'ゲキサカ' && !/^\?\d+-\d+-fl=?$/i.test(link.search)) continue;
        if (age >= (source === 'ゲキサカ' ? 3 : 7) * day) continue;
      }
      candidates.push({
        expires: source === 'The Guardian' ? Math.min(fetched + day, time + 7 * day)
          : source ? time + (source === 'ゲキサカ' ? 3 : 7) * day : null,
        title: item.title.trim(), url: link.href, time, archive: age >= 7 * day,
        group: source ? publishers[source].group : item.group,
        source: source || item.source,
        guardian: source === 'The Guardian' ? item : null,
      });
    }
  }
  collect(picks);
  collect(feeds.bbc, 'BBC Sport');
  collect(feeds.domestic, 'ゲキサカ');
  if (fetched <= now && now - fetched < day) collect(feeds.guardian.articles, 'The Guardian');

  // Keep the editorial link when it covers the same story as a feed entry.
  const links = new Set();
  const titles = new Set();
  return candidates.filter(article => {
    const link = articleKey(article.url);
    const title = article.title.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]+/gu, '');
    const headline = (article.archive ? 'archive:' : 'recent:') + title;
    if (links.has(link) || (title.length >= 12 && titles.has(headline))) return false;
    links.add(link);
    titles.add(headline);
    return true;
  }).sort((a, b) => b.time - a.time);
}
