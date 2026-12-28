import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://abhayps.com',
  output: 'static',
  // Standard HTML whitespace handling (keeps inline spacing predictable)
  compressHTML: true,
  build: {
    format: 'directory',
  },
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark-dimmed',
      },
    },
  },
});
