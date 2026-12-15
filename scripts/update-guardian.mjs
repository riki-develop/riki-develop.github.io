import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { loadEnv } from 'vite';
import { day, mergeNews } from '../src/js/news.js';

export function guardianNews(payload, now) {
  if (payload?.response?.status !== 'ok' || !Array.isArray(payload.response.results)) {
    throw new Error('Invalid API response');
  }
  const articles = payload.response.results
    .filter(row => row?.type === 'article' && row.sectionId === 'football')
    .map(row => ({
      url: row.webUrl,
      title: row.fields?.headline || row.webTitle,
      publishedAt: row.webPublicationDate,
      byline: row.fields?.byline || '',
      copyright: row.fields?.copyright || '',
    }));
  const snapshot = { fetchedAt: new Date(now).toISOString(), articles };
  snapshot.articles = mergeNews([], { guardian: snapshot }, now).slice(0, 5).map(row => row.guardian);
  return snapshot;
}

export async function getGuardian(key, now, request = fetch) {
  if (key?.trim()) {
    const url = new URL('https://content.guardianapis.com/search');
    url.search = new URLSearchParams({
      section: 'football', tag: 'football/manchester-united', type: 'article',
      'order-by': 'newest', 'page-size': '20', 'show-fields': 'headline,byline',
      'from-date': new Date(now - 7 * day).toISOString().slice(0, 10),
      'api-key': key.trim(),
    });
    try {
      const response = await request(url, { signal: AbortSignal.timeout(12000), redirect: 'error' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const snapshot = guardianNews(await response.json(), now);
      console.log('Guardian articles:', snapshot.articles.length);
      return snapshot;
    } catch (error) {
      // Never log the request URL, which contains the API key.
      console.warn('Guardian skipped:', /^HTTP \d+$/.test(error.message) ? error.message : 'request or response error');
    }
  } else console.log('Guardian disabled (no key).');
  return null;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { GUARDIAN_API_KEY: key } = loadEnv('production', process.cwd(), 'GUARDIAN_API_KEY');
  const snapshot = await getGuardian(key, Date.now());
  await mkdir('public/data', { recursive: true });
  await writeFile('public/data/guardian-news.json', JSON.stringify(snapshot) + '\n');
}
