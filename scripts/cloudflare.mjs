import { cp, writeFile } from 'node:fs/promises';
import { build } from 'vite';
import { cleanBuildOutputDir, getWorkerAssetsDir, writeRootConfig, writeWorkerConfig } from '@cloudflare/build-output-utils';
import config from '../cloudflare.config.ts';

const root = process.cwd();
const mode = 'cloudflare-staging';
const assets = getWorkerAssetsDir(root);
const { worker } = config;
if (worker.domains.length || worker.triggers?.length || worker.workersDev !== false || worker.previewUrls !== false) {
  throw new Error('The staging Worker must have no public endpoints.');
}

// Keep GitHub Pages' dist/ untouched and exclude API snapshots from staging.
await cleanBuildOutputDir(root);
await build({ mode, build: { outDir: assets } });
await cp('public/images', assets + '/images', { recursive: true });
await cp('public/favicon.svg', assets + '/favicon.svg');
await writeFile(assets + '/robots.txt', 'User-agent: *\nDisallow: /\n');
await writeFile(assets + '/_headers', '/*\n  X-Robots-Tag: noindex\n');
await writeRootConfig(root, config.settings, { isPreview: false, mode });
await writeWorkerConfig({ root, config: worker });
