import type { ScaleComputedResult } from '../types';
import { computeAromanticResult } from './aromantic-spectrum';
import { computeAsexualResult } from './asexual-spectrum';
import {
  computeFeministResult,
  FEMINIST_DEFAULT_LABELS,
  FEMINIST_HISTORY_LOC,
  FEMINIST_LOW_REC,
  FEMINIST_LOW_WHY,
  FEMINIST_PRIMARY_READING,
  FEMINIST_TENSIONS_ON_TOP,
  type FeministConfig,
  type FeministUiBundle,
} from './feminist-leanings';
import {
  computeGenderExplorationResult,
  GENDER_DEFAULT_UI,
  type GenderConfig,
  type GenderUiStrings,
} from './gender-exploration';
import {
  computeNeurodiversityResult,
  NEURODIVERSITY_DEFAULT_UI,
  type NeurodiversityConfig,
  type NeurodiversityUiStrings,
} from './neurodiversity-experience';
import {
  computePersonalityScaleResult,
  PERSONALITY_DEFAULT_UI,
  type PersonalityConfig,
  type PersonalityUiStrings,
} from './personality-engine';
import {
  computePhilosophicalResult,
  PHILOSOPHICAL_DEFAULT_LABELS,
  PHILOSOPHICAL_LOW_REC,
  PHILOSOPHICAL_LOW_WHY,
  type PhilosophicalConfig,
  type PhilosophicalUiBundle,
} from './philosophical-leanings';
import {
  computeSexualOrientationResult,
  SEXUAL_ORIENTATION_DEFAULT_UI,
  type SexualOrientationUiStrings,
} from './sexual-orientation';
import {
  computeSexualPreferenceResult,
  SEXUAL_PREFERENCE_DEFAULT_UI,
  type SexualPreferenceConfig,
  type SexualPreferenceUiStrings,
} from './sexual-preference';
import { enhanceResultTablesHtml } from './shared';

export type ScaleEnginePayloads = {
  'Aromantic-Spectrum-Scale': Record<string, never>;
  'Asexual-Spectrum-Scale': Record<string, never>;
  'Big-Five-Personality-Scale': { config: PersonalityConfig; ui: PersonalityUiStrings };
  'Feminist-Leanings-Scale': FeministUiBundle;
  'Gender-Exploration-Scale': { config: GenderConfig; ui: GenderUiStrings };
  'Neurodiversity-Experience-Scale': {
    config: NeurodiversityConfig;
    ui: NeurodiversityUiStrings;
  };
  'Philosophical-Leanings-Scale': PhilosophicalUiBundle;
  'Sexual-Orientation-Scale': { ui: SexualOrientationUiStrings };
  'Sexual-Preference-Scale': { config: SexualPreferenceConfig; ui: SexualPreferenceUiStrings };
};

export type ScaleSlug = keyof ScaleEnginePayloads;

export {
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
};

export type { FeministConfig, GenderConfig, NeurodiversityConfig, PersonalityConfig, PhilosophicalConfig, SexualPreferenceConfig };

function applyPhraseMapToText(text: string, phraseMap: Record<string, string>, sortedKeys: string[]): string {
  let out = text;
  for (const key of sortedKeys) {
    if (out.includes(key)) {
      out = out.split(key).join(phraseMap[key]);
    }
  }
  return out;
}

export function applyPhraseMapToHtml(html: string, phraseMap: Record<string, string>): string {
  const keys = Object.keys(phraseMap);
  if (!html || keys.length === 0) return html;
  const sortedKeys = [...keys].sort((a, b) => b.length - a.length);
  return html
    .split(/(<[^>]+>)/g)
    .map((part) => (part.startsWith('<') ? part : applyPhraseMapToText(part, phraseMap, sortedKeys)))
    .join('');
}

function finalizeResult(
  result: ScaleComputedResult,
  phraseMap?: Record<string, string>,
): ScaleComputedResult {
  const enhancedSections = enhanceResultTablesHtml(result.sectionScoresHtml);
  if (!phraseMap || Object.keys(phraseMap).length === 0) {
    return { ...result, sectionScoresHtml: enhancedSections };
  }
  const sortedKeys = Object.keys(phraseMap).sort((a, b) => b.length - a.length);
  const trHtml = (val?: string) => (val ? applyPhraseMapToHtml(val, phraseMap) : val);
  const trText = (val: string) => applyPhraseMapToText(val, phraseMap, sortedKeys);

  return {
    scoreSummaryHtml: trHtml(result.scoreSummaryHtml) || '',
    typeJudgmentHtml: trHtml(result.typeJudgmentHtml) || '',
    currentProfileHtml: trHtml(result.currentProfileHtml),
    mainInterpretationHtml: trHtml(result.mainInterpretationHtml) || '',
    detailedAnalysisHtml: trHtml(result.detailedAnalysisHtml),
    sectionScoresHtml: applyPhraseMapToHtml(enhancedSections, phraseMap),
    suggestionsHtml: trHtml(result.suggestionsHtml) || '',
    radar: result.radar
      ? {
          ...result.radar,
          labels: result.radar.labels.map(trText),
          datasetLabel: trText(result.radar.datasetLabel),
        }
      : null,
  };
}

export function computeScaleResult<S extends ScaleSlug>(
  slug: S,
  answers: Record<string, string>,
  payload: ScaleEnginePayloads[S],
  phraseMap?: Record<string, string>,
): ScaleComputedResult {
  let raw: ScaleComputedResult;
  switch (slug) {
    case 'Aromantic-Spectrum-Scale':
      raw = computeAromanticResult(answers);
      break;
    case 'Asexual-Spectrum-Scale':
      raw = computeAsexualResult(answers);
      break;
    case 'Big-Five-Personality-Scale': {
      const p = payload as ScaleEnginePayloads['Big-Five-Personality-Scale'];
      raw = computePersonalityScaleResult(answers, p.config, p.ui);
      break;
    }
    case 'Feminist-Leanings-Scale': {
      const p = payload as ScaleEnginePayloads['Feminist-Leanings-Scale'];
      raw = computeFeministResult(answers, p);
      break;
    }
    case 'Gender-Exploration-Scale': {
      const p = payload as ScaleEnginePayloads['Gender-Exploration-Scale'];
      raw = computeGenderExplorationResult(answers, p.config, p.ui);
      break;
    }
    case 'Neurodiversity-Experience-Scale': {
      const p = payload as ScaleEnginePayloads['Neurodiversity-Experience-Scale'];
      raw = computeNeurodiversityResult(answers, p.config, p.ui);
      break;
    }
    case 'Philosophical-Leanings-Scale': {
      const p = payload as ScaleEnginePayloads['Philosophical-Leanings-Scale'];
      raw = computePhilosophicalResult(answers, p);
      break;
    }
    case 'Sexual-Orientation-Scale': {
      const p = payload as ScaleEnginePayloads['Sexual-Orientation-Scale'];
      raw = computeSexualOrientationResult(answers, p.ui);
      break;
    }
    case 'Sexual-Preference-Scale': {
      const p = payload as ScaleEnginePayloads['Sexual-Preference-Scale'];
      raw = computeSexualPreferenceResult(answers, p.config, p.ui);
      break;
    }
    default:
      throw new Error(`Unknown scale slug: ${String(slug)}`);
  }
  return finalizeResult(raw, phraseMap);
}
