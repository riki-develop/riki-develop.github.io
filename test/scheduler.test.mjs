import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shouldPublish, slotStart } from '../scripts/check-publication.mjs';
import scheduler, { dispatch } from '../scheduler/worker.mjs';

const boundary = Date.parse('2026-12-29T15:37:00Z'); // 00:37 JST
const backup = boundary + 30 * 60_000;
const marker = time => async () => Response.json({ builtAt: new Date(time).toISOString() });

test('UTC slots start at :37 and the backup falls in the same slot across midnight', () => {
  assert.equal(slotStart(boundary - 1), boundary - 3 * 3600000);
  assert.equal(slotStart(boundary), boundary);
  assert.equal(slotStart(backup), boundary);
  assert.equal(slotStart(Date.parse('2026-12-30T00:07Z')), Date.parse('2026-12-29T21:37Z'));
  assert.match(readFileSync('scheduler/cloudflare.config.ts', 'utf8'), /'37 \*\/3 \* \* \*'/);
  assert.ok(readFileSync('.github/workflows/publish-youtube-highlights.yml', 'utf8').includes("'7 1,4,7,10,13,16,19,22 * * *'"));
});

test('skip duplicate automatic triggers but permit push, manual, and next slot', async () => {
  assert.equal(await shouldPublish(true, backup, marker(boundary - 1)), true);
  assert.equal(await shouldPublish(true, backup, marker(boundary)), false);
  assert.equal(await shouldPublish(true, backup, marker(boundary + 60_000)), false);
  assert.equal(await shouldPublish(true, boundary + 3 * 3600000, marker(backup)), true);
  let fetched = false;
  assert.equal(await shouldPublish(false, backup, () => { fetched = true; }), true);
  assert.equal(fetched, false);
});

test('missing, invalid or future build time must not block recovery', async () => {
  for (const request of [async () => new Response('', { status: 404 }), async () => Response.json({}),
    async () => { throw new Error('timeout'); }, marker(backup + 1)]) {
    assert.equal(await shouldPublish(true, backup, request), true);
  }
});

test('scheduler dispatches only the production workflow without exposing a public endpoint', async () => {
  assert.equal(scheduler.fetch, undefined);
  const status = await dispatch('test', async (url, options) => {
    assert.equal(url, 'https://api.github.com/repos/riki-develop/riki-develop.github.io/actions/workflows/publish-youtube-highlights.yml/dispatches');
    assert.equal(options.redirect, 'error');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.Authorization, 'Bearer test');
    assert.deepEqual(JSON.parse(options.body), { ref: 'master', inputs: { scheduled: true } });
    return new Response(null, { status: 204 });
  });
  assert.equal(status, 204);
  await assert.rejects(dispatch(''), /Missing GH_DISPATCH_TOKEN/);
  await assert.rejects(dispatch('test', async () => new Response('', { status: 403 })), /HTTP 403/);
});
