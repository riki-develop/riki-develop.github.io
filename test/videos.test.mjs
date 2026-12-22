import test from 'node:test';
import assert from 'node:assert/strict';
import { getUnext } from '../scripts/update-youtube-highlights.mjs';
import { renderVideos } from '../scripts/render/videos.mjs';

const now = Date.parse('2026-12-22T00:00:00Z');
const title = '【ホーム v アウェイ｜ショートハイライト】プレミアリーグ';
const json = items => ({ ok: true, json: async () => ({ items }) });

test('U-NEXT uses uploads and selects public, embeddable Japanese PL highlights playable in Japan', async () => {
  const video = (id, snippet = {}, regionRestriction, status = {}) => ({
    id, snippet: { title, description: '実況: テスト', publishedAt: '2026-12-01', ...snippet },
    contentDetails: { regionRestriction }, status: { privacyStatus: 'public', embeddable: true, ...status },
  });
  const items = [
    video('older', {}, { allowed: ['JP'] }),
    video('newest', { defaultAudioLanguage: 'ja-JP', description: '', publishedAt: '2026-12-03' }),
    video('middle', { description: '解説：テスト', publishedAt: '2026-12-02' }),
    video('other', { title: 'ラ・リーガ ハイライト' }),
    video('interview', { title: 'プレミアリーグ インタビュー' }),
    video('language', { defaultAudioLanguage: 'en' }),
    video('unknown', { description: '' }),
    video('blocked', {}, { blocked: ['JP'] }),
    video('abroad', {}, { allowed: ['GB'] }),
    video('private', {}, undefined, { privacyStatus: 'private' }),
    video('embed', {}, undefined, { embeddable: false }),
  ];
  const result = await getUnext('test-key', async (url, { headers }) => {
    assert.equal(headers['X-Goog-Api-Key'], 'test-key');
    const params = url.searchParams;
    switch (url.pathname) {
      case '/youtube/v3/channels':
        assert.equal(params.get('id'), 'UCMjvvElkdLRTgcTKklAUkSw');
        return json([{ contentDetails: { relatedPlaylists: { uploads: 'uploads' } } }]);
      case '/youtube/v3/playlistItems':
        assert.equal(params.get('playlistId'), 'uploads');
        return json(items.map(({ id }) => ({ contentDetails: { videoId: id } })));
      case '/youtube/v3/videos':
        assert.equal(params.get('id'), items.map(item => item.id).join(','));
        return json(items);
      default: assert.fail(url.pathname);
    }
  });
  assert.deepEqual(result, ['newest', 'middle', 'older'].map(id => ({ id, title })));
});

const stripTemplates = html => html.replace(/<template[^>]*>.*?<\/template>/gs, '');
const count = html => html.match(/data-video-id=/g)?.length ?? 0;

test('home defaults to U-NEXT with six per tab, and the full page lists four groups of twelve', () => {
  const videos = Object.fromEntries(['manchester-united', 'u-next', 'premier-league', 'wowow-soccer'].map((key, i) =>
    [key, Array.from({ length: 14 }, (_, j) => ({ id: String(i * 100 + j).padStart(11, '0'), title: key + j }))]));
  const snapshot = { refreshedAt: new Date(now).toISOString(), videos };
  for (const data of [snapshot, null, { ...snapshot, refreshedAt: '2026-12-01' }]) {
    const home = stripTemplates(renderVideos(data, now, false));
    assert.match(home, /aria-controls="u-next-panel" aria-selected="true"/);
    assert.match(home, /aria-controls="premier-league-panel" aria-selected="false"/);
    assert.match(home, /id="premier-league-panel" aria-labelledby="premier-league-tab" hidden/);
    assert.equal(home.match(/data-video-source="U-NEXT フットボール"/g).length, 6);
    assert.equal(home.match(/data-video-source="プレミアリーグ公式"/g).length, 6);
    assert.equal(count(home), 18);
    assert.equal(home.includes('u-next0</'), data === snapshot);
  }
  const full = stripTemplates(renderVideos(snapshot, now, true));
  assert.doesNotMatch(full, /role="tablist"/);
  assert.equal(count(full), 48);
  assert.match(full, /href="#u-next"/);
  assert.match(full, /u-next11<\//);
});
