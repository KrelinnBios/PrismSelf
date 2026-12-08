import type { ScaleComputedResult } from '../types';
import { createResultDimensionHeaderHtml, renderReflectionActionsHtml, renderResultSummaryHtml } from './shared';

export interface PersonalityDimension {
  key: string;
  name: string;
  shortName?: string;
  interpretations: Record<'high' | 'mid' | 'low', string>;
  reflection: string;
}

export interface PersonalityFacet {
  key: string;
  name: string;
  dimension: string;
  observe: string;
}

export interface PersonalityQuestion {
  id: number;
  facet: string;
  dimension?: string;
  section: number;
  positive: boolean;
}

export interface PersonalitySectionMeta {
  title: string;
  description: string;
}

export interface PersonalityConfig {
  reportTitle: string;
  fileBaseName: string;
  classPrefix: string;
  interstitialFacetKey?: string;
  interstitialNote?: string;
  sectionResultTitle?: string;
  dimensions: PersonalityDimension[];
  facets: Record<string, PersonalityFacet>;
  facetInterpretations: Record<string, Record<'high' | 'mid' | 'low', string>>;
  dimensionPatterns: Record<string, { help: string; watch: string }>;
  sections: PersonalitySectionMeta[];
  questions: PersonalityQuestion[];
  pairInterpretations?: Record<string, string>;
}

export interface PersonalityUiStrings {
  levels: {
    veryHigh: string;
    high: string;
    mid: string;
    low: string;
    veryLow: string;
  };
  radarDatasetLabel: string;
  balancedProfileTitle: string;
  diffProfileSuffix: string;
  highestDimLabel: string;
  secondDimLabel: string;
  lowestDimLabel: string;
  rangeLabel: string;
  pointUnit: string;
  leadTemplate: string; // uses {top}, {second}, {lowest}
  profileCardHeading: string;
  profileOrderLabel: string;
  profileOrderText: string;
  profileBoundaryLabel: string;
  profileBoundaryText: string; // uses {profileType}
  profileScoreBoundaryLabel: string;
  profileScoreBoundaryText: string;
  mainHeading: string;
  pairFallback: string; // uses {first}, {second}
  pairLimitLabel: string;
  pairLimitText: string;
  deepHeading: string;
  currentReadingLabel: string;
  helpLabel: string;
  watchLabel: string;
  facetsSubheadingSuffix: string; // uses {count}
  calibrateLabel: string;
  furtherObserveLabel: string;
  independentNoteLabel: string;
  contextHeadingDefault: string; // uses {count}
  contextNote: string;
  contextHighlightLabel: string;
  contextLimitedNote: string;
  reflectionHeading: string;
  suggestions: {
    highFacetTitle: string;
    highFacetText: string; // {name}
    lowFacetTitle: string;
    lowFacetText: string; // {name}
    contextVarTitle: string;
    contextVarText: string; // {name}, {diff}
    distressTitle: string;
    distressText: string;
    retestTitle: string;
    retestText: string;
  };
}

