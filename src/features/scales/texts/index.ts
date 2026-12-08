import fs from 'node:fs';
import path from 'node:path';
import {
  FEMINIST_DEFAULT_LABELS,
  FEMINIST_HISTORY_LOC,
  FEMINIST_LOW_REC,
  FEMINIST_LOW_WHY,
  FEMINIST_PRIMARY_READING,
  FEMINIST_TENSIONS_ON_TOP,
  GENDER_DEFAULT_UI,
  NEURODIVERSITY_DEFAULT_UI,
  PERSONALITY_DEFAULT_UI,
  PHILOSOPHICAL_DEFAULT_LABELS,
  PHILOSOPHICAL_LOW_REC,
  PHILOSOPHICAL_LOW_WHY,
  SEXUAL_ORIENTATION_DEFAULT_UI,
  SEXUAL_PREFERENCE_DEFAULT_UI,
  type FeministConfig,
  type GenderConfig,
  type NeurodiversityConfig,
  type PersonalityConfig,
  type PhilosophicalConfig,
  type ScaleEnginePayloads,
  type ScaleSlug,
  type SexualPreferenceConfig,
} from '../engines';
import { convertHtmlToTraditional, deepLocalize, localizeText, toTraditional } from '@/i18n/opencc';
import { localizePath } from '@/i18n/paths';
import type { Locale } from '@/i18n/types';
import { getUiCopy } from '@/i18n/ui';
import type { ScaleDefinition, ScaleRunnerCopy } from '../types';
import bigFiveConfig from './big-five-config.json';
import enginePhrases from './engine-phrases.json';
import feministConfig from './feminist-config.json';
import genderConfig from './gender-exploration-config.json';
import neuroConfig from './neurodiversity-config.json';
import philConfig from './philosophical-config.json';
import sexPrefConfig from './sexual-preference-config.json';

const DEF_DIR = path.join(process.cwd(), 'src', 'features', 'scales', 'definitions');

function rewriteIntroLinks(html: string, locale: Locale): string {
  return html.replace(/href="([^"]+)"/g, (_full, href: string) => {
    if (/^\.\/([A-Za-z0-9-]+)\.html(?:#.*)?$/.test(href)) {
      const m = href.match(/^\.\/([A-Za-z0-9-]+)\.html(#.*)?$/);
      if (m) {
        return `href="${localizePath(`/Scales/${m[1]}`, locale)}${m[2] || ''}"`;
      }
    }
    return `href="${href}"`;
  });
}

function getBasePayload<S extends ScaleSlug>(slug: S): ScaleEnginePayloads[S] {
  const map: ScaleEnginePayloads = {
    'Aromantic-Spectrum-Scale': {},
    'Asexual-Spectrum-Scale': {},
    'Big-Five-Personality-Scale': {
      config: bigFiveConfig as unknown as PersonalityConfig,
      ui: PERSONALITY_DEFAULT_UI,
    },
    'Feminist-Leanings-Scale': {
      config: feministConfig as unknown as FeministConfig,
      tensionsOnTop: FEMINIST_TENSIONS_ON_TOP,
      lowRec: FEMINIST_LOW_REC,
      lowWhy: FEMINIST_LOW_WHY,
      historyLoc: FEMINIST_HISTORY_LOC,
      primaryReading: FEMINIST_PRIMARY_READING,
      percentageLevels: [
        '深度认同',
        '高度认同',
        '较为认同',
        '基本认同',
        '部分认同',
        '略微认同',
        '不太认同',
      ],
      typeLabels: {
        cross: [
          '高度交叉融合型',
          '五个或以上题组达到本站自设的较高分段；这不证明您拒绝单一理论，也不测量运用理论的能力。',
        ],
        multi: [
          '多维兼容型',
          '多个题组达到本站自设的较高分段；是否理解或采纳这些理论，需要结合您自己的阅读与判断。',
        ],
        moderate: [
          '温和折衷型',
          '多个题组处于本站中间或更高分段；这不能说明思想发展阶段，也不能推断作答动机。',
        ],
        focused: [
          '立场鲜明型',
          '本次回答触发了本站这一分类提示；它不能证明立场集中或思想一致，也不能评价政治表达能力。',
        ],
      },
      labels: FEMINIST_DEFAULT_LABELS,
    },
    'Gender-Exploration-Scale': {
      config: {
        dimensions: genderConfig.dimensions,
        totalQuestions: 45,
      } as GenderConfig,
      ui: GENDER_DEFAULT_UI,
    },
    'Neurodiversity-Experience-Scale': {
      config: neuroConfig as unknown as NeurodiversityConfig,
      ui: NEURODIVERSITY_DEFAULT_UI,
    },
    'Philosophical-Leanings-Scale': {
      config: philConfig as unknown as PhilosophicalConfig,
      lowRec: PHILOSOPHICAL_LOW_REC,
      lowWhy: PHILOSOPHICAL_LOW_WHY,
      percentageLevels: [
        '深度认同',
        '高度认同',
        '较为认同',
        '基本认同',
        '部分认同',
        '略微认同',
        '不太认同',
      ],
      typeLabels: {
        cross: [
          '融会贯通型',
          '多个题组达到本站自设的较高分段；“融会贯通”仅为原有分类名称，不证明知识水平或运用理论的能力。',
        ],
        multi: [
          '多维兼容型',
          '多个题组达到本站自设的较高分段；这些分数不能证明不同理论在您的判断中彼此兼容。',
        ],
        moderate: [
          '温和探索型',
          '多个题组处于本站中间或更高分段；分数本身不能说明审慎、开放或对某个流派的完整态度。',
        ],
        focused: [
          '立场鲜明型',
          '本次回答触发了本站这一分类提示；它不能证明立场鲜明、长期稳定或具有单一归属。',
        ],
      },
      labels: PHILOSOPHICAL_DEFAULT_LABELS,
    },
    'Sexual-Orientation-Scale': {
      ui: SEXUAL_ORIENTATION_DEFAULT_UI,
    },
    'Sexual-Preference-Scale': {
      config: sexPrefConfig as unknown as SexualPreferenceConfig,
      ui: SEXUAL_PREFERENCE_DEFAULT_UI,
    },
  };
  return map[slug];
}

