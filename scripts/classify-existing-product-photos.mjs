import 'dotenv/config';
import { createClient } from '@sanity/client';

const categories = {
  'sports-fitness': {
    id: 'productCategory-sports-fitness',
    titleEn: 'Sports & fitness',
    titleDe: 'Sport & Fitness',
    descriptionEn: 'Training equipment and products for active lives.',
    descriptionDe: 'Trainingsausrüstung und Produkte für einen aktiven Alltag.',
    sortOrder: 10,
  },
  outdoor: {
    id: 'productCategory-outdoor',
    titleEn: 'Outdoor',
    titleDe: 'Outdoor',
    descriptionEn: 'Thoughtful essentials for open-air adventures and travel.',
    descriptionDe: 'Durchdachte Ausrüstung für Abenteuer im Freien und unterwegs.',
    sortOrder: 20,
  },
  hunting: {
    id: 'productCategory-hunting',
    titleEn: 'Hunting',
    titleDe: 'Jagd',
    descriptionEn: 'Purpose-built equipment for the field.',
    descriptionDe: 'Zweckmäßige Ausrüstung für den Einsatz im Revier.',
    sortOrder: 30,
  },
  caravans: {
    id: 'productCategory-caravans',
    titleEn: 'Caravans & motorhomes',
    titleDe: 'Wohnmobile & Caravans',
    descriptionEn: 'Caravans and motorhomes for life on the move.',
    descriptionDe: 'Wohnmobile und Caravans für das Leben unterwegs.',
    sortOrder: 40,
  },
};
const sportsFitness = new Set([1, 2, 3, 7, 14, 15, 20, 29, 34, 35, 42, 66, 87, 129, 130]);
// These one-based positions follow the reviewed Sanity contact sheets.
const outdoor = new Set([
  4, 5, 6, 8, 11, 17, 19, 21, 23, 24, 25, 27, 32, 33, 36, 37, 39, 40, 41, 49, 53, 55, 56, 65, 68,
  71, 78, 83, 84, 89, 90, 93, 95, 96, 100, 102, 103, 104, 107, 110, 113, 115, 117, 122, 123, 125,
  128, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140,
]);

const { PUBLIC_SANITY_PROJECT_ID: projectId, PUBLIC_SANITY_DATASET: dataset, SANITY_API_WRITE_TOKEN: token } =
  process.env;

if (!projectId || !dataset || !token) {
  throw new Error('Set PUBLIC_SANITY_PROJECT_ID, PUBLIC_SANITY_DATASET, and SANITY_API_WRITE_TOKEN in local .env.');
}

if (sportsFitness.size + outdoor.size > 140) {
  throw new Error('Category assignments exceed the expected 140-photo review set.');
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: '2026-10-01',
  token,
  useCdn: false,
});
const photos = await client.fetch(
  '*[_type == "productPhoto" && defined(image.asset._ref)] | order(sortOrder asc, _createdAt asc) { _id, titleEn }',
);

if (photos.length !== 140) {
  throw new Error(`Expected exactly the 140 photos from the reviewed contact sheets; found ${photos.length}.`);
}

const caravanPhotos = photos.filter((photo) => photo.titleEn === 'Caravan exhibition');
if (caravanPhotos.length !== 9) {
  throw new Error(`Expected exactly 9 caravan exhibition photos; found ${caravanPhotos.length}.`);
}

const assignments = photos.map((photo, index) => {
  const number = index + 1;
  const slug =
    photo.titleEn === 'Caravan exhibition'
      ? 'caravans'
      : sportsFitness.has(number)
        ? 'sports-fitness'
        : outdoor.has(number)
          ? 'outdoor'
          : 'hunting';
  return { id: photo._id, slug, categoryId: categories[slug].id };
});

for (const slug of Object.keys(categories)) {
  const count = assignments.filter((photo) => photo.slug === slug).length;
  console.log(`${slug}: ${count} photos`);
}

if (!process.argv.includes('--apply')) {
  console.log('Dry run only. Re-run with --apply to write category references to Sanity.');
  process.exit(0);
}

for (const [slug, category] of Object.entries(categories)) {
  await client.createIfNotExists({
    _id: category.id,
    _type: 'productCategory',
    titleEn: category.titleEn,
    titleDe: category.titleDe,
    slug: { _type: 'slug', current: slug },
    descriptionEn: category.descriptionEn,
    descriptionDe: category.descriptionDe,
    sortOrder: category.sortOrder,
  });
}

for (let start = 0; start < assignments.length; start += 20) {
  const transaction = client.transaction();
  for (const photo of assignments.slice(start, start + 20)) {
    transaction.patch(photo.id, {
      set: { category: { _type: 'reference', _ref: photo.categoryId } },
    });
  }
  await transaction.commit();
}

console.log(`Assigned reviewed categories to ${assignments.length} photos.`);
