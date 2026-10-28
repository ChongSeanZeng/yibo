import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import { createClient } from '@sanity/client';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const supportedExtensions = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.bmp',
  '.gif',
  '.tif',
  '.tiff',
  '.webp',
]);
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

const args = process.argv.slice(2).filter((argument) => argument !== '--');
const [inputDirectory, ...options] = args;
const categoryOption = options.find((option) => option.startsWith('--category='));
const categorySlug = categoryOption?.slice('--category='.length);

if (!inputDirectory || options.some((option) => option !== categoryOption) || !categorySlug || !categories[categorySlug]) {
  throw new Error(
    'Usage: bun run sanity:upload-photos -- "C:\\path\\to\\photos" --category=sports-fitness|outdoor|hunting|caravans',
  );
}

const projectId = process.env.PUBLIC_SANITY_PROJECT_ID;
const dataset = process.env.PUBLIC_SANITY_DATASET;
const token = process.env.SANITY_API_WRITE_TOKEN;

if (!projectId || !dataset || !token) {
  throw new Error('Set PUBLIC_SANITY_PROJECT_ID, PUBLIC_SANITY_DATASET, and SANITY_API_WRITE_TOKEN in local .env.');
}

const sourceDirectory = path.resolve(root, inputDirectory);
const sourceStats = await stat(sourceDirectory).catch(() => undefined);
if (!sourceStats?.isDirectory()) {
  throw new Error(`Image directory does not exist: ${sourceDirectory}`);
}

const sourceFiles = (await readdir(sourceDirectory, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && supportedExtensions.has(path.extname(entry.name).toLowerCase()))
  .map((entry) => path.join(entry.parentPath, entry.name))
  .sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));

if (sourceFiles.length === 0) {
  throw new Error(`No supported image files found in ${sourceDirectory}.`);
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: '2026-10-01',
  token,
  useCdn: false,
});
const category = categories[categorySlug];
await client.createIfNotExists({
  _id: category.id,
  _type: 'productCategory',
  titleEn: category.titleEn,
  titleDe: category.titleDe,
  slug: { _type: 'slug', current: categorySlug },
  descriptionEn: category.descriptionEn,
  descriptionDe: category.descriptionDe,
  sortOrder: category.sortOrder,
});

const temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), 'yibo-product-photos-'));
try {
  const conversion = spawnSync(
    process.env.PYTHON ?? 'python',
    [
      '-c',
      `
from pathlib import Path
from PIL import Image, ImageOps
import json
import sys

target = Path(sys.argv[1])
files = json.loads(sys.stdin.read())
results = []
for index, source_name in enumerate(files):
    source = Path(source_name)
    with Image.open(source) as image:
        image.seek(0)
        image = ImageOps.exif_transpose(image)
        if image.mode not in ("RGB", "RGBA"):
            image = image.convert("RGBA" if "transparency" in image.info else "RGB")
        filename = f"{index:05d}-{source.stem}.webp"
        image.save(target / filename, "WEBP", quality=84, method=6)
        results.append({
            "source": str(source),
            "filename": filename,
            "width": image.width,
            "height": image.height,
        })
print(json.dumps(results))
`,
      temporaryDirectory,
    ],
    {
      encoding: 'utf8',
      input: JSON.stringify(sourceFiles),
      maxBuffer: 8 * 1024 * 1024,
    },
  );

  if (conversion.error) {
    throw conversion.error;
  }
  if (conversion.status !== 0) {
    throw new Error(
      `${conversion.stderr.trim() || 'Image conversion failed.'} Install Pillow with: python -m pip install Pillow`,
    );
  }

  const converted = JSON.parse(conversion.stdout);
  const maxSortOrder = await client.fetch('math::max(*[_type == "productPhoto"].sortOrder)');
  let nextSortOrder = Number.isFinite(maxSortOrder) ? maxSortOrder + 10 : 10;
  let uploaded = 0;
  let updated = 0;

  for (const photo of converted) {
    const webpPath = path.join(temporaryDirectory, photo.filename);
    const documentId = `productPhoto-upload-${createHash('sha256')
      .update(await readFile(webpPath))
      .digest('hex')
      .slice(0, 40)}`;
    const existing = await client.getDocument(documentId);

    if (existing?.image?.asset?._ref) {
      await client
        .patch(documentId)
        .set({
          category: { _type: 'reference', _ref: category.id },
          sourceFilename: path.basename(photo.source),
        })
        .commit();
      updated += 1;
      console.log(`Already in Sanity; category updated: ${path.basename(photo.source)}`);
      continue;
    }

    const asset = await client.assets.upload('image', createReadStream(webpPath), {
      filename: photo.filename,
      contentType: 'image/webp',
    });

    await client.createOrReplace({
      _id: documentId,
      _type: 'productPhoto',
      image: { _type: 'image', asset: { _type: 'reference', _ref: asset._id } },
      titleEn: path.parse(photo.source).name,
      titleDe: path.parse(photo.source).name,
      altEn: 'Product photo',
      altDe: 'Produktfotografie',
      category: { _type: 'reference', _ref: category.id },
      sourceFilename: path.basename(photo.source),
      sortOrder: nextSortOrder,
    });

    nextSortOrder += 10;
    uploaded += 1;
    console.log(`Uploaded ${path.basename(photo.source)} (${photo.width}x${photo.height})`);
  }

  console.log(
    `Done. Converted ${converted.length}; uploaded ${uploaded}; existing documents updated ${updated}; category ${categorySlug}.`,
  );
} finally {
  await rm(temporaryDirectory, { recursive: true, force: true });
}
