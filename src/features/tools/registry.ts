import type { FeatureEntryMeta } from '@/features/bingos/registry';

export const TOOL_REGISTRY: FeatureEntryMeta[] = [
  {
    slug: 'Relationship-Needs-Menu',
    category: 'tool',
    title: '关系需求菜单',
    description: '关系需求菜单，一个用于梳理和沟通亲密关系需求与边界的互动对话工具。',
    originalPath: '/Tools/Relationship-Needs-Menu',
    themeColor: '#2f6f73',
    cardTag: '关系需求',
    cardType: '互动对话工具',
    cardColor: 'amber',
    keywords: ['关系需求', '亲密关系', '沟通工具', '边界', '导出'],
    updatedAt: '2026-11-26',
    storageKey: 'prismself.relationship-needs-menu.v1',
  },
  {
    slug: 'Self-Intro-Card',
    category: 'tool',
    title: '自我介绍卡',
    description: '填写性别认同、代词与称呼偏好，选择配色和字体，添加文字与本地图片，生成自己的自我介绍卡。',
    originalPath: '/Tools/Self-Intro-Card',
    themeColor: '#2f6f73',
    cardTag: '自我介绍',
    cardType: '互动对话工具',
    cardColor: 'green',
    keywords: ['性别认同', '代词', '称呼', '自我介绍', '配色', '字体', '图片', '导出'],
    updatedAt: '2026-11-26',
    storageKey: 'prismself-self-intro-card',
  },
];

export function getToolMeta(slug: string): FeatureEntryMeta | undefined {
  return TOOL_REGISTRY.find((item) => item.slug === slug);
}
