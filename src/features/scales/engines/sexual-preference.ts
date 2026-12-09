import type { ScaleComputedResult } from '../types';
import { createResultDimensionHeaderHtml, renderReflectionActionsHtml, renderResultSummaryHtml, enhanceResultTablesHtml } from './shared';

export interface SexualPreferenceDimension {
  id: string;
  group: string;
  title: string;
  shortTitle: string;
  description: string;
  interpretation: string;
  reflection: string;
  suggestions: string[];
  questions: unknown[];
}

export interface SexualPreferenceConfig {
  dimensions: SexualPreferenceDimension[];
  pairInterpretations: Record<string, string>;
}

export interface SexualPreferenceUiStrings {
  levels: {
    low: { label: string; text: string };
    contextual: { label: string; text: string };
    clear: { label: string; text: string };
    core: { label: string; text: string };
  };
  patterns: {
    lowOverall: { label: string; text: string };
    multiOpen: { label: string; text: string };
    multiCombo: { label: string; text: string };
    focused: { label: string; text: string };
    contextual: { label: string; text: string };
  };
  tripleTopSuffix: string; // {a}, {b}, {c}
  pairTopSuffix: string; // {a}, {b}
  highestLabel: string;
  secondLabel: string;
  lowestLabel: string;
  meanLabel: string;
  radarDatasetLabel: string;
  leadLow: string;
  leadDefault: string; // {first}, {second}
  pairSameGroupFallback: string; // {first}, {second}
  pairDiffGroupFallback: string; // {first}, {second}
  profileHeading: string;
  profileFocusLabel: string;
  profileLowLabel: string;
  profileLowNote: string;
  mainHeading: string;
  mainCloseThird: string; // {third}
  mainBoundaryNote: string;
  deepHeading: string;
  cardCurrentLabel: string;
  cardDimLabel: string;
  cardReflectLabel: string;
  cardCommLabel: string;
  tableHeading: string;
  tableHeaders: [string, string, string, string];
  reflectionHeading: string;
  suggestions: {
    s1Title: string;
    s1Text: string; // {top}
    s2Title: string;
    s2Text: string; // {top}, {second}
    s3Title: string;
    s3Text: string; // {low}
    s4Title: string;
    s4Text: string;
    s5Title: string;
    s5Text: string;
  };
}

