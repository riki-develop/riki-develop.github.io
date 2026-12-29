import { cp, readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';
import { cleanBuildOutputDir, getWorkerAssetsDir, writeRootConfig, writeWorkerConfig } from '@cloudflare/build-output-utils';
import config from '../cloudflare.config.ts';
import { origin, pages, sitemap } from './site.mjs';

const root = process.cwd();
const mode = 'production';
const assets = getWorkerAssetsDir(root);
const { worker } = config;

// Keep API snapshots out of the public bundle. Vite renders them into the HTML.
await cleanBuildOutputDir(root);
await build({ mode, build: { outDir: assets, copyPublicDir: false } });
// The timestamp becomes visible only after the complete bundle is deployed.
await writeFile(assets + '/build.json', JSON.stringify({ builtAt: new Date().toISOString() }) + '\n');
for (const path of ['images', 'favicon.svg', 'robots.txt']) {
  await cp('public/' + path, assets + '/' + path, { recursive: true });
}
const read = path => readFile(assets + path, 'utf8');
if ((await read('/sitemap.xml')) !== sitemap() || !(await read('/robots.txt')).includes('Sitemap: ' + origin + '/sitemap.xml')) {
  throw new Error('Invalid sitemap or robots.txt');
}
for (const { path } of pages) {
  const html = await read(path + 'index.html');
  if (!html.includes('rel="canonical" href="' + origin + path + '"') || /noindex|riki-develop\.github\.io/.test(html)) {
    throw new Error('Invalid metadata: ' + path);
  }
  if (process.env.GITHUB_ACTIONS && !html.includes('googletagmanager.com/gtm.js')) {
    throw new Error('Missing GTM tag: ' + path);
  }
}
await writeRootConfig(root, config.settings, { isPreview: false, mode });
// Only the explicit domain setup command needs zone access.
const domains = process.argv.includes('--domain') ? [new URL(origin).hostname] : undefined;
await writeWorkerConfig({ root, config: { ...worker, domains } });
