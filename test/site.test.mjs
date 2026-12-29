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

test('Vite emits five linked documents, canonical metadata and sitemap from a single route list', async () => {
  const built = await build({ logLevel: 'silent', build: { write: false } });
  const outputs = new Map(built.output.map(file => [file.fileName, file.source]));
  const titles = new Set();
  const descriptions = new Set();
  assert.deepEqual(pages.map(p => p.path), ['/', '/matches/', '/standings/', '/videos/', '/news/']);
  assert.equal(outputs.get('sitemap.xml'), sitemap());
  assert.match(readFileSync('public/robots.txt', 'utf8'), /Sitemap: https:\/\/riki-develop.github.io\/sitemap.xml/);
  for (const page of pages) {
    const html = outputs.get(page.path.slice(1) + 'index.html');
    const url = 'https://riki-develop.github.io' + page.path;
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

test('Cloudflare staging uses the new URL without production data or analytics', async () => {
  const built = await build({
    mode: 'cloudflare-staging', logLevel: 'silent', build: { write: false },
    plugins: [{ name: 'check-staging', configResolved(config) {
      assert.equal(config.build.copyPublicDir, false);
    } }],
  });
  const outputs = new Map(built.output.map(file => [file.fileName, file.source]));
  const origin = 'https://unitedfootballtimes.com';
  assert.equal(outputs.get('sitemap.xml'), sitemap(origin));
  for (const { path } of pages) {
    const html = outputs.get(path.slice(1) + 'index.html');
    assert.ok(html.includes('<link rel="canonical" href="' + origin + path + '"'));
    assert.ok(html.includes('<meta property="og:url" content="' + origin + path + '"'));
    assert.doesNotMatch(html, /riki-develop\.github\.io|googletagmanager|class="fixture"|class="united-row"|guardian-credit/);
  }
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
