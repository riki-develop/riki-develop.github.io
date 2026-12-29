import { appendFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { origin } from './site.mjs';

const interval = 3 * 60 * 60 * 1000;
const offset = 37 * 60 * 1000;

// Use the actual start time so a late backup cannot replay an old time slot.
export function slotStart(now) {
  return Math.floor((now - offset) / interval) * interval + offset;
}

export async function shouldPublish(automatic, now = Date.now(), request = fetch) {
  if (!automatic) return true;
  try {
    const response = await request(origin + '/build.json?t=' + now, {
      redirect: 'error', signal: AbortSignal.timeout(10000), cache: 'no-store',
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const { builtAt } = await response.json();
    const timestamp = Date.parse(builtAt);
    if (!Number.isFinite(timestamp) || timestamp > now) throw new Error('Invalid timestamp');
    console.log('Live build:', builtAt, 'Slot:', new Date(slotStart(now)).toISOString());
    return timestamp < slotStart(now);
  } catch {
    console.warn('Cannot verify the live build time. Publishing to avoid a missed update.');
    return true;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const publish = await shouldPublish(process.env.AUTOMATIC === 'true');
  console.log(publish ? 'Publish requested.' : 'Already published in this slot. Skipping.');
  await appendFile(process.env.GITHUB_OUTPUT, 'publish=' + publish + '\n');
}
