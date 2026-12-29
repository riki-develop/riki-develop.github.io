import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { cleanBuildOutputDir, getWorkerBundleDir, writeRootConfig, writeWorkerConfig } from '@cloudflare/build-output-utils';
import config from './cloudflare.config.ts';

// Use a separate output tree so this Worker can never replace the site's assets.
const root = fileURLToPath(new URL('.', import.meta.url));
const bundle = getWorkerBundleDir(root);
const mainModule = 'worker.mjs';
await cleanBuildOutputDir(root);
await mkdir(bundle, { recursive: true });
await copyFile(new URL(config.worker.entrypoint, import.meta.url), bundle + '/' + mainModule);
await writeRootConfig(root, config.settings, { isPreview: false, mode: 'production' });
await writeWorkerConfig({
  root,
  config: config.worker,
  manifest: { type: 'complete', mainModule, modules: { [mainModule]: { type: 'esm' } } },
});
