import { defineCollection, z } from 'astro:content';

const articlesCollection = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    group: z.enum(['A', 'B', 'C', 'D', 'E', 'F', 'G']),
    groupLabel: z.string(),
    order: z.number(),
    pubDate: z.string(),
    updatedDate: z.string(),
    readingMinutes: z.number(),
    keywords: z.array(z.string()),
    relatedBrands: z.array(z.string()).default([]),
    relatedTools: z.array(z.string()).default([]),
    faq: z
      .array(
        z.object({
          q: z.string(),
          a: z.string(),
        })
      )
      .default([]),
  }),
});

const dictionaryCollection = defineCollection({
  type: 'content',
  schema: z.object({
    term: z.string(),
    title: z.string(),
    description: z.string(),
    category: z.string(),
    order: z.number(),
    updatedDate: z.string(),
    relatedTerms: z.array(z.string()).default([]),
    relatedArticles: z.array(z.string()).default([]),
  }),
});

export const collections = {
  articles: articlesCollection,
  dictionary: dictionaryCollection,
};
