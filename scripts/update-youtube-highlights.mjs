import { mkdir, writeFile } from 'node:fs/promises';

const apiKey = process.env.YOUTUBE_API_KEY?.trim();
const searches = [
  { league: 'jleague', query: 'ハイライト', channelId: 'UCyzs0YrgWiL2wdROpajnO1Q' },
  { league: 'premier-league', query: 'highlights', channelId: 'UCG5qGWdu8nIRZqJ_GgDwQ-w' },
];

async function findHighlight({ league, query, channelId }) {
  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.search = new URLSearchParams({
    part: 'snippet',
    fields: 'items(id/videoId,snippet/title)',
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
  const match = items?.find(({ id, snippet }) =>
    /^[A-Za-z0-9_-]{11}$/.test(id?.videoId ?? '') &&
    snippet?.title?.toLowerCase().includes(query.toLowerCase())
  );
  return [league, match?.id.videoId ?? null];
}

if (!apiKey) {
  console.log('YouTube API key is not configured; highlights will use search links.');
} else {
  const results = await Promise.allSettled(searches.map(findHighlight));
  const videos = {};
  for (const [index, result] of results.entries()) {
    if (result.status === 'fulfilled') {
      const [league, id] = result.value;
      if (id) videos[league] = id;
    } else {
      // Keep credentials and raw responses out of workflow logs.
      console.warn(`YouTube search failed for ${searches[index].league}.`);
    }
  }

  await mkdir('public/data', { recursive: true });
  await writeFile('public/data/youtube-highlights.json', JSON.stringify({
    refreshedAt: new Date().toISOString(),
    videos,
  }) + '\n');
  console.log(`YouTube highlights available: ${Object.keys(videos).length}/${searches.length}.`);
}
