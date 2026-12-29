import { defineConfig, triggers } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'united-football-times-scheduler',
    compatibilityDate: '2026-12-29',
    entrypoint: './worker.mjs',
    workersDev: false,
    previewUrls: false,
    observability: { enabled: true },
    triggers: [triggers.scheduled({ schedule: '37 */3 * * *' })],
  },
});
