import { getCollection } from 'astro:content';
import { BINGO_REGISTRY } from '@/features/bingos/registry';
import { SCALE_REGISTRY } from '@/features/scales/registry';
import { TOOL_REGISTRY } from '@/features/tools/registry';
import { buildBilingualSearchText, localizeText } from '@/i18n/opencc';
import { localizePath } from '@/i18n/paths';
import type { Locale } from '@/i18n/types';

export type CategoryId =
  | 'analysis'
  | 'guide'
  | 'glossary'
  | 'topic'
  | 'bingo'
  | 'scale'
  | 'tool';

export interface CatalogCardView {
  id: string;
  kind: 'link' | 'dialog' | 'external';
  href?: string;
  dialogTarget?: string;
  ariaLabel?: string;
  cardColor: string;
  tagClass: string;
  cardTag: string;
  title: string;
  cardType: string;
  searchText: string;
}

export interface CatalogSectionView {
  category: CategoryId;
  icon: string;
  iconClass: string;
  sectionTitle: string;
  sidebarLabel: string;
  countNum: number;
  countText: string;
  cards: CatalogCardView[];
}

export interface UpdateRecordView {
  path: string;
  title: string;
  isoDate: string;
  dateLabel: string;
}

interface CategoryDefinition {
  id: CategoryId;
  icon: string;
  iconClass: string;
  sectionTitle: string;
  sidebarLabel: string;
  unit: '篇' | '份';
  order: string[];
}

const CATEGORY_DEFS: CategoryDefinition[] = [
  {
    id: 'analysis',
    icon: '📚',
    iconClass: 'edu',
    sectionTitle: '图表 · 概念明晰',
    sidebarLabel: '分析图表',
    unit: '篇',
    order: [
      '/Analyses/LGBTQ-Comprehensive-Analysis',
      '/Analyses/Gender-Theory-Panorama',
      '/Analyses/Psychosexual-Concepts-Panorama',
      '/Analyses/Interpersonal-Attraction-Comparison',
      '/Analyses/Interpersonal-Conflict-Analysis',
      '/Analyses/Neutrality-Type-Analysis',
    ],
  },
  {
    id: 'guide',
    icon: '📖',
    iconClass: 'guide',
    sectionTitle: '指南 · 专题学习',
    sidebarLabel: '专题指南',
    unit: '篇',
    order: [
      '/Guides/Asexual-Comprehensive-Guide',
      '/Guides/Greysexual-Comprehensive-Guide',
      '/Guides/Demisexual-Comprehensive-Guide',
      '/Guides/Aromantic-Comprehensive-Guide',
      '/Guides/Gender-Concepts-Comprehensive-Guide',
      '/Guides/BDSM-Comprehensive-Guide',
    ],
  },
  {
    id: 'glossary',
    icon: '🔤',
    iconClass: 'glossary',
    sectionTitle: '术语 · 名词索引',
    sidebarLabel: '术语索引',
    unit: '篇',
    order: [
      '/Glossaries/SOGIESC-Glossary',
      '/Glossaries/Sexology-Glossary',
      '/Glossaries/Psychology-Glossary',
      '/Glossaries/Sociology-Glossary',
      '/Glossaries/Philosophy-Glossary',
    ],
  },
  {
    id: 'topic',
    icon: '🗂️',
    iconClass: 'topic',
    sectionTitle: '记录 · 社群观察',
    sidebarLabel: '社群观察',
    unit: '篇',
    order: [
      '/Topics/Asexual-Community-Survey',
      '/Topics/A-Conversation-on-Asexuality',
    ],
  },
  {
    id: 'bingo',
    icon: '🎯',
    iconClass: 'bingo',
    sectionTitle: 'Bingo · 共鸣刻度',
    sidebarLabel: '共鸣刻度',
    unit: '份',
    order: BINGO_REGISTRY.map((item) => item.originalPath),
  },
  {
    id: 'scale',
    icon: '🔍',
    iconClass: 'scale',
    sectionTitle: '量表 · 自我评估',
    sidebarLabel: '自评量表',
    unit: '份',
    order: SCALE_REGISTRY.map((item) => item.originalPath),
  },
  {
    id: 'tool',
    icon: '💬',
    iconClass: 'tool',
    sectionTitle: '工具 · 表达沟通',
    sidebarLabel: '对话工具',
    unit: '份',
    order: TOOL_REGISTRY.map((item) => item.originalPath),
  },
];

