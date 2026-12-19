import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://jsdaily.org',
  output: 'static',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
