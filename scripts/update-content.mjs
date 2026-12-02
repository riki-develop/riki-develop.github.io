import { mkdir, readFile, writeFile } from 'node:fs/promises';
import https from 'node:https';
import { resolve } from 'node:path';

const newsFeeds = [
  { url: 'https://web.gekisaka.jp/feed', fallbackCategory: '最新' },
  { url: 'https://web.gekisaka.jp/feed?category=domestic', fallbackCategory: '国内' },
  { url: 'https://web.gekisaka.jp/feed?category=foreign', fallbackCategory: '海外' },
];

const bbcFootballFeed = 'https://feeds.bbci.co.uk/sport/football/rss.xml';

const videoFeeds = [
  { channel: 'Jリーグ公式', id: 'UCWc-XpFHPK1SwGcvpFPZ8NA' },
  { channel: 'FIFA', id: 'UCpcTrCXblq78GZrTUTLWeBw' },
  { channel: 'サッカーキング', id: 'UCnytKFJthNMt9_z3LHNACtA' },
];

const decode = (value = '') => value
  .replace(/^<!\[CDATA\[|\]\]>$/g, '')
  .replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"')
  .replace(/&#039;|&apos;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
  .trim();

const tag = (xml, name) => {
  const match = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, 'i'));
  return decode(match?.[1] || '');
};

const attr = (xml, name, attribute) => {
  const match = xml.match(new RegExp(`<${name}[^>]*\\s${attribute}=["']([^"']+)["'][^>]*>`, 'i'));
  return decode(match?.[1] || '');
};

const stripHtml = (value) => decode(value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));

const fetchXml = (url, redirects = 0) => new Promise((resolvePromise, reject) => {
  const request = https.get(url, {
    headers: { 'user-agent': 'riki-develop.github.io content updater' },
  }, (response) => {
    if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location && redirects < 5) {
      response.resume();
      resolvePromise(fetchXml(new URL(response.headers.location, url).toString(), redirects + 1));
      return;
    }
    if (response.statusCode !== 200) {
      response.resume();
      reject(new Error(`${url} returned ${response.statusCode}`));
      return;
    }
    response.setEncoding('utf8');
    let body = '';
    response.on('data', (chunk) => { body += chunk; });
    response.on('end', () => resolvePromise(body));
  });
  request.setTimeout(20_000, () => request.destroy(new Error(`${url} timed out`)));
  request.on('error', reject);
});

const parseNews = (xml, fallbackCategory) => [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].flatMap(([, item]) => {
  const title = stripHtml(tag(item, 'title'));
  const url = tag(item, 'link');
  const publishedAt = Date.parse(tag(item, 'pubDate'));
  if (!title || !url || !Number.isFinite(publishedAt)) return [];

  const content = tag(item, 'content:encoded');
  const summary = stripHtml(tag(item, 'description'));
  return [{
    title,
    url,
    image: attr(content, 'img', 'src'),
    summary: summary.slice(0, 150),
    category: tag(item, 'category') || fallbackCategory,
    source: 'ゲキサカ',
    publishedAt: new Date(publishedAt).toISOString(),
  }];
});

const parseBbcHeadlines = (xml) => [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].flatMap(([, item]) => {
  const title = tag(item, 'title');
  const url = tag(item, 'link');
  const publishedAt = Date.parse(tag(item, 'pubDate'));
  if (!title || !/^https:\/\/(?:www\.)?bbc\.(?:co\.uk|com)\/sport\//i.test(url) || !Number.isFinite(publishedAt)) {
    return [];
  }

  return [{ title, url, source: 'BBC Sport', publishedAt: new Date(publishedAt).toISOString() }];
});

const parseVideos = (xml, channel) => [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gi)].map((match) => {
  const entry = match[1];
  const videoId = tag(entry, 'yt:videoId');
  return {
    id: videoId,
    title: stripHtml(tag(entry, 'title')),
    url: attr(entry, 'link', 'href') || `https://www.youtube.com/watch?v=${videoId}`,
    thumbnail: attr(entry, 'media:thumbnail', 'url') || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    channel,
    publishedAt: new Date(tag(entry, 'published')).toISOString(),
  };
}).filter((video) => video.id && video.title);

const settleFeeds = async (feeds, loader) => {
  const results = await Promise.allSettled(feeds.map(loader));
  results.filter((result) => result.status === 'rejected').forEach((result) => console.warn(result.reason.message));
  return results.flatMap((result) => result.status === 'fulfilled' ? result.value : []);
};

const [gekisakaArticles, bbcArticles, videos] = await Promise.all([
  settleFeeds(newsFeeds, async (feed) => parseNews(await fetchXml(feed.url), feed.fallbackCategory)),
  settleFeeds([bbcFootballFeed], async (url) => parseBbcHeadlines(await fetchXml(url))),
  settleFeeds(videoFeeds, async (feed) => parseVideos(
    await fetchXml(`https://www.youtube.com/feeds/videos.xml?channel_id=${feed.id}`),
    feed.channel,
  )),
]);

const uniqueBy = (items, key) => [...new Map(items.map((item) => [item[key], item])).values()];
const newestFirst = (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
const content = {
  generatedAt: new Date().toISOString(),
  articles: [
    ...uniqueBy(gekisakaArticles, 'url').sort(newestFirst).slice(0, 18),
    ...uniqueBy(bbcArticles, 'url').sort(newestFirst).slice(0, 6),
  ].sort(newestFirst),
  videos: uniqueBy(videos, 'id').sort(newestFirst).slice(0, 24),
};

if (!content.articles.length || content.videos.length < 3) {
  throw new Error(`Content update incomplete: ${content.articles.length} articles, ${content.videos.length} videos`);
}

const outputDir = resolve(process.cwd(), 'public/data');
const outputFile = resolve(outputDir, 'content.json');
const previous = await readFile(outputFile, 'utf8').then(JSON.parse, (error) => {
  if (error.code !== 'ENOENT') throw error;
  return {};
});
if (JSON.stringify([previous.articles, previous.videos]) === JSON.stringify([content.articles, content.videos])) {
  console.log('Football content is already up to date.');
} else {
  await mkdir(outputDir, { recursive: true });
  await writeFile(outputFile, `${JSON.stringify(content, null, 2)}\n`);
  console.log(`Updated ${content.articles.length} articles and ${content.videos.length} videos.`);
}
