import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { category } from './src/sanity/schema/category';
import { homeHero } from './src/sanity/schema/homeHero';
import { productPhoto } from './src/sanity/schema/productPhoto';

const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID ?? 'configure-project-id';

export default defineConfig({
  name: 'ybgmbh',
  title: 'YUAN BO GmbH Website',
  projectId,
  dataset: import.meta.env.PUBLIC_SANITY_DATASET ?? 'production',
  plugins: [structureTool()],
  schema: {
    types: [category, homeHero, productPhoto],
  },
});
