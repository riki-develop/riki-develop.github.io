import { changeShape, placePlayer } from '../src/js/lineup.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'vite';
import { pages, renderPage, sitemap } from '../scripts/site.mjs';

const now = Date.parse('2026-12-17T00:00:00Z');
const iso = hours => new Date(now + hours * 3600000).toISOString();
const template = readFileSync('src/index.html', 'utf8');
const render = (path, data, time = now) => renderPage(template, pages.find(p => p.path === path), data, time, '');
const snapshot = data => ({ fetchedAt: iso(-1), data });
const team = { id: 66, name: 'United' };
const opponent = { id: 42, name: 'Test & Club' };
const matches = Array.from({ length: 8 }, (_, i) => ({
  home: team, away: opponent, status: 'TIMED', utcDate: iso(i + 1), competition: 'League',
}));
const rows = Array.from({ length: 20 }, (_, i) => ({
  ...(i === 12 ? team : { id: 200 + i, name: 'Team ' + i }), position: i + 1,
  playedGames: 3, won: 1, lost: 1, draw: 1, points: 4, goalDifference: 1,
}));
const data = {
  football: { matches: snapshot(matches), standings: snapshot({ rows, season: '2026/27' }) },
  feeds: { guardian: { fetchedAt: iso(-1), articles: [{
    publishedAt: iso(-2), url: 'https://www.theguardian.com/football/story',
    title: 'Match report <script>alert(1)</script> $&', byline: 'Test',
  }] } },
  videos: { refreshedAt: iso(-1), videos: {
    'manchester-united': Array.from({ length: 16 }, (_, i) => ({ id: String(i).padStart(11, '0'), title: 'Video #' + i })),
  } },
};

test('Vite emits six linked documents, canonical metadata and sitemap from a single route list', async () => {
  const built = await build({ logLevel: 'silent', build: { write: false } });
  const outputs = new Map(built.output.map(file => [file.fileName, file.source]));
  const titles = new Set();
  const descriptions = new Set();
  assert.deepEqual(pages.map(p => p.path), ['/', '/matches/', '/standings/', '/players/', '/videos/', '/news/']);
  assert.equal(outputs.get('sitemap.xml'), sitemap());
  assert.doesNotMatch(sitemap(), /\/formation\//);
  assert.match(outputs.get('formation/index.html'), /url=\/players\/#formation/);
  assert.match(readFileSync('public/robots.txt', 'utf8'), /Sitemap: https:\/\/unitedfootballtimes\.com\/sitemap\.xml/);
  for (const page of pages) {
    const html = outputs.get(page.path.slice(1) + 'index.html');
    const url = 'https://unitedfootballtimes.com' + page.path;
    assert.ok(sitemap().includes('<loc>' + url + '</loc>'));
    assert.ok(html.includes('<link rel="canonical" href="' + url + '"'));
    assert.ok(html.includes('<meta property="og:url" content="' + url + '"'));
    assert.equal(html.match(/<h1[ >]/g)?.length, 1);
    const schema = JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1]);
    assert.equal(schema.url, url);
    if (page.path !== '/') assert.equal(schema.breadcrumb.itemListElement[1].item, url);
    titles.add(html.match(/<title>(.+?)<\/title>/)[1]);
    descriptions.add(html.match(/name="description" content="(.+?)"/)[1]);
    for (const target of pages) assert.ok(html.includes('href="' + target.path + '"'));
    assert.match(html, /src="\/assets\/[^"]+\.js"/);
    assert.doesNotMatch(html, /<!--content-->|<!--metadata-->|noindex|動画を読み込んでいます/);
  }
  assert.equal(titles.size, pages.length);
  assert.equal(descriptions.size, pages.length);
});

