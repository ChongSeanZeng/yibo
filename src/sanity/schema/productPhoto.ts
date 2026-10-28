import { defineField, defineType } from 'sanity';

export const productPhoto = defineType({
  name: 'productPhoto',
  title: 'Product photo',
  type: 'document',
  fields: [
    defineField({
      name: 'image',
      title: 'Image',
      type: 'image',
      description: 'Upload a WebP image. Convert other formats to WebP before uploading.',
      options: { hotspot: true, accept: 'image/webp' },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'titleEn',
      title: 'Title (English)',
      type: 'string',
    }),
    defineField({
      name: 'titleDe',
      title: 'Title (German)',
      type: 'string',
    }),
    defineField({
      name: 'altEn',
      title: 'Image description (English)',
      type: 'string',
    }),
    defineField({
      name: 'altDe',
      title: 'Image description (German)',
      type: 'string',
    }),
    defineField({
      name: 'category',
      title: 'Category',
      type: 'reference',
      to: [{ type: 'productCategory' }],
    }),
    defineField({
      name: 'sortOrder',
      title: 'Display order',
      type: 'number',
      initialValue: 0,
    }),
    defineField({
      name: 'sourceUrl',
      title: 'Original website image URL',
      type: 'url',
      readOnly: true,
    }),
    defineField({
      name: 'sourceFilename',
      title: 'Original filename',
      type: 'string',
      readOnly: true,
    }),
  ],
  orderings: [
    {
      title: 'Display order',
      name: 'sortOrder',
      by: [{ field: 'sortOrder', direction: 'asc' }],
    },
  ],
  preview: {
    select: {
      title: 'titleEn',
      subtitle: 'category.titleEn',
      media: 'image',
    },
    prepare({ title, subtitle, media }) {
      return {
        title: title || 'Untitled product photo',
        subtitle,
        media,
      };
    },
  },
});
