import { mkdir, writeFile } from 'node:fs/promises';
import { readRssArticles } from './rss-articles.mjs';

const feedUrl = 'https://feeds.bbci.co.uk/sport/football/teams/manchester-united/rss.xml';
const articleUrl = /^https:\/\/www\.bbc\.(?:co\.uk|com)\/sport\/football\/(?:articles\/[a-z0-9]+|\d+)(?:[?#]|$)/i;
const limit = 4;
try {
  const response = await fetch(feedUrl, { signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error(`BBC Sport returned HTTP ${response.status}`);
  const articles = [];
  const paths = new Set();
  for (const article of readRssArticles(await response.text())) {
    if (!articleUrl.test(article.url)) continue;
    const { pathname } = new URL(article.url);
    if (paths.has(pathname)) continue;
    paths.add(pathname);
    articles.push(article);
  }

  if (!articles.length) throw new Error('No articles found in the BBC Sport feed');
  await mkdir('public/data', { recursive: true });
  await writeFile('public/data/bbc-news.json', JSON.stringify(articles.slice(0, limit), null, 2) + '\n');
  console.log(`Saved ${Math.min(articles.length, limit)} BBC Sport headlines.`);
} catch (error) {
  console.warn(`BBC Sport news update skipped: ${error.message}`);
}
