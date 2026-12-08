export interface FeatureEntryMeta {
  slug: string;
  category: 'bingo' | 'scale' | 'tool';
  title: string;
  description: string;
  originalPath: string;
  themeColor: string;
  cardTag: string;
  cardType: string;
  cardColor: string;
  keywords: string[];
  updatedAt: string;
  storageKey: string;
  legacyStorageKeys?: string[];
  totalQuestions?: number;
}

export const BINGO_REGISTRY: FeatureEntryMeta[] = [
  {
    slug: 'Aro-Ace-Spectrum-Resonance',
    category: 'bingo',
    title: '无浪漫/无性恋谱系 · 共鸣刻度卡',
    description: '无浪漫/无性恋谱系共鸣刻度卡，通过条目自评感受谱系认同与共鸣程度。',
    originalPath: '/Bingos/Aro-Ace-Spectrum-Resonance',
    themeColor: '#203856',
    cardTag: '无浪漫/无性恋',
    cardType: '共鸣刻度',
    cardColor: 'pride-aroace',
    keywords: ['无浪漫', '无性恋', 'AroAce', '谱系', '共鸣刻度', '宾果'],
    updatedAt: '2026-11-26',
    storageKey: 'prismself.bingo.aro-ace.v1',
  },
  {
    slug: 'Gender-Spectrum-Resonance',
    category: 'bingo',
    title: '性别身份与认同谱系 · 共鸣刻度卡',
    description: '性别身份与认同谱系共鸣刻度卡，通过条目自评探索性别体验与认同。',
    originalPath: '/Bingos/Gender-Spectrum-Resonance',
    themeColor: '#287fa8',
    cardTag: '性别谱系',
    cardType: '共鸣刻度',
    cardColor: 'pride-trans',
    keywords: ['性别谱系', '跨性别', '非二元', '性别认同', '共鸣刻度'],
    updatedAt: '2026-11-26',
    storageKey: 'prismself.bingo.gender.v1',
  },
  {
    slug: 'Neurodiversity-Resonance',
    category: 'bingo',
    title: '神经多样性 · 共鸣刻度卡',
    description: '神经多样性共鸣刻度卡，通过条目自评感受神经多样性相关体验的共鸣程度。',
    originalPath: '/Bingos/Neurodiversity-Resonance',
    themeColor: '#6d28d9',
    cardTag: '神经多样性',
    cardType: '共鸣刻度',
    cardColor: 'pride-neuro',
    keywords: ['神经多样性', 'ADHD', 'ASD', '感官', '共鸣刻度'],
    updatedAt: '2026-11-26',
    storageKey: 'prismself.bingo.neurodiversity.v1',
  },
];

export function getBingoMeta(slug: string): FeatureEntryMeta | undefined {
  return BINGO_REGISTRY.find((item) => item.slug === slug);
}