export interface LocalizedScaleBundle<S extends ScaleSlug = ScaleSlug> {
  definition: ScaleDefinition;
  enginePayload: ScaleEnginePayloads[S];
  phraseMap?: Record<string, string>;
  runnerCopy: ScaleRunnerCopy;
  radarEmptyText: string;
  supportCopy: {
    title: string;
    summary: string;
    button: string;
  };
}

export function getLocalizedScaleBundle<S extends ScaleSlug>(
  slug: S,
  locale: Locale,
  legacyStorageKeys?: string[],
): LocalizedScaleBundle<S> {
  const rawDef = JSON.parse(
    fs.readFileSync(path.join(DEF_DIR, `${slug}.json`), 'utf8'),
  ) as ScaleDefinition;

  const ui = getUiCopy(locale);
  const t = (text: string) => localizeText(text, locale);
  const tHtml = (html: string) =>
    locale === 'zh-Hant' ? convertHtmlToTraditional(rewriteIntroLinks(html, locale)) : rewriteIntroLinks(html, locale);

  const definition: ScaleDefinition = {
    ...rawDef,
    legacyStorageKeys,
    title: t(rawDef.title),
    introHtml: tHtml(rawDef.introHtml),
    actions: {
      submitLabel: t(rawDef.actions.submitLabel),
      resetLabel: t(rawDef.actions.resetLabel),
      exportLabel: t(rawDef.actions.exportLabel),
    },
    resultTitle: t(rawDef.resultTitle),
    resultEyebrow: t(rawDef.resultEyebrow),
    resultSlots: rawDef.resultSlots.map((slot) => ({
      id: slot.id,
      heading: t(slot.heading),
    })),
    resultDisclaimerHtml: rawDef.resultDisclaimerHtml ? tHtml(rawDef.resultDisclaimerHtml) : '',
    sections: rawDef.sections.map((sec) => ({
      id: sec.id,
      title: t(sec.title),
      subtitleHtml: sec.subtitleHtml ? tHtml(sec.subtitleHtml) : '',
      questions: sec.questions.map((q) => ({
        id: q.id,
        title: t(q.title),
        explanationHtml: q.explanationHtml ? tHtml(q.explanationHtml) : '',
        placeholderLabel: t(q.placeholderLabel),
        options: q.options.map((opt) => ({
          value: opt.value,
          label: t(opt.label),
        })),
      })),
    })),
  };

  const basePayload = getBasePayload(slug);
  const enginePayload = (
    locale === 'zh-Hant' ? deepLocalize(basePayload, locale) : basePayload
  ) as ScaleEnginePayloads[S];

  let phraseMap: Record<string, string> | undefined;
  if (locale === 'zh-Hant') {
    const phrases = (enginePhrases as Record<string, string[]>)[slug] || [];
    phraseMap = {};
    for (const p of phrases) {
      const converted = toTraditional(p);
      if (converted !== p) {
        phraseMap[p] = converted;
      }
    }
  }

  return {
    definition,
    enginePayload,
    phraseMap,
    runnerCopy: {
      progressLabel: t('进度'),
      toggleExpandAria: t('查看题目说明与具体案例'),
      toggleCollapseAria: t('收起题目说明'),
      missingAnswersError: t('请先完成所有题目后再查看结果。'),
      resetConfirm: t('确定要重置所有选项并清空报告吗？重置也会清除当前标签页暂存的进度。'),
      exportingLabel: t('正在生成图片…'),
      exportFailed: t('图片生成失败，请稍后重试。'),
      exportFileSuffix: t('自评结果'),
      radarAriaLabel: t('评估维度雷达图'),
      resultFooterNote: t('所有作答与计算均在本地完成，不会上传任何回答数据。'),
    },
    radarEmptyText: t('有效维度不足，暂不绘制雷达图。请优先阅读各维度的有效回答数量。'),
    supportCopy: {
      title: ui.supportTitle,
      summary: ui.supportSummary,
      button: ui.supportButton,
    },
  };
}