export const PERSONALITY_DEFAULT_UI: PersonalityUiStrings = {
  levels: {
    veryHigh: '很突出',
    high: '较突出',
    mid: '中等',
    low: '较收敛',
    veryLow: '很收敛',
  },
  radarDatasetLabel: '人格倾向得分',
  balancedProfileTitle: '相对均衡的多维轮廓',
  diffProfileSuffix: '较突出的差异化轮廓',
  highestDimLabel: '最高维度',
  secondDimLabel: '次高维度',
  lowestDimLabel: '最低维度',
  rangeLabel: '维度极差',
  pointUnit: '分',
  leadTemplate:
    '您的总体轮廓以<strong>{top}</strong>为相对突出方向，<strong>{second}</strong>次之；{lowest}相对收敛。各维度的高低仅描述本次作答中的倾向强弱，不代表人格优劣、能力高低或固定类型。',
  profileCardHeading: '当前画像与阅读边界',
  profileOrderLabel: '建议顺序：',
  profileOrderText: '先看总体维度，再看各子面向，最后用生活情境检查这些倾向何时稳定、何时变化。',
  profileBoundaryLabel: '结果边界：',
  profileBoundaryText:
    '“{profileType}”只是本次作答的阅读提示，不是固定人格类型；近期压力、角色要求、安全感和精力都可能改变具体表现。',
  profileScoreBoundaryLabel: '分数边界：',
  profileScoreBoundaryText:
    '本页计算本站自编题目的平均分，没有针对本页的信效度验证、常模、百分位或诊断阈值。“突出／收敛”等分档为本站阅读提示，不能用于招聘或临床判断；同分时的显示顺序没有心理意义。',
  mainHeading: '两个相对高分维度的观察提示',
  pairFallback:
    '这两个维度同时较突出时，您可能会一边运用“{first}”相关倾向，一边用“{second}”相关倾向校准行动。它们如何配合，仍要结合具体子面向与场景理解。',
  pairLimitLabel: '组合解释的限制：',
  pairLimitText:
    '以下组合文字是预设的观察提示；均分不能证明两个维度存在相互作用。具体表现仍需结合各子面向、角色与处境。可以回想一次两种倾向彼此支持的场景，也回想一次它们发生拉扯的场景。',
  deepHeading: '维度与子面向深度解读',
  currentReadingLabel: '当前解读：',
  helpLabel: '在合适情境中可能表现为：',
  watchLabel: '使用过度或情境不合时：',
  facetsSubheadingSuffix: ' 个子面向逐项解读',
  calibrateLabel: '校准提醒：',
  furtherObserveLabel: '进一步观察：',
  independentNoteLabel: '独立计分说明：',
  contextHeadingDefault: '{count} 个作答组的校准线索',
  contextNote:
    '同一种人格倾向可能随角色、熟悉度、压力与安全感改变。下面呈现各组的相对重心，不替代总体维度分数。',
  contextHighlightLabel: '本组相对突出：',
  contextLimitedNote: '本组题量有限，只用于回想场景差异，不作为独立分量表。',
  reflectionHeading: '深度反思与行动建议',
  suggestions: {
    highFacetTitle: '回看相对突出的子面向',
    highFacetText: '记录“{name}”最近一次帮助您的场景，也记录一次它使用过度、反而增加成本的场景。',
    lowFacetTitle: '重新理解相对收敛的子面向',
    lowFacetText: '“{name}”较低可能反映偏好、精力分配或环境限制，不需要立刻把它理解成缺点。',
    contextVarTitle: '观察情境波动',
    contextVarText:
      '“{name}”在各题组中的分差约为 {diff} 分。各组题目不同，这不能证明情境波动；可结合实际经历自行核对。',
    distressTitle: '区分偏好与困扰',
    distressText:
      '如果某种模式带来困扰，或您希望获得帮助，都可以按需要寻找专业或社会支持，不必等到影响严重。',
    retestTitle: '在合适时机重测',
    retestText: '若近期处在高压、失眠或重大变化中，可在更稳定阶段重新作答，比较模式而不是追求固定分数。',
  },
};

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function scoreLevel(score: number, ui: PersonalityUiStrings): string {
  if (score >= 4.2) return ui.levels.veryHigh;
  if (score >= 3.6) return ui.levels.high;
  if (score >= 2.9) return ui.levels.mid;
  if (score >= 2.3) return ui.levels.low;
  return ui.levels.veryLow;
}

function scoreBand(score: number): 'high' | 'mid' | 'low' {
  if (score >= 3.75) return 'high';
  if (score <= 2.75) return 'low';
  return 'mid';
}

function stablePairKey(first: string, second: string): string {
  return [first, second].sort().join('_');
}

