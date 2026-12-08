import { convertHtmlToTraditional, localizeText } from '@/i18n/opencc';
import type { Locale } from '@/i18n/types';
import type { BingoBoardCopy, BingoDefinition } from '../types';
import { ARO_ACE_BINGO } from './aro-ace-spectrum';
import { GENDER_BINGO } from './gender-spectrum';
import { NEURODIVERSITY_BINGO } from './neurodiversity';

export const BINGO_DEFINITIONS: Record<string, BingoDefinition> = {
  [ARO_ACE_BINGO.slug]: ARO_ACE_BINGO,
  [GENDER_BINGO.slug]: GENDER_BINGO,
  [NEURODIVERSITY_BINGO.slug]: NEURODIVERSITY_BINGO,
};

export function getLocalizedBingo(
  slug: string,
  locale: Locale,
): { definition: BingoDefinition; copy: BingoBoardCopy } | undefined {
  const base = BINGO_DEFINITIONS[slug];
  if (!base) return undefined;

  const t = (text: string) => localizeText(text, locale);
  const tHtml = (html: string) => (locale === 'zh-Hant' ? convertHtmlToTraditional(html) : html);

  const localizedItems: Record<string, string[]> = {};
  for (const [secId, list] of Object.entries(base.items)) {
    localizedItems[secId] = list.map((item) => t(item));
  }

  const definition: BingoDefinition = {
    ...base,
    titleHtml: tHtml(base.titleHtml),
    subtitle: t(base.subtitle),
    tipHtml: tHtml(base.tipHtml),
    legendLabels: base.legendLabels.map((item) => ({
      dotClass: item.dotClass,
      label: t(item.label),
    })),
    sections: base.sections.map((sec) => ({
      ...sec,
      title: t(sec.title),
      subtitle: t(sec.subtitle),
    })),
    items: localizedItems,
    footerTitle: t(base.footerTitle),
    footerItems: base.footerItems.map((line) => t(line)),
  };

  const copy: BingoBoardCopy = {
    resetButton: t('↺ 重置全部刻度'),
    resetConfirm: t('确定把全部格子归零吗？此操作无法撤销。'),
    exportButton: t('导出结果图片'),
    exportingButton: t('正在生成图片…'),
    exportFailed: t('导出图片失败，请稍后重试。'),
    sectionStatLabel: t('板块共鸣'),
    currentResonancePrefix: t('当前共鸣'),
  };

  return { definition, copy };
}
