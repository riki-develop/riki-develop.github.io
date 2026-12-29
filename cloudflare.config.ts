import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'united-football-times',
    compatibilityDate: '2026-09-17',
    // Manage the custom domain separately from regular asset releases.
    workersDev: false,
    previewUrls: false,
    assets: { htmlHandling: 'force-trailing-slash' },
  },
});