interface InternalCatalogEntry {
  category: CategoryId;
  slug: string;
  originalPath: string;
  title: string;
  cardTag: string;
  cardType: string;
  cardColor: string;
  keywords: string[];
  updatedAt: string;
}

interface ExtraCardSeed {
  id: string;
  kind: 'dialog' | 'external';
  dialogTarget?: string;
  href?: string;
  ariaLabel?: string;
  cardColor: string;
  tagClass: string;
  cardTag: string;
  title: string;
  cardType: string;
  keywords: string[];
}

const EXTRA_CARDS_BY_CATEGORY: Partial<Record<CategoryId, ExtraCardSeed[]>> = {
  topic: [
    {
      id: 'ext-ace-community',
      kind: 'dialog',
      dialogTarget: 'aceCommunityDialog',
      cardColor: 'pride-ace',
      tagClass: 'card-tag tag-pride-ace',
      cardTag: '外部推荐',
      title: '无性恋社群',
      cardType: '无性恋话题交流',
      keywords: ['QQ群', 'ACE无性恋星球', '社群交流'],
    },
    {
      id: 'ext-spade-a',
      kind: 'dialog',
      dialogTarget: 'friendDialog',
      cardColor: 'spade',
      tagClass: 'card-tag tag-purple',
      cardTag: '外部推荐',
      title: '黑桃 Spade A',
      cardType: '无性恋相关专题内容',
      keywords: ['公众号', 'Spade A'],
    },
    {
      id: 'ext-guyuliang',
      kind: 'dialog',
      dialogTarget: 'guyuliangDialog',
      cardColor: 'guyuliang',
      tagClass: 'card-tag',
      cardTag: '外部推荐',
      title: '谷语粱',
      cardType: '福瑞与美国兽展相关内容',
      keywords: ['哔哩哔哩', '小红书', '福瑞', '兽展'],
    },
  ],
  scale: [
    {
      id: 'ext-whichme',
      kind: 'external',
      href: 'https://whichme.xyz/',
      ariaLabel: 'Which Me · 换个角度认识自己（外部站点，新标签页打开）',
      cardColor: 'whichme',
      tagClass: 'card-tag tag-purple',
      cardTag: '外部推荐',
      title: 'Which Me',
      cardType: '换个角度认识自己',
      keywords: ['WhichMe', '人格测试', '外部站点'],
    },
  ],
};

function sortByCategoryOrder<T extends { originalPath: string }>(items: T[], order: string[]): T[] {
  const rank = new Map(order.map((p, idx) => [p, idx]));
  return [...items].sort((a, b) => {
    const ra = rank.get(a.originalPath) ?? Number.MAX_SAFE_INTEGER;
    const rb = rank.get(b.originalPath) ?? Number.MAX_SAFE_INTEGER;
    if (ra !== rb) return ra - rb;
    return a.originalPath.localeCompare(b.originalPath);
  });
}

function formatUpdateDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  return `${parts[0]}年${parts[1]}月${parts[2]}日`;
}