test('initial HTML includes real cards, full tables and more fixtures and videos on dedicated pages', () => {
  const home = render('/', data);
  assert.equal(home.match(/class="fixture"/g).length, 5);
  assert.equal(render('/matches/', data).match(/class="fixture"/g).length, 8);
  assert.match(home, /Test &amp; Club/);
  assert.match(home, /x.com\/search\?q=from%3AManUtd/);
  assert.equal(render('/standings/', data).match(/scope="row"/g).length, 20);
  assert.match(home, /Video #2</);
  assert.doesNotMatch(home, /Video #3</);
  const videos = render('/videos/', data);
  assert.match(videos, /Video #11</);
  assert.doesNotMatch(videos, /Video #12</);
  for (const html of [home, render('/news/', data)]) {
    assert.match(html, /Match report &lt;script&gt;alert\(1\)&lt;\/script&gt; \$&amp;/);
    assert.match(html, /Powered by The Guardian/);
    assert.match(html, /data-article-source="ゲキサカ"/);
    assert.doesNotMatch(html, /<script>alert/);
  }
});

test('fixtures and standings use Manchester United, while Japanese labels use ユナイテッド', () => {
  const home = render('/', data);
  const standings = render('/standings/', data);
  for (const html of [home, standings]) {
    assert.match(html, /<th scope="row">Manchester United<\/th>/);
  }
  assert.match(standings, /Manchester United <strong>13位/);
  assert.match(home, /<span>Manchester United<\/span><strong>/);
  const away = { ...matches[0], home: opponent, away: team };
  const fixtures = render('/matches/', { football: { matches: snapshot([away]) } });
  assert.match(fixtures, /<\/strong><span>Manchester United<\/span>/);
  assert.match(fixtures, /<span>ユナイテッドの<\/span><span>試合日程・結果<\/span>/);
  assert.match(home, /<p>ユナイテッド公式<\/p>/);
  assert.match(home, /data-video-source="マンチェスターU公式"/);
  for (const { path } of pages) {
    const html = render(path, data).replaceAll(/ data-video-source="[^"]*"/g, '');
    assert.doesNotMatch(html, /マン(?:チェスター)?[UＵ]/);
  }
});

test('missing and expired feeds leave manual picks and official links in static HTML', () => {
  for (const result of [render('/', { football: {}, feeds: {} }), render('/', data, now + 48 * 3600000)]) {
    assert.doesNotMatch(result, /Match report|Test &amp; Club|Video #|class="united-row"|x.com\/search\?/);
    assert.match(result, /ユナイテッド公式の日程/);
    assert.match(result, /プレミアリーグ公式サイト/);
    assert.match(result, /data-video-id=/);
    assert.match(result, /data-article-source="サッカーキング"/);
    assert.match(result, /https:\/\/x.com\/ManUtd/);
  }
});

test('squad, manager and eleven distinct starters share one page', () => {
  const html = render('/players/', data);
  const { players, manager } = JSON.parse(readFileSync('src/data/players.json', 'utf8'));
  for (const player of players) {
    assert.ok(html.includes('data-pick="' + player.id + '"'));
    assert.ok(html.includes(player.name));
  }
  assert.ok(html.indexOf(manager.name) > html.lastIndexOf('data-pick='));
  assert.doesNotMatch(html, /[0-9]+人|[0-9]+ PLAYERS|href="\/formation\//);
  const links = [...html.matchAll(/href="#player-([\w-]+)"/g)].map(match => match[1]);
  assert.equal(new Set(links).size, 11);
  for (const id of links) assert.ok(html.includes('id="player-' + id + '"'));
});

test('selecting a starter swaps positions and a substitute replaces just one player', () => {
  const starters = Array.from({ length: 11 }, (_, i) => i);
  const swapped = placePlayer(starters, 1, 4);
  assert.deepEqual(swapped, [0,4,2,3,1,5,6,7,8,9,10]);
  assert.deepEqual(placePlayer(swapped, 10, 18), [0,4,2,3,1,5,6,7,8,9,18]);
  assert.deepEqual(placePlayer(swapped, 1, 1), starters);
});

test('changing shape keeps common roles and assigns each remaining starter once', () => {
  const from = [['CF'], ['LW','AM','RW'], ['CM','DM'], ['LB','LCB','RCB','RB'], ['GK']];
  const to = [['LW','CF','RW'], ['LCM','DM','RCM'], ['LB','LCB','RCB','RB'], ['GK']];
  const next = changeShape(from.flat(), from, to);
  assert.deepEqual(next, ['LW','CF','RW','AM','DM','CM','LB','LCB','RCB','RB','GK']);
});
