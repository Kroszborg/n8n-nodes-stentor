import { createRequire } from 'node:module';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // n8n runs nodes as CommonJS: load n8n-workflow's CommonJS build as a plain Node module, as n8n
  // does (its ESM build's source maps point at files it does not ship).
  resolve: { alias: { 'n8n-workflow': createRequire(import.meta.url).resolve('n8n-workflow') } },
  test: {
    include: ['test/**/*.test.mts'],
    server: { deps: { external: [/n8n-workflow/] } },
  },
});