export const SEXUAL_PREFERENCE_DEFAULT_UI: SexualPreferenceUiStrings = {
  levels: {
    low: {
      label: '当前兴趣较低',
      text: '这项主题目前较少带来幻想、审美或实践兴趣。低分是完整有效的偏好，也不表示您需要改变。',
    },
    contextual: {
      label: '情境性兴趣',
      text: '这项主题在少数幻想、对象、关系或安全条件下可能有一点吸引力，是否成立较依赖具体语境。',
    },
    clear: {
      label: '兴趣较明确',
      text: '这项主题在当前画像中的吸引力较为明确，适合继续区分幻想、讨论和现实意愿的边界。',
    },
    core: {
      label: '当前核心偏好',
      text: '这项主题在当前自评中非常突出，可能反复出现在幻想或理想情境中；高分仍不等于对任何具体行为自动同意。',
    },
  },
  patterns: {
    lowOverall: {
      label: '整体兴趣较低画像',
      text: '十五个维度目前大多兴趣较低。这是一种完整有效的画像，可能反映不感兴趣、缺少相关经验或本量表未覆盖您的兴趣，不能据此推断性取向；结果不表示功能问题。',
    },
    multiOpen: {
      label: '多维开放画像',
      text: '多个维度都有较明确兴趣，说明您的偏好可能较为广泛。广度不等于愿意实践更多项目，逐项边界仍比总体开放度重要。',
    },
    multiCombo: {
      label: '多维组合画像',
      text: '数个维度共同突出，偏好更适合用组合和条件描述，而不是只选一个角色或活动标签。',
    },
    focused: {
      label: '重点清晰画像',
      text: '兴趣主要集中在少数方向，高低层次较清楚。相对低分维度不需要被补足，可以直接作为当前边界或非重点。',
    },
    contextual: {
      label: '情境依赖画像',
      text: '多数分数位于低到中间范围，兴趣可能更依赖对象、信任、审美或关系阶段，也可能只在少数幻想中出现。',
    },
  },
  tripleTopSuffix: '{a}、{b}与{c}并列突出的画像',
  pairTopSuffix: '{a}与{b}较突出的画像',
  highestLabel: '最高维度',
  secondLabel: '次高维度',
  lowestLabel: '最低维度',
  meanLabel: '十五维均值',
  radarDatasetLabel: '当前兴趣',
  leadLow:
    '您目前没有明显突出的量表内偏好。多项低分可能来自不感兴趣、不了解、难以想象或题目不适用；这些情况不能用来推断性取向，也不构成缺失或异常。',
  leadDefault:
    '当前相对突出的方向是<strong>{first}</strong>与<strong>{second}</strong>。这里的“突出”只表示十五维内部的相对位置，不推断性取向、性经验、现实意愿或身份标签。',
  pairSameGroupFallback:
    '{first}与{second}属于相近的偏好区域，可能在同一想象或互动中彼此增强。建议分别记录两者的成立条件，避免因为分数接近就假设它们必须同时出现。',
  pairDiffGroupFallback:
    '{first}与{second}来自不同偏好区域，组合后可能形成较个人化的情境重点。可以用“什么主题 + 什么角色 + 什么安全条件”的方式描述，而不急于寻找一个固定标签。',
  profileHeading: '当前偏好画像',
  profileFocusLabel: '相对突出：',
  profileLowLabel: '相对收敛：',
  profileLowNote: '本站分档未经验证；低分不能区分没兴趣、不了解或不适用，也不等于排斥。',
  mainHeading: '核心偏好组合',
  mainCloseThird:
    '<strong>{third}</strong>与前两项也很接近，但接近的分数不证明这些偏好会共同出现。',
  mainBoundaryNote:
    '组合解读是本站预设的沟通提示，未经验证，不能证明偏好之间存在相互增强关系。它不能替您决定是否实践，也不能被任何人当作同意的证明。',
  deepHeading: '十五维偏好深度分析',
  cardCurrentLabel: '当前倾向',
  cardDimLabel: '维度解读',
  cardReflectLabel: '继续观察',
  cardCommLabel: '沟通提示：',
  tableHeading: '分项得分一览',
  tableHeaders: ['维度', '平均分', '当前描述', '观察范围'],
  reflectionHeading: '深度反思与行动建议',
  suggestions: {
    s1Title: '区分兴趣的不同层次',
    s1Text:
      '把<strong>{top}</strong>分别标成“只限幻想、愿意讨论、可能低强度尝试、已有经验且喜欢、目前不想实践”，不要让一个分数承担多种含义。',
    s2Title: '描述核心偏好组合',
    s2Text:
      '用“{top} + {second} + 成立条件”的句式描述当前组合，再补充对象、信任、场所、强度、时长、停止方式和事后需要。',
    s3Title: '尊重相对较低的维度',
    s3Text:
      '<strong>{low}</strong>目前相对较低，可以直接保留为非重点或边界；低分不是需要通过挑战、说服或训练来提高的目标。',
    s4Title: '分开记录不同体验',
    s4Text:
      '无论是否处于无性恋谱系，都可以分别记录性吸引、身体唤起、幻想兴趣、亲密需求与现实意愿；它们不必同步，也不要求形成固定标签。',
    s5Title: '保留分享与同意边界',
    s5Text:
      '只分享您愿意分享的部分。量表分数不是邀请、承诺或同意；本报告也不测量性取向、性欲水平、身体反应、性功能、风险承受能力或实践技能。',
  },
};

function scoreLevel(score: number, ui: SexualPreferenceUiStrings) {
  if (score < 1.25) return ui.levels.low;
  if (score < 2.5) return ui.levels.contextual;
  if (score < 3.75) return ui.levels.clear;
  return ui.levels.core;
}