async function loadInternalEntries(): Promise<InternalCatalogEntry[]> {
  const [analyses, guides, glossaries, topics] = await Promise.all([
    getCollection('analyses'),
    getCollection('guides'),
    getCollection('glossaries'),
    getCollection('topics'),
  ]);

  const contentEntries: InternalCatalogEntry[] = [
    ...analyses,
    ...guides,
    ...glossaries,
    ...topics,
  ].map((entry) => ({
    category: entry.data.category,
    slug: entry.data.slug,
    originalPath: entry.data.originalPath,
    title: entry.data.title,
    cardTag: entry.data.cardTag,
    cardType: entry.data.cardType,
    cardColor: entry.data.cardColor,
    keywords: entry.data.keywords ?? [],
    updatedAt: entry.data.updatedAt,
  }));

  const featureEntries: InternalCatalogEntry[] = [
    ...BINGO_REGISTRY,
    ...SCALE_REGISTRY,
    ...TOOL_REGISTRY,
  ].map((item) => ({
    category: item.category,
    slug: item.slug,
    originalPath: item.originalPath,
    title: item.title,
    cardTag: item.cardTag,
    cardType: item.cardType,
    cardColor: item.cardColor,
    keywords: item.keywords,
    updatedAt: item.updatedAt,
  }));

  return [...contentEntries, ...featureEntries];
}

export async function getHomeCatalog(locale: Locale): Promise<{
  sections: CatalogSectionView[];
  updateRecords: UpdateRecordView[];
}> {
  const entries = await loadInternalEntries();
  const byCategory = new Map<CategoryId, InternalCatalogEntry[]>();
  for (const entry of entries) {
    const bucket = byCategory.get(entry.category) ?? [];
    bucket.push(entry);
    byCategory.set(entry.category, bucket);
  }

  const sections: CatalogSectionView[] = CATEGORY_DEFS.map((def) => {
    const internal = sortByCategoryOrder(byCategory.get(def.id) ?? [], def.order);
    const cards: CatalogCardView[] = internal.map((item) => ({
      id: item.originalPath,
      kind: 'link',
      href: localizePath(item.originalPath, locale),
      cardColor: item.cardColor,
      tagClass: `card-tag tag-${item.cardColor}`,
      cardTag: localizeText(item.cardTag, locale),
      title: localizeText(item.title, locale),
      cardType: localizeText(item.cardType, locale),
      searchText: buildBilingualSearchText(item.title, item.cardTag, item.cardType, ...item.keywords),
    }));

    const extras = EXTRA_CARDS_BY_CATEGORY[def.id] ?? [];
    for (const extra of extras) {
      cards.push({
        id: extra.id,
        kind: extra.kind,
        href: extra.href,
        dialogTarget: extra.dialogTarget,
        ariaLabel: extra.ariaLabel ? localizeText(extra.ariaLabel, locale) : undefined,
        cardColor: extra.cardColor,
        tagClass: extra.tagClass,
        cardTag: localizeText(extra.cardTag, locale),
        title: localizeText(extra.title, locale),
        cardType: localizeText(extra.cardType, locale),
        searchText: buildBilingualSearchText(extra.title, extra.cardTag, extra.cardType, ...extra.keywords),
      });
    }

    const countNum = internal.length;
    const countText = `${String(countNum).padStart(2, '0')} ${def.unit}`;

    return {
      category: def.id,
      icon: def.icon,
      iconClass: def.iconClass,
      sectionTitle: localizeText(def.sectionTitle, locale),
      sidebarLabel: localizeText(def.sidebarLabel, locale),
      countNum,
      countText,
      cards,
    };
  });

  // Sort update records by updatedAt desc, then by category order (preserving original update-records order)
  const orderedAll = [...entries].sort((a, b) => {
    const dateDiff = b.updatedAt.localeCompare(a.updatedAt);
    if (dateDiff !== 0) return dateDiff;
    return a.originalPath.localeCompare(b.originalPath);
  });

  const updateRecords: UpdateRecordView[] = orderedAll.map((item) => ({
    path: localizePath(item.originalPath, locale),
    title: localizeText(item.title, locale),
    isoDate: item.updatedAt,
    dateLabel: localizeText(formatUpdateDate(item.updatedAt), locale),
  }));

  return { sections, updateRecords };
}

export async function getAllSitemapPaths(): Promise<string[]> {
  const entries = await loadInternalEntries();
  return ['/', ...entries.map((entry) => entry.originalPath)];
}
