import { mkdir, writeFile } from 'node:fs/promises';

const apiKey = process.env.YOUTUBE_API_KEY?.trim();
const searches = [
  { source: 'premier-league', query: 'highlights|best goals', channelId: 'UCG5qGWdu8nIRZqJ_GgDwQ-w' },
  { source: 'manchester-united', query: 'highlights', channelId: 'UCMmVPVb0BwSIOWVeDwlPocQ' },
];

async function findHighlights({ source, query, channelId }) {
  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.search = new URLSearchParams({
    part: 'snippet',
    fields: 'items(id/videoId)',
    type: 'video',
    q: query,
    channelId,
    order: 'date',
    regionCode: 'JP',
    videoEmbeddable: 'true',
    maxResults: '10',
  });
  const response = await fetch(url, {
    headers: { 'X-Goog-Api-Key': apiKey },
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`YouTube search returned HTTP ${response.status}`);
  const { items } = await response.json();
  const ids = (items ?? []).map(({ id }) => id?.videoId)
    .filter((id) => /^[A-Za-z0-9_-]{11}$/.test(id ?? ''));
  return [source, [...new Set(ids)].slice(0, 6)];
}

if (!apiKey) {
  console.log('YouTube API key is not configured; highlights will use the curated videos.');
} else {
  const results = await Promise.allSettled(searches.map(findHighlights));
  const videos = {};
  for (const [index, result] of results.entries()) {
    if (result.status === 'fulfilled') {
      const [source, ids] = result.value;
      if (ids.length) videos[source] = ids;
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
