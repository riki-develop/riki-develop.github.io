import test from 'node:test';
import assert from 'node:assert/strict';
import { getGuardian, guardianNews } from '../scripts/update-guardian.mjs';
import { getFootball, normalizeMatches, normalizeStandings } from '../scripts/update-football.mjs';
import { day, mergeNews, articleKey } from '../src/js/news.js';
import { selectMatches, isFresh } from '../src/js/football.js';

const now = Date.parse('2026-12-14T06:00:00Z');
const iso = offset => new Date(now + offset).toISOString();
const guardian = {
  type: 'article', sectionId: 'football', webPublicationDate: iso(-day),
  webUrl: 'https://www.theguardian.com/football/example',
  fields: { headline: 'Match report & reaction', byline: 'Example author', body: 'unused' },
};
const json = body => ({ ok: true, json: async () => body });

test('Guardian queries the club tag and keeps only fresh article metadata', async () => {
  const snapshot = await getGuardian('test-secret', now, async url => {
    assert.equal(url.searchParams.get('tag'), 'football/manchester-united');
    assert.equal(url.searchParams.get('api-key'), 'test-secret');
    return json({ response: { status: 'ok', results: [
      guardian, guardian, { ...guardian, type: 'video' }, { ...guardian, webUrl: 'https://evil.example/' },
      { ...guardian, webPublicationDate: iso(-8 * day), webUrl: guardian.webUrl + '-old' },
    ] } });
  });
  assert.equal(snapshot.articles.length, 1);
  assert.equal(snapshot.articles[0].byline, 'Example author');
  assert.doesNotMatch(JSON.stringify(snapshot), /unused|test-secret/);
  assert.equal(mergeNews([], { guardian: snapshot }, now + day).length, 0);
  assert.throws(() => guardianNews({ response: { status: 'error' } }, now));
  assert.equal(await getGuardian('', now), null);
  assert.equal(await getGuardian('key', now, async () => ({ ok: false, status: 429 })), null);
});

test('manual picks win over tracking variants, identical headlines and mirrored BBC links', () => {
  const pick = { group: 'international', source: 'BBC Sport', publishedAt: '2026-12-14',
    title: 'United vs City: match report', url: 'https://www.bbc.com/sport/football/articles/abcd' };
  const bbc = [
    { ...pick, url: pick.url.replace('.com', '.co.uk') + '/?at_medium=RSS#x', title: 'New headline' },
    { ...pick, url: pick.url + '2', title: 'UNITED VS CITY – MATCH REPORT!' },
    { ...pick, url: 'https://www.bbc.com.evil.example/sport/football/articles/abcd', title: 'Other' },
    { ...pick, url: pick.url + '3', title: 'Different', publishedAt: iso(1) },
    { ...pick, url: pick.url + '4', title: 'Invalid', publishedAt: 'not-a-date' },
  ];
  const items = mergeNews([pick], { bbc }, now);
  assert.equal(items.length, 1);
  assert.equal(items[0].url, pick.url);
  assert.equal(items[0].time, Date.parse('2026-12-13T15:00:00Z'));
  assert.equal(articleKey('https://example.org/a?b=2&a=1&utm_source=feed'), articleKey('https://example.org/a/?a=1&b=2'));
  assert.notEqual(articleKey('https://example.org/a?id=1'), articleKey('https://example.org/a?id=2'));
});

test('archive older picks, expire feeds and preserve distinct Gekisaka query IDs', () => {
  const entry = { url: 'https://web.gekisaka.jp/news/world/detail/?12-34-fl=', title: 'Test', publishedAt: iso(-day) };
  const domestic = [entry, { ...entry, url: entry.url.slice(0, -1) }, { ...entry, url: entry.url.replace('12','13') }];
  const picks = [{ ...entry, url: entry.url.replace('12','14'), publishedAt: iso(-7*day), group: 'domestic', source: 'ゲキサカ' }];
  assert.deepEqual(mergeNews(picks, { domestic }, now).map(i => i.archive), [false, false, true]);
  assert.equal(mergeNews([], { domestic }, now + 2*day).length, 0);
  assert.equal(mergeNews([], { bbc: null, guardian: {}, domestic: [null] }, now).length, 0);
});

const team = { id: 66, shortName: 'Man United' };
const other = { id: 99, name: 'Example FC' };
const fixture = (id, days, status) => ({
  id, utcDate: iso(days * day), status, homeTeam: team, awayTeam: other,
  score: { fullTime: { home: 0, away: 0 } }, competition: { name: 'Premier League' },
});

test('only United fixtures, both venues, final scores including 0–0 and nearest first', () => {
  const matches = normalizeMatches({ matches: [
    fixture(1, -2, 'FINISHED'), fixture(2, 4, 'SCHEDULED'), fixture(3, 1, 'TIMED'),
    fixture(3, 1, 'TIMED'), fixture(4, 2, 'POSTPONED'), fixture(5, -1, 'IN_PLAY'),
    fixture(6, -3, 'TIMED'), fixture(7, 1, 'FINISHED'),
    { ...fixture(8, -1, 'FINISHED'), awayTeam: team, homeTeam: other },
    { ...fixture(9, -4, 'FINISHED'), homeTeam: other },
    { ...fixture(10, -3, 'FINISHED'), score: { fullTime: { home: null, away: null } } },
  ] });
  const { finished, upcoming } = selectMatches(matches, now);
  assert.deepEqual(finished.map(r => r.utcDate), [iso(-day), iso(-2*day)]);
  assert.deepEqual(finished[0].score, { home: 0, away: 0 });
  assert.deepEqual(upcoming.map(r => r.status), ['TIMED','SCHEDULED']);
  assert.equal(upcoming[0].score, null);
});

const standings = { competition: { code: 'PL' }, season: { startDate: '2026-08-01', endDate: '2027-05-01' },
  standings: [{ type: 'HOME', table: [] }, { type: 'TOTAL', table: [
    { position: 2, team, playedGames: 1, won: 0, draw: 0, lost: 1, goalDifference: -1, points: 0 },
    { position: 1, team: other, playedGames: 1, won: 1, draw: 0, lost: 0, goalDifference: 1, points: 3 },
  ] }] };
test('select the Premier League TOTAL table and preserve the supplied ranks', () => {
  const table = normalizeStandings(standings);
  assert.equal(table.season, '2026/27');
  assert.deepEqual(table.rows.map(r => r.id), [99, 66]);
  assert.throws(() => normalizeStandings({ ...standings, competition: { code: 'ELC' } }));
  assert.throws(() => normalizeStandings({ ...standings, standings: [] }));
});

test('separate failures, expiry, request paths and disabled keys', async () => {
  const previous = { matches: { fetchedAt: iso(-day + 1), data: [] } };
  const request = async (url, options) => {
    assert.equal(options.headers['X-Auth-Token'], 'test-secret');
    if (url.includes('/teams/66/matches?dateFrom=')) return { ok: false, status: 503 };
    assert.ok(url.endsWith('/competitions/PL/standings'));
    return json(standings);
  };
  const snapshot = await getFootball('test-secret', previous, now, request);
  assert.deepEqual(snapshot.matches, previous.matches);
  assert.equal(snapshot.standings.data.rows.length, 2);
  assert.equal(isFresh(snapshot.matches, now + 1), false);
  assert.ok(!JSON.stringify(snapshot).includes('test-secret'));
  assert.deepEqual(await getFootball('', snapshot, now), {});
  assert.deepEqual(await getFootball('key', snapshot, now + day, async () => { throw Error(); }), {});
});
