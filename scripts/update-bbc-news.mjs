import { mkdir, writeFile } from 'node:fs/promises';
import { readRssArticles } from './rss-articles.mjs';
import { mergeNews } from '../src/js/news.js';

const feedUrl = 'https://feeds.bbci.co.uk/sport/football/teams/manchester-united/rss.xml';
const limit = 4;
try {
  const response = await fetch(feedUrl, { signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error(`BBC Sport returned HTTP ${response.status}`);
  const bbc = readRssArticles(await response.text());
  const articles = mergeNews([], { bbc }).slice(0, limit).map(({ title, url, time }) => ({
    title, url, publishedAt: new Date(time).toISOString(),
  }));

  if (!articles.length) throw new Error('No articles found in the BBC Sport feed');
  await mkdir('public/data', { recursive: true });
  await writeFile('public/data/bbc-news.json', JSON.stringify(articles, null, 2) + '\n');
  console.log(`Saved ${articles.length} BBC Sport headlines.`);
} catch (error) {
  console.warn(`BBC Sport news update skipped: ${error.message}`);
}
