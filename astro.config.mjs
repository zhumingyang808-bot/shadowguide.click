import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const isProd = process.env.PUBLIC_INDEXABLE === 'true';

export default defineConfig({
  site: 'https://shadowguide.click',
  outDir: isProd ? './dist-prod' : './dist',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (page) => {
        const excluded = [
          'https://shadowguide.click/search/',
          'https://shadowguide.click/compare/',
          'https://shadowguide.click/favorites/',
          'https://shadowguide.click/404/',
          'https://shadowguide.click/404.html',
        ];
        return !excluded.some((ex) => page === ex || page.startsWith(ex));
      },
    }),
  ],
  build: {
    format: 'directory',
  },
});
