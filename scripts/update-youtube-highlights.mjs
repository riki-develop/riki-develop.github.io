import { mkdir, writeFile } from 'node:fs/promises';

const apiKey = process.env.YOUTUBE_API_KEY?.trim();
const searches = [
  { source: 'premier-league', query: 'highlights|every goal', channelId: 'UCG5qGWdu8nIRZqJ_GgDwQ-w' },
  { source: 'manchester-united', channelId: 'UC6yW44UGJJBvYTlfC7CRg2Q' },
  { source: 'wowow-soccer', channelId: 'UCJQj2lbG_3w8UrncJd7JZXw' },
];

async function findHighlights({ source, query, channelId }) {
  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.search = new URLSearchParams({
    part: 'snippet',
    fields: 'items(id/videoId,snippet/title)',
    type: 'video',
    channelId,
    order: 'date',
    regionCode: 'JP',
    videoEmbeddable: 'true',
    videoSyndicated: 'true',
    maxResults: '36',
  });
  if (query) url.searchParams.set('q', query);
  const response = await fetch(url, {
    headers: { 'X-Goog-Api-Key': apiKey },
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`YouTube search returned HTTP ${response.status}`);
  const { items } = await response.json();
  const videos = (items ?? [])
    .map(({ id, snippet }) => ({ id: id?.videoId, title: snippet?.title }))
    .filter(({ id, title }) => /^[A-Za-z0-9_-]{11}$/.test(id ?? '') && title);
  return [source, videos];
}

if (!apiKey) {
  console.log('YouTube API key is not configured; highlights will use the curated videos.');
} else {
  const results = await Promise.allSettled(searches.map(findHighlights));
  const videos = {};
  for (const [index, result] of results.entries()) {
    if (result.status === 'fulfilled') {
      const [source, items] = result.value;
      if (items.length) videos[source] = items;
    } else {
      // Keep credentials and raw responses out of workflow logs.
      console.warn(`YouTube search failed for ${searches[index].source}.`);
    }
  }

  await mkdir('public/data', { recursive: true });
  await writeFile('public/data/youtube-highlights.json', JSON.stringify({
    refreshedAt: new Date().toISOString(),
    videos,
  }) + '\n');
  console.log(`YouTube highlights available: ${Object.keys(videos).length}/${searches.length}.`);
}
