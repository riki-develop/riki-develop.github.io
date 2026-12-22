import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const searches = [
  { source: 'premier-league', query: 'highlights|every goal', channelId: 'UCG5qGWdu8nIRZqJ_GgDwQ-w' },
  { source: 'manchester-united', channelId: 'UC6yW44UGJJBvYTlfC7CRg2Q' },
  { source: 'wowow-soccer', channelId: 'UCJQj2lbG_3w8UrncJd7JZXw' },
];

async function youtube(apiKey, resource, params, request = fetch) {
  const url = new URL('https://www.googleapis.com/youtube/v3/' + resource);
  url.search = new URLSearchParams(params);
  const response = await request(url, {
    headers: { 'X-Goog-Api-Key': apiKey },
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`YouTube ${resource} returned HTTP ${response.status}`);
  return (await response.json()).items ?? [];
}

async function findHighlights(apiKey, { query, channelId }) {
  const items = await youtube(apiKey, 'search', {
    part: 'snippet',
    fields: 'items(id/videoId,snippet/title)',
    type: 'video',
    channelId,
    order: 'date',
    regionCode: 'JP',
    videoEmbeddable: 'true',
    videoSyndicated: 'true',
    maxResults: '36',
    ...(query && { q: query }),
  });
  return items.map(({ id, snippet }) => ({ id: id?.videoId, title: snippet?.title }))
    .filter(({ id, title }) => /^[A-Za-z0-9_-]{11}$/.test(id ?? '') && title);
}

// Use the official uploads playlist without consuming another search.list call each hour.
export async function getUnext(apiKey, request = fetch) {
  const [channel] = await youtube(apiKey, 'channels', {
    id: 'UCMjvvElkdLRTgcTKklAUkSw', part: 'contentDetails',
    fields: 'items/contentDetails/relatedPlaylists/uploads',
  }, request);
  const playlistId = channel?.contentDetails?.relatedPlaylists?.uploads;
  if (!playlistId) throw new Error('Missing U-NEXT uploads playlist');
  const uploads = await youtube(apiKey, 'playlistItems', {
    playlistId, part: 'contentDetails', fields: 'items/contentDetails/videoId', maxResults: '50',
  }, request);
  const ids = uploads.map(item => item.contentDetails?.videoId).filter(Boolean);
  if (!ids.length) return [];
  const items = await youtube(apiKey, 'videos', {
    id: ids.join(','), part: 'snippet,status,contentDetails',
    fields: 'items(id,snippet(title,publishedAt,defaultAudioLanguage,description),status(privacyStatus,embeddable),contentDetails/regionRestriction)',
  }, request);
  return items.filter(({ snippet, status, contentDetails }) => {
    const { title, defaultAudioLanguage, description } = snippet ?? {};
    const { allowed, blocked } = contentDetails?.regionRestriction ?? {};
    if (status?.privacyStatus !== 'public' || !status.embeddable) return false;
    if ((allowed && !allowed.includes('JP')) || blocked?.includes('JP')) return false;
    if (!title?.includes('プレミアリーグ') || !title.includes('ハイライト')) return false;
    if (/現地実況|英語実況|実況なし/.test(title)) return false;
    return defaultAudioLanguage ? /^ja(-|$)/i.test(defaultAudioLanguage) : /(?:実況|解説)\s*[:：]/.test(description);
  }).sort((a, b) => Date.parse(b.snippet.publishedAt) - Date.parse(a.snippet.publishedAt))
    .map(({ id, snippet }) => ({ id, title: snippet.title }));
}

async function update(apiKey) {
  if (!apiKey) {
    console.log('YouTube API key is not configured; highlights will use the curated videos.');
    return;
  }
  const jobs = searches.map(search => [search.source, findHighlights(apiKey, search)]);
  jobs.push(['u-next', getUnext(apiKey)]);
  const results = await Promise.allSettled(jobs.map(([, job]) => job));
  const videos = {};
  for (const [index, result] of results.entries()) {
    const [source] = jobs[index];
    if (result.status === 'fulfilled' && result.value.length) {
      videos[source] = result.value;
    } else {
      console.warn(`No YouTube videos available for ${source}. Using curated videos.`);
    }
  }

  await mkdir('public/data', { recursive: true });
  await writeFile('public/data/youtube-highlights.json', JSON.stringify({
    refreshedAt: new Date().toISOString(),
    videos,
  }) + '\n');
  console.log(`YouTube highlights available: ${Object.keys(videos).length}/${jobs.length}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await update(process.env.YOUTUBE_API_KEY?.trim());
}
