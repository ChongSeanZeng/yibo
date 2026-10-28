import { createClient } from '@sanity/client';

export type Locale = 'en' | 'de';

export interface ProductPhoto {
  _id: string;
  imageUrl: string;
  fullImageUrl: string;
  titleEn?: string;
  titleDe?: string;
  altEn?: string;
  altDe?: string;
  category?: {
    titleEn: string;
    titleDe: string;
    slug: string;
  };
  width?: number;
  height?: number;
}

export interface HomeHero {
  videoUrl?: string;
}

const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID;
const dataset = import.meta.env.PUBLIC_SANITY_DATASET ?? 'production';

const sanityClient = projectId
  ? createClient({
      projectId,
      dataset,
      apiVersion: '2026-10-01',
      useCdn: false,
    })
  : undefined;

export async function getProductPhotos(): Promise<ProductPhoto[]> {
  if (!sanityClient) {
    return [];
  }

  const photos = await sanityClient.fetch<ProductPhoto[]>(`*[
    _type == "productPhoto" && defined(image.asset->url)
  ] | order(sortOrder asc, _createdAt desc) {
    _id,
    titleEn,
    titleDe,
    altEn,
    altDe,
    "imageUrl": image.asset->url + "?fm=webp&w=1000",
    "fullImageUrl": image.asset->url + "?fm=webp",
    "width": image.asset->metadata.dimensions.width,
    "height": image.asset->metadata.dimensions.height,
    "category": category->{
      "id": _id,
      titleEn,
      titleDe,
      "slug": slug.current
    }
  }`);

  return photos;
}

export async function getHomeHero(): Promise<HomeHero> {
  if (!sanityClient) {
    return {};
  }

  return (await sanityClient.fetch<HomeHero | null>(`*[_type == "homeHero" && _id == "homeHero-main"][0] {
    "videoUrl": video.asset->url
  }`)) ?? {};
}

export function getPhotoAlt(photo: ProductPhoto, locale: Locale, index: number): string {
  const localizedAlt = locale === 'de' ? photo.altDe : photo.altEn;
  const localizedTitle = locale === 'de' ? photo.titleDe : photo.titleEn;
  return localizedAlt || localizedTitle || (locale === 'de' ? `Produktfotografie ${index + 1}` : `Product photograph ${index + 1}`);
}
