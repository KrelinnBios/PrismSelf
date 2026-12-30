import { deepLocalize, localizeText } from '@/i18n/opencc';
import type { Locale } from '@/i18n/types';
import rawMenuData from './menu-data.json';

export type NeedStatusId = 'need' | 'prefer' | 'discuss' | 'limit';

export interface NeedStatusOption {
  id: NeedStatusId;
  label: string;
}

export interface MenuItemDef {
  id: string;
  title: string;
  desc?: string;
}

export interface MenuCategoryDef {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
  sensitive?: boolean;
  items: MenuItemDef[];
}

export interface CustomMenuItem {
  id: string;
  title: string;
}

export interface RelationshipMenuBundle {
  storageKey: string;
  statuses: NeedStatusOption[];
  categories: MenuCategoryDef[];
  exportThemes: Record<string, [string, string]>;
  copy: {
    heroEmTitlePrefix: string;
    heroEmTitleEm: string;
    heroLead: string;
    heroNotes: { title: string; desc: string }[];
    guideAria: string;
    guideTitle: string;
    guideDesc: string;
    legendTitle: string;
    legendItems: { id: NeedStatusId; title: string; subtitle: string }[];
    selectedProgressPrefix: string;
    exportButton: string;
    exportGeneratingPrefix: string;
    resetButton: string;
    profileLabel: string;
    profilePlaceholder: string;
    customSectionTitle: string;
    customSectionSubtitle: string;
    customInputPlaceholder: string;
    customInputLabel: string;
    customEmptyText: string;
    customAddButton: string;
    customModuleTitle: string;
    customModuleSubtitle: string;
    collapseOpenLabel: string;
    collapseClosedLabel: string;
    countUnit: string;
    choiceGroupSuffix: string;
    deleteLabel: string;
    deleteAriaPrefix: string;
    emptyCustomToast: string;
    addedCustomToast: string;
    resetConfirm: string;
    resetDoneToast: string;
    noFilledToast: string;
    exportSuccessToastTemplate: string; // {count}
    exportFailedToast: string;
    canvasHeaderTag: string;
    canvasUnnamedOwner: string;
    canvasFilledCountTemplate: string; // {count}
    canvasFooterNote: string;
    canvasBrand: string;
    localeTag: 'zh-Hans' | 'zh-Hant';
  };
}

export const MENU_EXPORT_THEMES: Record<string, [string, string]> = {
  relationship: ['#2f6f73', '#568f8b'],
  emotion: ['#94546a', '#be7b8f'],
  communication: ['#4d6480', '#708aa8'],
  time: ['#8b6b37', '#b08d57'],
  social: ['#687052', '#8d9871'],
  autonomy: ['#665b86', '#8d80aa'],
  practical: ['#5a6f73', '#81969a'],
  intimacy: ['#8c5360', '#b57a84'],
  custom: ['#2f6f73', '#7c6db0'],
};

const BASE_COPY: RelationshipMenuBundle['copy'] = {
  heroEmTitlePrefix: '关系',
  heroEmTitleEm: '需求菜单',
  heroLead:
    '把“你应该懂我”拆成具体、可以讨论的期待与边界。这里没有标准答案，也不要求关系走向恋爱、同居、婚姻或性关系。',
  heroNotes: [
    {
      title: '建议浏览器打开',
      desc: '建议在手机或电脑的浏览器中打开；部分应用内置浏览器可能无法保存图片。',
    },
    {
      title: '离开页面即清除',
      desc: '内容不上传服务器。刷新后文字和选项仍在；返回主页或关闭页面后清除。',
    },
    {
      title: '先独立再交换',
      desc: '可以先各自填写，再交换菜单，比较共同点与差异，并讨论边界。',
    },
  ],
  guideAria: '使用说明',
  guideTitle: '这不是匹配测试',
  guideDesc:
    '四种选择不分高低。“目前不接受”是个人边界，不是对某种生活方式的评价。涉及安全、同意或身体自主时，任何一方的拒绝都应得到尊重，不应以协商为名越过。',
  legendTitle: '四种选择',
  legendItems: [
    { id: 'need', title: '核心需求', subtitle: '缺少会明显影响关系' },
    { id: 'prefer', title: '偏好期待', subtitle: '有会更好，但非必要' },
    { id: 'discuss', title: '可以商量', subtitle: '取决于方式和情境' },
    { id: 'limit', title: '目前不接受', subtitle: '现在的边界或禁区' },
  ],
  selectedProgressPrefix: '已选择',
  exportButton: '导出已填写模块的图片',
  exportGeneratingPrefix: '正在生成',
  resetButton: '清空选择',
  profileLabel: '这份菜单属于',
  profilePlaceholder: '可填写昵称或关系中的视角，例如：小林 / 我的视角',
  customSectionTitle: '你们自己的议题',
  customSectionSubtitle: '关系没有统一模板。这里可以补充尚未列出的期待、安排与边界。',
  customInputPlaceholder: '例如：是否一起养宠物',
  customInputLabel: '自定义议题',
  customEmptyText: '还没有自定义议题。可以添加只有你们才会遇到的安排、边界或期待。',
  customAddButton: '添加议题',
  customModuleTitle: '你们自己的议题',
  customModuleSubtitle: '自定义期待 · 安排 · 边界',
  collapseOpenLabel: '收起',
  collapseClosedLabel: '展开',
  countUnit: '项',
  choiceGroupSuffix: '的选择',
  deleteLabel: '删除',
  deleteAriaPrefix: '删除自定义议题：',
  emptyCustomToast: '请先写下议题',
  addedCustomToast: '已添加自定义议题',
  resetConfirm: '确定清空所有选择、昵称和自定义议题吗？此操作无法撤销。',
  resetDoneToast: '已清空这份菜单',
  noFilledToast: '请先填写至少一个条目',
  exportSuccessToastTemplate: '已导出 {count} 张模块图片',
  exportFailedToast: '图片导出失败，请稍后重试',
  canvasHeaderTag: '关系需求菜单',
  canvasUnnamedOwner: '未命名视角',
  canvasFilledCountTemplate: '已填写 {count} 项',
  canvasFooterNote: '图中只列出本模块已填写的条目。需求会随阶段、对象与情境而改变。',
  canvasBrand: 'PrismSelf · 关系对话工具',
  localeTag: 'zh-Hans',
};

export function getLocalizedMenuBundle(locale: Locale): RelationshipMenuBundle {
  const baseStatuses = rawMenuData.statuses as NeedStatusOption[];
  const baseCategories = rawMenuData.categories as MenuCategoryDef[];

  if (locale === 'zh-Hans') {
    return {
      storageKey: 'prismself.relationship-needs-menu.v1',
      statuses: baseStatuses,
      categories: baseCategories,
      exportThemes: MENU_EXPORT_THEMES,
      copy: BASE_COPY,
    };
  }

  return {
    storageKey: 'prismself.relationship-needs-menu.v1',
    statuses: baseStatuses.map((s) => ({ ...s, label: localizeText(s.label, locale) })),
    categories: baseCategories.map((c) => ({
      ...c,
      title: localizeText(c.title, locale),
      subtitle: localizeText(c.subtitle, locale),
      items: c.items.map((item) => ({
        ...item,
        title: localizeText(item.title, locale),
        desc: item.desc ? localizeText(item.desc, locale) : undefined,
      })),
    })),
    exportThemes: MENU_EXPORT_THEMES,
    copy: {
      ...deepLocalize(BASE_COPY, locale),
      localeTag: 'zh-Hant',
    },
  };
}
