import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://travel-blog-bohax.pages.dev',
  i18n: { locales: ['en', 'hu'], defaultLocale: 'en', routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false } },
});
