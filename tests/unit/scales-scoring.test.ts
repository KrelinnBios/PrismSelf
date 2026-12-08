// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import baseline from '../fixtures/scale-scoring-baseline.json';
import {
  computeScaleResult,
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
} from '@/features/scales/engines';
import bigFiveConfig from '@/features/scales/texts/big-five-config.json';
import feministConfig from '@/features/scales/texts/feminist-config.json';
import genderConfig from '@/features/scales/texts/gender-exploration-config.json';
import neuroConfig from '@/features/scales/texts/neurodiversity-config.json';
import philConfig from '@/features/scales/texts/philosophical-config.json';
import sexPrefConfig from '@/features/scales/texts/sexual-preference-config.json';

function cleanText(text: string | null | undefined): string {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getPayload<S extends ScaleSlug>(slug: S): ScaleEnginePayloads[S] {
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
      percentageLevels: ['深度认同', '高度认同', '较为认同', '基本认同', '部分认同', '略微认同', '不太认同'],
      typeLabels: {
        cross: ['高度交叉融合型', '五个或以上题组达到本站自设的较高分段；这不证明您拒绝单一理论，也不测量运用理论的能力。'],
        multi: ['多维兼容型', '多个题组达到本站自设的较高分段；是否理解或采纳这些理论，需要结合您自己的阅读与判断。'],
        moderate: ['温和折衷型', '多个题组处于本站中间或更高分段；这不能说明思想发展阶段，也不能推断作答动机。'],
        focused: ['立场鲜明型', '本次回答触发了本站这一分类提示；它不能证明立场集中或思想一致，也不能评价政治表达能力。'],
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
      percentageLevels: ['深度认同', '高度认同', '较为认同', '基本认同', '部分认同', '略微认同', '不太认同'],
      typeLabels: {
        cross: ['融会贯通型', '多个题组达到本站自设的较高分段；“融会贯通”仅为原有分类名称，不证明知识水平或运用理论的能力。'],
        multi: ['多维兼容型', '多个题组达到本站自设的较高分段；这些分数不能证明不同理论在您的判断中彼此兼容。'],
        moderate: ['温和探索型', '多个题组处于本站中间或更高分段；分数本身不能说明审慎、开放或对某个流派的完整态度。'],
        focused: ['立场鲜明型', '本次回答触发了本站这一分类提示；它不能证明立场鲜明、长期稳定或具有单一归属。'],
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

function parseRenderedDom(computed: ReturnType<typeof computeScaleResult>) {
  const doc = document.createElement('div');
  doc.innerHTML = `
    <div id="scoreSummary">${computed.scoreSummaryHtml}</div>
    <div id="typeJudgment">${computed.typeJudgmentHtml}</div>
    <div id="currentProfileAnalysis">${computed.currentProfileHtml || ''}</div>
    <div id="mainInterpretation">${computed.mainInterpretationHtml}</div>
    <div id="detailedAnalysis">${computed.detailedAnalysisHtml || ''}</div>
    <div id="sectionScores">${computed.sectionScoresHtml}</div>
    <div id="personalizedSuggestions">${computed.suggestionsHtml}</div>
  `;
  const summaryEl = doc.querySelector('#scoreSummary');
  const summaryTitle = cleanText(
    summaryEl?.querySelector('h2, h3, .result-primary-title')?.textContent,
  );
  const metrics = [...(summaryEl?.querySelectorAll('.summary-metric') || [])].map(
    (m) => ({
      label: cleanText(m.querySelector('span')?.textContent),
      value: cleanText(m.querySelector('strong')?.textContent),
    }),
  );
  const lead = cleanText(doc.querySelector('#typeJudgment')?.textContent);
  const tableRows = [...doc.querySelectorAll('table tbody tr')].map((tr) =>
    [...tr.children].map((td) => cleanText(td.textContent)),
  );
  const dimensionHeaders = [...doc.querySelectorAll('.result-dimension-header')].map((h) => ({
    title: cleanText(h.querySelector('.result-dimension-title')?.textContent),
    metrics: [...h.querySelectorAll('.result-dimension-metric')].map((m) => cleanText(m.textContent)),
  }));

  return {
    summaryTitle,
    metrics,
    lead,
    radar: computed.radar ? { labels: computed.radar.labels, values: computed.radar.values, datasetLabel: computed.radar.datasetLabel, max: computed.radar.max } : null,
    tableRows,
    dimensionHeaders,
  };
}

describe('Scale scoring engines match pre-migration baseline with 0 diff', () => {
  const entries = Object.entries(baseline.scales) as Array<[ScaleSlug, (typeof baseline.scales)[ScaleSlug]]>;

  for (const [slug, scaleBaseline] of entries) {
    describe(slug, () => {
      const payload = getPayload(slug);
      const scenarios = Object.entries(scaleBaseline.scenarios);

      for (const [scenarioName, expected] of scenarios) {
        it(`matches scenario "${scenarioName}"`, () => {
          const computed = computeScaleResult(slug, expected.answers, payload);
          const actual = parseRenderedDom(computed);

          expect(actual.summaryTitle).toBe(expected.summaryTitle);
          expect(actual.metrics).toEqual(expected.metrics);
          expect(actual.lead).toBe(expected.lead);
          expect(actual.radar).toEqual(expected.radar);
          expect(actual.tableRows).toEqual(expected.tableRows);
          expect(actual.dimensionHeaders).toEqual(expected.dimensionHeaders);
        });
      }
    });
  }
});
