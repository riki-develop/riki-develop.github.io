import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { readRssArticles } from './rss-articles.mjs';

const hour = 60 * 60 * 1000;
const now = Date.now();
const cacheFile = '.cache/domestic-news.json';
const outputFile = 'public/data/domestic-news.json';
const gekisakaFeed = 'https://web.gekisaka.jp/feed?category=foreign';
const gekisakaArticle = /^https:\/\/web\.gekisaka\.jp\/news\/[a-z0-9-]+\/detail\/\?\d+-\d+-fl=?$/i;
const unitedHeadline = /マンチェスター[・\s]*(?:ユナイテッド|[UＵ])|マン[UＵ]|Manchester United|Man Utd/iu;
async function loadDomesticArticles() {
  const response = await fetch(gekisakaFeed, { signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const feed = readRssArticles(await response.text());
  if (!feed.length) throw new Error('RSS contained no readable articles');
  const articles = new Map();
  for (const article of feed) {
    if (!gekisakaArticle.test(article.url) || !unitedHeadline.test(article.title)) continue;
    const age = now - Date.parse(article.publishedAt);
    if (age < 0 || age >= 72 * hour) continue;
    const key = article.url.replace(/=$/, '');
    if (!articles.has(key)) articles.set(key, article);
  }
  return [...articles.values()].slice(0, 4);
}

const enabled = process.env.GEKISAKA_RSS_APPROVED === 'true';
const cache = await readFile(cacheFile, 'utf8').then(JSON.parse).catch(() => ({})) ?? {};
let attempted = false;

if (enabled && !(cache.attemptedAt <= now && now - cache.attemptedAt < hour)) {
  attempted = true;
  cache.attemptedAt = now;
  try {
    cache.articles = await loadDomesticArticles();
    cache.updatedAt = now;
    console.log(`Gekisaka: fetched ${cache.articles.length} articles.`);
  } catch (error) {
    console.warn(`Gekisaka: update failed (${error.message}); keeping any recent snapshot.`);
  }
}

const fresh = cache.updatedAt <= now && now - cache.updatedAt < 48 * hour && Array.isArray(cache.articles);
await mkdir('public/data', { recursive: true });
await writeFile(outputFile, JSON.stringify(enabled && fresh ? cache.articles : []) + '\n');
if (attempted) {
  await mkdir('.cache', { recursive: true });
  await writeFile(cacheFile, JSON.stringify(cache) + '\n');
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, 'refreshed=true\n');
}
