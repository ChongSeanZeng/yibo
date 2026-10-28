import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import { createClient } from '@sanity/client';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.resolve(root, process.argv[2] ?? '');

if (path.extname(sourcePath).toLowerCase() !== '.mp4') {
  throw new Error('Provide an MP4 file: bun run sanity:upload-home-hero-video -- "C:\\path\\to\\video.mp4"');
}

const sourceStats = await stat(sourcePath).catch(() => undefined);
if (!sourceStats?.isFile()) {
  throw new Error(`Video file does not exist: ${sourcePath}`);
}

const projectId = process.env.PUBLIC_SANITY_PROJECT_ID;
const dataset = process.env.PUBLIC_SANITY_DATASET;
const token = process.env.SANITY_API_WRITE_TOKEN;

if (!projectId || !dataset || !token) {
  throw new Error('Set PUBLIC_SANITY_PROJECT_ID, PUBLIC_SANITY_DATASET, and SANITY_API_WRITE_TOKEN in local .env.');
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: '2026-10-01',
  token,
  useCdn: false,
});

const asset = await client.assets.upload('file', createReadStream(sourcePath), {
  filename: path.basename(sourcePath),
  contentType: 'video/mp4',
});

await client.createOrReplace({
  _id: 'homeHero-main',
  _type: 'homeHero',
  titleEn: 'Homepage background video',
  titleDe: 'Hintergrundvideo der Startseite',
  video: { _type: 'file', asset: { _type: 'reference', _ref: asset._id } },
});

console.log(`Uploaded ${path.basename(sourcePath)} (${(sourceStats.size / 1024 / 1024).toFixed(2)} MB).`);
console.log('Homepage hero video is now managed by the "Homepage hero" document in Sanity Studio.');
