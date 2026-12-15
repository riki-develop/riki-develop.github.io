import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { loadEnv } from 'vite';
import { isFresh, unitedId } from '../src/js/football.js';

const file = 'public/data/football.json';
const natural = n => Number.isInteger(n) && n >= 0;
const teamName = team => team?.shortName || team?.name;
const teamValid = team => natural(team?.id) && typeof teamName(team) === 'string' && teamName(team).trim();
const teamInfo = team => ({ id: team.id, name: teamName(team) });

export function normalizeMatches(payload) {
  if (!Array.isArray(payload?.matches)) throw new Error('Invalid matches');
  const matches = new Map();
  for (const row of payload.matches) {
    if (!natural(row?.id) || !Number.isFinite(Date.parse(row.utcDate))) continue;
    if (!teamValid(row.homeTeam) || !teamValid(row.awayTeam)) continue;
    if (![row.homeTeam.id, row.awayTeam.id].includes(unitedId)) continue;
    if (!['TIMED', 'SCHEDULED', 'FINISHED'].includes(row.status)) continue;
    const score = row.score?.fullTime;
    if (row.status === 'FINISHED' && (!natural(score?.home) || !natural(score?.away))) continue;
    const penalties = row.score?.penalties;
    matches.set(row.id, {
      utcDate: row.utcDate, status: row.status, competition: row.competition?.name || '',
      home: teamInfo(row.homeTeam), away: teamInfo(row.awayTeam),
      score: row.status === 'FINISHED' ? { home: score.home, away: score.away } : null,
      penalties: natural(penalties?.home) && natural(penalties?.away)
        ? { home: penalties.home, away: penalties.away } : null,
    });
  }
  return [...matches.values()];
}

export function normalizeStandings(payload) {
  if (payload?.competition?.code !== 'PL') throw new Error('Unexpected competition');
  const table = payload.standings?.find(group => group.type === 'TOTAL')?.table;
  if (!Array.isArray(table) || !table.length) throw new Error('Missing total standings');
  const teams = new Set();
  const rows = table.map(({ position, team, playedGames, won, draw, lost, goalDifference, points }) => {
    if (!teamValid(team) || teams.has(team.id) || ![position, playedGames, won, draw, lost].every(natural)
      || !Number.isInteger(goalDifference) || !Number.isInteger(points)) throw new Error('Invalid table row');
    teams.add(team.id);
    return { ...teamInfo(team), position, playedGames, won, draw, lost, goalDifference, points };
  }).sort((a, b) => a.position - b.position);
  if (rows.some((row, index) => row.position !== index + 1)) throw new Error('Invalid positions');
  const start = payload.season?.startDate?.slice(0, 4);
  const end = payload.season?.endDate?.slice(2, 4);
  return { season: start && end ? start + '/' + end : '', rows };
}

export async function getFootball(key, previous, now, request = fetch) {
  if (!key?.trim()) return {};
  const snapshot = {};
  const date = days => new Date(now + days * 86400000).toISOString().slice(0, 10);
  const resources = [
    ['matches', 'teams/' + unitedId + '/matches?dateFrom=' + date(-90) + '&dateTo=' + date(90), normalizeMatches],
    ['standings', 'competitions/PL/standings', normalizeStandings],
  ];
  for (const [name, path, normalize] of resources) {
    try {
      const response = await request('https://api.football-data.org/v4/' + path, {
        headers: { 'X-Auth-Token': key.trim() }, signal: AbortSignal.timeout(12000), redirect: 'error',
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = normalize(await response.json());
      snapshot[name] = { fetchedAt: new Date(now).toISOString(), data };
      console.log('football-data.org', name, (data.rows || data).length);
    } catch (error) {
      if (isFresh(previous?.[name], now)) snapshot[name] = previous[name];
      console.warn('football-data.org', name, /^HTTP \d+$/.test(error.message) ? error.message : 'invalid or unavailable',
        snapshot[name] ? 'using previous data' : 'no fresh data');
    }
  }
  return snapshot;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { FOOTBALL_DATA_API_KEY: key } = loadEnv('production', process.cwd(), 'FOOTBALL_DATA_API_KEY');
  const previous = await readFile(file, 'utf8').then(JSON.parse).catch(() => ({}));
  const snapshot = await getFootball(key, previous, Date.now());
  if (!key?.trim()) console.log('Football data disabled (no key).');
  await mkdir('public/data', { recursive: true });
  await writeFile(file, JSON.stringify(snapshot) + '\n');
}
