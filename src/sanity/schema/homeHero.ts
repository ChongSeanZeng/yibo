import { defineField, defineType } from 'sanity';

export const homeHero = defineType({
  name: 'homeHero',
  title: 'Homepage hero',
  type: 'document',
  fields: [
    defineField({
      name: 'titleEn',
      title: 'Title (English)',
      type: 'string',
      initialValue: 'Homepage background video',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'titleDe',
      title: 'Title (German)',
      type: 'string',
      initialValue: 'Hintergrundvideo der Startseite',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'video',
      title: 'Background video',
      type: 'file',
      description: 'Upload an MP4 video (H.264 recommended) for the homepage background.',
      options: { accept: 'video/mp4' },
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {
      title: 'titleEn',
      subtitle: 'titleDe',
      media: 'video',
    },
  },
});
