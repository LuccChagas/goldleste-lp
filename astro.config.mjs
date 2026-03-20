import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://goldlesteimoveis.com.br',
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [sitemap()],
});