export function computePersonalityScaleResult(
  answers: Record<string, string>,
  config: PersonalityConfig,
  ui: PersonalityUiStrings = PERSONALITY_DEFAULT_UI,
): ScaleComputedResult {
  const { dimensions, facets, facetInterpretations, sections, questions } = config;
  const classPrefix = config.classPrefix || 'trait';
  const interstitialFacetKey = config.interstitialFacetKey || '';
  const interstitialFacet = interstitialFacetKey ? facets[interstitialFacetKey] : null;
  const dimensionOrder = dimensions.map((d) => d.key);
  const facetKeysByDimension = Object.fromEntries(
    dimensions.map((d) => [
      d.key,
      Object.values(facets)
        .filter((f) => f.dimension === d.key)
        .map((f) => f.key),
    ]),
  );

  const dimensionValues = Object.fromEntries(dimensionOrder.map((k) => [k, [] as number[]]));
  const facetValues = Object.fromEntries(Object.keys(facets).map((k) => [k, [] as number[]]));
  const contextValues: Record<number, Record<string, number[]>> = {};
  sections.forEach((_, index) => {
    contextValues[index + 1] = Object.fromEntries(dimensionOrder.map((k) => [k, [] as number[]]));
  });

  questions.forEach((question) => {
    const raw = Number(answers[`q${question.id}`]);
    const oriented = question.positive ? raw : 6 - raw;
    facetValues[question.facet].push(oriented);
    if (question.dimension) {
      dimensionValues[question.dimension].push(oriented);
      contextValues[question.section][question.dimension].push(oriented);
    }
  });

  const dimensionScores = Object.fromEntries(
    dimensionOrder.map((k) => [k, average(dimensionValues[k])]),
  );
  const facetScores = Object.fromEntries(
    Object.keys(facets).map((k) => [k, average(facetValues[k])]),
  );
  const contextScores = Object.fromEntries(
    sections.map((_, index) => [
      index + 1,
      Object.fromEntries(
        dimensionOrder.map((k) => [
          k,
          contextValues[index + 1][k].length ? average(contextValues[index + 1][k]) : null,
        ]),
      ),
    ]),
  );

  const ordered = [...dimensions].sort(
    (a, b) => dimensionScores[b.key] - dimensionScores[a.key],
  );
  const top = ordered[0];
  const second = ordered[1];
  const lowest = ordered[ordered.length - 1];
  const range = dimensionScores[top.key] - dimensionScores[lowest.key];
  const profileType =
    range < 0.55 ? ui.balancedProfileTitle : `${top.name}${ui.diffProfileSuffix}`;
  const independentFacetNote = interstitialFacet
    ? ` ${config.interstitialNote || `${interstitialFacet.name}作为独立面向另行呈现，不纳入维度平均分与雷达图。`}`
    : '';

  // Note: preserves exact heading tag/metrics structure from personality-scale-engine.js
  const { scoreSummaryHtml } = renderResultSummaryHtml({
    title: profileType,
    metrics: [
      { label: ui.highestDimLabel, value: `${top.name} ${dimensionScores[top.key].toFixed(1)}／5.0` },
      {
        label: ui.secondDimLabel,
        value: `${second.name} ${dimensionScores[second.key].toFixed(1)}／5.0`,
      },
      {
        label: ui.lowestDimLabel,
        value: `${lowest.name} ${dimensionScores[lowest.key].toFixed(1)}／5.0`,
      },
      { label: ui.rangeLabel, value: `${range.toFixed(1)} ${ui.pointUnit}` },
    ],
  });

  const typeJudgmentHtml = `<p class="result-lead">${ui.leadTemplate
    .replace('{top}', top.name)
    .replace('{second}', second.name)
    .replace('{lowest}', lowest.name)}${independentFacetNote}</p>`;

  const currentProfileHtml = `<div class="insight-card"><h3>${ui.profileCardHeading}</h3>
    <p><strong>${ui.profileOrderLabel}</strong>${ui.profileOrderText}</p>
    <p><strong>${ui.profileBoundaryLabel}</strong>${ui.profileBoundaryText.replace('{profileType}', profileType)}</p>
    <p><strong>${ui.profileScoreBoundaryLabel}</strong>${ui.profileScoreBoundaryText}</p>
    <div class="result-profile-tags">${dimensions
      .map((d) => `<span class="result-profile-tag">${d.name} ${dimensionScores[d.key].toFixed(1)}</span>`)
      .join('')}</div>
  </div>`;

  const pairKey = stablePairKey(top.key, second.key);
  const pairDesc =
    (config.pairInterpretations && config.pairInterpretations[pairKey]) ||
    ui.pairFallback.replace('{first}', top.name).replace('{second}', second.name);

  const mainInterpretationHtml = `<h3>${ui.mainHeading}</h3>
    <div class="insight-card personality-combination-card ${classPrefix}-combination-card">
      <p><strong>${top.name} × ${second.name}：</strong>${pairDesc}</p>
      <p><strong>${ui.pairLimitLabel}</strong>${ui.pairLimitText}</p>
    </div>`;

  const detailCards = dimensions
    .map((dimension, index) => {
      const dimensionScore = dimensionScores[dimension.key];
      const facetCards = facetKeysByDimension[dimension.key]
        .map((key) => {
          const facet = facets[key];
          const facetScore = facetScores[key];
          const interp = facetInterpretations[key]?.[scoreBand(facetScore)] || '';
          return `<div class="personality-facet-detail ${classPrefix}-facet-detail">
            <div class="personality-facet-detail-head ${classPrefix}-facet-detail-head"><strong>${facet.name}</strong><span>${facetScore.toFixed(1)}／5.0 · ${scoreLevel(facetScore, ui)}</span></div>
            <p>${interp}</p>
            <p class="personality-facet-calibration ${classPrefix}-facet-calibration"><strong>${ui.calibrateLabel}</strong>${facet.observe}</p>
          </div>`;
        })
        .join('');
      const pattern = config.dimensionPatterns[dimension.key];
      const dimInterp = dimension.interpretations[scoreBand(dimensionScore)];
      return `<div class="insight-card personality-dimension-detail ${classPrefix}-dimension-detail">
        ${createResultDimensionHeaderHtml({
          index: index + 1,
          title: dimension.name,
          score: dimensionScore,
          max: 5,
          level: scoreLevel(dimensionScore, ui),
        })}
        <p><strong>${ui.currentReadingLabel}</strong>${dimInterp}</p>
        <p><strong>${ui.helpLabel}</strong>${pattern.help}</p>
        <p><strong>${ui.watchLabel}</strong>${pattern.watch}</p>
        <h4>${facetKeysByDimension[dimension.key].length}${ui.facetsSubheadingSuffix}</h4>
        <div class="personality-facet-detail-grid ${classPrefix}-facet-detail-grid">${facetCards}</div>
        <p class="personality-dimension-reflection ${classPrefix}-dimension-reflection"><strong>${ui.furtherObserveLabel}</strong>${dimension.reflection}</p>
      </div>`;
    })
    .join('');

  const interstitialCard = interstitialFacet
    ? `<div class="insight-card personality-dimension-detail ${classPrefix}-dimension-detail">
      ${createResultDimensionHeaderHtml({
        index: dimensions.length + 1,
        title: interstitialFacet.name,
        score: facetScores[interstitialFacetKey],
        max: 5,
        level: scoreLevel(facetScores[interstitialFacetKey], ui),
      })}
      <p><strong>${ui.currentReadingLabel}</strong>${facetInterpretations[interstitialFacetKey]?.[scoreBand(facetScores[interstitialFacetKey])] || ''}</p>
      <p><strong>${ui.independentNoteLabel}</strong>${config.interstitialNote || ''}</p>
      <p class="personality-dimension-reflection ${classPrefix}-dimension-reflection"><strong>${ui.furtherObserveLabel}</strong>${interstitialFacet.observe}</p>
    </div>`
    : '';

  const detailedAnalysisHtml = `<h3>${ui.deepHeading}</h3>${detailCards}${interstitialCard}`;

  const contextCards = sections
    .map((section, index) => {
      const values = dimensions
        .map((d) => ({ ...d, score: contextScores[index + 1][d.key] }))
        .filter((item): item is PersonalityDimension & { score: number } => item.score !== null)
        .sort((a, b) => b.score - a.score);
      return `<div class="personality-context-card ${classPrefix}-context-card"><h4>${section.title}</h4>
        <p>${section.description}</p>
        <p><strong>${ui.contextHighlightLabel}</strong>${values
          .slice(0, 2)
          .map((item) => `${item.name} ${item.score.toFixed(1)}`)
          .join('、')}。</p>
        <p class="result-data-note">${ui.contextLimitedNote}</p>
      </div>`;
    })
    .join('');

  const sectionScoresHtml = `
    <h3>${config.sectionResultTitle || ui.contextHeadingDefault.replace('{count}', String(sections.length))}</h3>
    <p class="result-data-note personality-context-note">${ui.contextNote}</p>
    <div class="personality-context-grid ${classPrefix}-context-grid">${contextCards}</div>`;

  const domainFacetKeys = Object.keys(facets).filter((k) => k !== interstitialFacetKey);
  const orderedFacets = domainFacetKeys.sort((a, b) => facetScores[b] - facetScores[a]);
  const highFacet = facets[orderedFacets[0]];
  const lowFacet = facets[orderedFacets[orderedFacets.length - 1]];
  const contextRanges = Object.fromEntries(
    dimensions.map((d) => {
      const vals = sections
        .map((_, idx) => contextScores[idx + 1][d.key])
        .filter((v): v is number => v !== null);
      return [d.key, Math.max(...vals) - Math.min(...vals)];
    }),
  );
  const mostVariable = [...dimensions].sort(
    (a, b) => contextRanges[b.key] - contextRanges[a.key],
  )[0];

  const suggestionsHtml = renderReflectionActionsHtml(
    [
      {
        title: ui.suggestions.highFacetTitle,
        text: ui.suggestions.highFacetText.replace('{name}', highFacet.name),
      },
      {
        title: ui.suggestions.lowFacetTitle,
        text: ui.suggestions.lowFacetText.replace('{name}', lowFacet.name),
      },
      {
        title: ui.suggestions.contextVarTitle,
        text: ui.suggestions.contextVarText
          .replace('{name}', mostVariable.name)
          .replace('{diff}', contextRanges[mostVariable.key].toFixed(1)),
      },
      {
        title: ui.suggestions.distressTitle,
        text: ui.suggestions.distressText,
      },
      {
        title: ui.suggestions.retestTitle,
        text: ui.suggestions.retestText,
      },
    ],
    ui.reflectionHeading,
  );

  return {
    scoreSummaryHtml,
    typeJudgmentHtml,
    currentProfileHtml,
    mainInterpretationHtml,
    detailedAnalysisHtml,
    sectionScoresHtml,
    suggestionsHtml,
    radar: {
      labels: dimensions.map((d) => d.shortName || d.name),
      values: dimensions.map((d) => Number(dimensionScores[d.key].toFixed(1))),
      datasetLabel: ui.radarDatasetLabel,
      max: 5,
    },
  };
}
