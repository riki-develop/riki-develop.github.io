import { mkdir, writeFile } from 'node:fs/promises';

const feedUrl = 'https://feeds.bbci.co.uk/sport/football/teams/manchester-united/rss.xml';
const articleUrl = /^https:\/\/www\.bbc\.(?:co\.uk|com)\/sport\/football\/(?:articles\/[a-z0-9]+|\d+)(?:[?#]|$)/i;
const limit = 4;
const entities = { amp: '&', apos: "'", gt: '>', lt: '<', quot: '"' };

function readTag(item, tag) {
  const value = item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))?.[1].trim() ?? '';
  if (value.startsWith('<![CDATA[') && value.endsWith(']]>')) return value.slice(9, -3).trim();
  return value.replace(/&(#x[\da-f]+|#\d+|amp|apos|gt|lt|quot);/gi, (entity, code) => {
    if (code[0] !== '#') return entities[code.toLowerCase()] ?? entity;
    const value = code.slice(1).toLowerCase();
    const point = value.startsWith('x') ? parseInt(value.slice(1), 16) : Number(value);
    return point <= 0x10ffff ? String.fromCodePoint(point) : entity;
  });
}

try {
  const response = await fetch(feedUrl, { signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error(`BBC Sport returned HTTP ${response.status}`);
  const xml = await response.text();
  const articles = [];
  const paths = new Set();
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const title = readTag(item, 'title');
    const url = readTag(item, 'link');
    const publishedAt = Date.parse(readTag(item, 'pubDate'));
    if (!title || !articleUrl.test(url) || !Number.isFinite(publishedAt)) continue;

    const { pathname } = new URL(url);
    if (paths.has(pathname)) continue;
    paths.add(pathname);
    articles.push({ title, url, publishedAt: new Date(publishedAt).toISOString() });
  }

  if (!articles.length) throw new Error('No articles found in the BBC Sport feed');
  articles.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  await mkdir('public/data', { recursive: true });
  await writeFile('public/data/bbc-news.json', JSON.stringify(articles.slice(0, limit), null, 2) + '\n');
  console.log(`Saved ${Math.min(articles.length, limit)} BBC Sport headlines.`);
} catch (error) {
  console.warn(`BBC Sport news update skipped: ${error.message}`);
}
