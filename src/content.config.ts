import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const baseMeta = {
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  cardTag: z.string(),
  cardType: z.string(),
  cardColor: z.string(),
  keywords: z.array(z.string()).default([]),
  publishedAt: z.string(),
  updatedAt: z.string(),
  originalPath: z.string(),
  themeColor: z.string().optional(),
  related: z.array(z.string()).default([]),
};

const analyses = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/analyses' }),
  schema: z.object({
    ...baseMeta,
    category: z.literal('analysis'),
    headerHtml: z.string(),
    controls: z.array(
      z.object({
        id: z.string(),
        label: z.string(),
      }),
    ),
    tableId: z.string(),
    tableHeaders: z.array(z.string()),
    rows: z.array(
      z.object({
        id: z.string(),
        category: z.string(),
        rowClass: z.string(),
        cellsHtml: z.array(z.string()),
      }),
    ),
    details: z.record(
      z.string(),
      z.object({
        title: z.string(),
        en: z.string().optional(),
        lv: z.string(),
        badge: z.string(),
        sections: z.array(
          z.object({
            h: z.string(),
            p: z.string(),
          }),
        ),
      }),
    ),
    panels: z.array(
      z.object({
        icon: z.string(),
        title: z.string(),
        textHtml: z.string(),
      }),
    ),
    extraSectionsHtml: z.array(z.string()).default([]),
    disclaimersHtml: z.array(z.string()).default([]),
    references: z.object({
      title: z.string(),
      leadHtml: z.string().optional(),
      summaryLabel: z.string().optional(),
      itemsHtml: z.array(
        z.object({
          id: z.string(),
          html: z.string(),
        }),
      ),
    }),
    sectionOrder: z
      .array(z.enum(['panels', 'extra', 'disclaimer', 'references']))
      .default(['panels', 'disclaimer', 'references']),
    customCss: z.string().default(''),
  }),
});

const guides = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/guides' }),
  schema: z.object({
    ...baseMeta,
    category: z.literal('guide'),
    variant: z.enum(['standard', 'bdsm']).default('standard'),
    linkPalette: z.enum(['purple', 'green', 'default']).default('default'),
    headerLabel: z.string(),
    headerTitleHtml: z.string(),
    headerSub: z.string().default(''),
    introHtml: z.string().default(''),
    toc: z
      .array(
        z.object({
          id: z.string(),
          label: z.string(),
          title: z.string(),
          description: z.string(),
          highlight: z.boolean().default(false),
        }),
      )
      .default([]),
    customCss: z.string().default(''),
  }),
});

const glossaries = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/glossaries' }),
  schema: z.object({
    ...baseMeta,
    category: z.literal('glossary'),
    eyebrow: z.string(),
    lede: z.string(),
    summaryText: z.string(),
    noticeText: z.string(),
    searchPlaceholder: z.string(),
    categories: z.array(
      z.object({
        key: z.string(),
        name: z.string(),
        intro: z.string().default(''),
      }),
    ),
    terms: z.array(
      z.object({
        id: z.string(),
        zh: z.string(),
        en: z.string().default(''),
        aliases: z.string().default(''),
        cat: z.string(),
        cardTag: z.string().optional(),
        tag: z.string().optional(),
        desc: z.string(),
        note: z.string(),
        related: z.array(z.string()).default([]),
      }),
    ),
    usageTitle: z.string().default('使用提醒'),
    usageTipsHtml: z.array(z.string()),
    sourcesTitle: z.string().default('延伸阅读'),
    sourcesHtml: z.array(z.string()),
    customCss: z.string().default(''),
  }),
});

const topics = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/topics' }),
  schema: z.object({
    ...baseMeta,
    category: z.literal('topic'),
    customCss: z.string().default(''),
  }),
});

export const collections = {
  analyses,
  guides,
  glossaries,
  topics,
};