export function computeSexualPreferenceResult(
  answers: Record<string, string>,
  config: SexualPreferenceConfig,
  ui: SexualPreferenceUiStrings = SEXUAL_PREFERENCE_DEFAULT_UI,
): ScaleComputedResult {
  const { dimensions, pairInterpretations } = config;
  const scores: Record<string, number> = {};
  let number = 0;

  dimensions.forEach((dimension) => {
    let sum = 0;
    dimension.questions.forEach(() => {
      number += 1;
      sum += Number(answers[`q${number}`]);
    });
    scores[dimension.id] = sum / dimension.questions.length;
  });

  const ranked = dimensions
    .map((dimension) => ({
      ...dimension,
      score: scores[dimension.id],
      level: scoreLevel(scores[dimension.id], ui),
    }))
    .sort((a, b) => b.score - a.score);

  const first = ranked[0];
  const second = ranked[1];
  const third = ranked[2];
  const lowest = ranked[ranked.length - 1];
  const average = ranked.reduce((sum, item) => sum + item.score, 0) / ranked.length;

  const clear = ranked.filter((item) => item.score >= 2.5);
  const core = ranked.filter((item) => item.score >= 3.75);
  const overall = average;
  const spread = ranked[0].score - ranked[ranked.length - 1].score;
  const pattern =
    overall < 1.25
      ? ui.patterns.lowOverall
      : core.length >= 5 || clear.length >= 10
        ? ui.patterns.multiOpen
        : clear.length >= 4
          ? ui.patterns.multiCombo
          : clear.length >= 1 && spread >= 1.5
            ? ui.patterns.focused
            : ui.patterns.contextual;

  const summaryTitle =
    ranked[0].score < 1.25
      ? pattern.label
      : ranked[0].score - ranked[2].score <= 0.45
        ? ui.tripleTopSuffix
            .replace('{a}', ranked[0].shortTitle)
            .replace('{b}', ranked[1].shortTitle)
            .replace('{c}', ranked[2].shortTitle)
        : ui.pairTopSuffix
            .replace('{a}', ranked[0].shortTitle)
            .replace('{b}', ranked[1].shortTitle);

  const { scoreSummaryHtml } = renderResultSummaryHtml({
    title: summaryTitle,
    metrics: [
      { label: ui.highestLabel, value: `${first.shortTitle} ${first.score.toFixed(1)} / 5.0` },
      { label: ui.secondLabel, value: `${second.shortTitle} ${second.score.toFixed(1)} / 5.0` },
      { label: ui.lowestLabel, value: `${lowest.shortTitle} ${lowest.score.toFixed(1)} / 5.0` },
      { label: ui.meanLabel, value: `${average.toFixed(1)} / 5.0` },
    ],
  });

  const typeJudgmentHtml =
    ranked[0].score < 1.25
      ? `<p class="result-lead">${ui.leadLow}</p>`
      : `<p class="result-lead">${ui.leadDefault
          .replace('{first}', ranked[0].title)
          .replace('{second}', ranked[1].title)}</p>`;

  const focus = ranked.slice(0, 3);
  const low = ranked.slice(-3).reverse();
  const currentProfileHtml = `
    <section class="insight-card">
      <h3 class="result-section-heading">${ui.profileHeading}</h3>
      <p><strong>${pattern.label}：</strong>${pattern.text}</p>
      <p><strong>${ui.profileFocusLabel}</strong>${focus.map((item) => `${item.title}（${item.score.toFixed(1)}，${item.level.label}）`).join('、')}。</p>
      <p><strong>${ui.profileLowLabel}</strong>${low.map((item) => `${item.title}（${item.score.toFixed(1)}，${item.level.label}）`).join('、')}。${ui.profileLowNote}</p>
    </section>`;

  const pKey = [first.id, second.id].sort().join('|');
  const pairDesc =
    pairInterpretations[pKey] ||
    (first.group === second.group
      ? ui.pairSameGroupFallback.replace('{first}', first.title).replace('{second}', second.title)
      : ui.pairDiffGroupFallback.replace('{first}', first.title).replace('{second}', second.title));

  const mainInterpretationHtml = `
    <section class="insight-card">
      <h3 class="result-section-heading">${ui.mainHeading}</h3>
      <h4>${first.title} × ${second.title}</h4>
      <p>${pairDesc}</p>
      ${first.score - third.score <= 0.5 ? `<p>${ui.mainCloseThird.replace('{third}', third.title)}</p>` : ''}
      <p>${ui.mainBoundaryNote}</p>
    </section>`;

  const detailedAnalysisHtml = `<h3 class="result-section-heading">${ui.deepHeading}</h3>${ranked
    .map(
      (item, index) => `
      <article class="insight-card dimension-detail">
        ${createResultDimensionHeaderHtml({
          index: index + 1,
          title: item.title,
          score: item.score,
          max: 5,
          level: item.level.label,
        })}
        <p>${item.description}</p>
        <div class="result-signal-grid">
          <section class="result-signal-card"><h4>${ui.cardCurrentLabel}</h4><p>${item.level.text}</p></section>
          <section class="result-signal-card"><h4>${ui.cardDimLabel}</h4><p>${item.interpretation}</p></section>
          <section class="result-signal-card"><h4>${ui.cardReflectLabel}</h4><p>${item.reflection}</p></section>
        </div>
        <p><strong>${ui.cardCommLabel}</strong>${item.suggestions.join(' ')}</p>
      </article>`,
    )
    .join('')}`;

  const sectionScoresHtml = enhanceResultTablesHtml(`
    <h3 class="result-section-heading">${ui.tableHeading}</h3>
    <table class="preference-score-table"><thead><tr>${ui.tableHeaders.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
    <tbody>${dimensions
      .map(
        (item) =>
          `<tr><td><strong>${item.title}</strong></td><td>${scores[item.id].toFixed(1)} / 5</td><td>${scoreLevel(scores[item.id], ui).label}</td><td>${item.description}</td></tr>`,
      )
      .join('')}</tbody></table>`, ui.tableHeaders);

  const suggestionsHtml = renderReflectionActionsHtml(
    [
      {
        title: ui.suggestions.s1Title,
        text: ui.suggestions.s1Text.replace('{top}', first.title),
      },
      {
        title: ui.suggestions.s2Title,
        text: ui.suggestions.s2Text
          .replace('{top}', first.title)
          .replace('{second}', second.title),
      },
      {
        title: ui.suggestions.s3Title,
        text: ui.suggestions.s3Text.replace('{low}', lowest.title),
      },
      { title: ui.suggestions.s4Title, text: ui.suggestions.s4Text },
      { title: ui.suggestions.s5Title, text: ui.suggestions.s5Text },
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
      labels: dimensions.map((item) => item.shortTitle),
      values: dimensions.map((item) => scores[item.id]),
      datasetLabel: ui.radarDatasetLabel,
      max: 5,
    },
  };
}
