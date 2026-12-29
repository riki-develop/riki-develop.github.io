import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'united-football-times',
    compatibilityDate: '2026-09-17',
    // Leave all public endpoints disabled until the site migration.
    domains: [],
    workersDev: false,
    previewUrls: false,
    assets: { htmlHandling: 'force-trailing-slash' },
  },
});
