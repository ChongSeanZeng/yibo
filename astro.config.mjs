import 'dotenv/config';
import react from '@astrojs/react';
import sanity from '@sanity/astro';
import { defineConfig } from 'astro/config';

// Sanity Studio imports internal package exports that Vite's dependency optimizer cannot safely bundle.
process.env.SANITY_ASTRO_DISABLE_MODULE_DEDUPE = '1';

const projectId = process.env.PUBLIC_SANITY_PROJECT_ID;
const dataset = process.env.PUBLIC_SANITY_DATASET ?? 'production';
const sanityConfigured = Boolean(projectId);

export default defineConfig({
  site: 'https://www.ybgmbh.com',
  trailingSlash: 'never',
  integrations: [
    ...(sanityConfigured
      ? [
          sanity({
            projectId,
            dataset,
            apiVersion: '2026-10-01',
            useCdn: false,
            studioBasePath: '/studio',
            studioRouterHistory: 'hash',
          }),
          react(),
        ]
      : []),
  ],
});
