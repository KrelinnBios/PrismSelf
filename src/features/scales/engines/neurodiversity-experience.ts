import type { ScaleComputedResult } from '../types';
import { createResultDimensionHeaderHtml, renderReflectionActionsHtml, renderResultSummaryHtml, enhanceResultTablesHtml } from './shared';

export interface NeurodiversityDimension {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  questions: unknown[];
  suggestions: string[];
}

export interface NeurodiversityReportMeta {
  visible: string;
  cost: string;
  support: string;
  reflection: string;
}

export interface NeurodiversityConfig {
  dimensions: NeurodiversityDimension[];
  dimensionReportMeta: Record<string, NeurodiversityReportMeta>;
  pairInterpretations: Record<string, string>;
}

export interface NeurodiversityUiStrings {
  levels: {
    low: { label: string; text: string };
    mid: { label: string; text: string };
    high: { label: string; text: string };
    veryHigh: { label: string; text: string };
  };
  patterns: {
    wide: { label: string; text: string };
    intertwined: { label: string; text: string };
    focused: { label: string; text: string };
    contextual: { label: string; text: string };
    lowOverall: { label: string; text: string };
  };
  summaryBalancedTitle: string;
  summaryClusterSuffix: string; // {shortTitle}
  summaryFocusedSuffix: string; // {shortTitle}
  highestDimLabel: string;
  secondDimLabel: string;
  lowestDimLabel: string;
  rangeLabel: string;
  pointUnit: string;
  radarDatasetLabel: string;
  pairFallback: string; // {first}, {second}
  leadHierarchyHigh: string;
  leadHierarchyMid: string;
  leadHierarchyLow: string;
  leadTemplate: string; // {first}, {second}, {lowest}, {spread}, {structure}
  profileHeading: string;
  profileFocusLabel: string;
  profileLowLabel: string;
  profileLowNote: string;
  mainHeading: string;
  mainCloseThird: string; // {third}
  mainBoundaryNote: string;
  deepHeading: string;
  cardCurrentLabel: string;
  cardVisibleLabel: string;
  cardCostLabel: string;
  cardSupportLabel: string;
  cardReflectionLabel: string;
  tableHeading: string;
  tableHeaders: [string, string, string, string];
  reflectionHeading: string;
  suggestions: {
    s1Title: string;
    s1Text: string; // {first}, {suggestion}
    s2Title: string;
    s2Text: string; // {lowest}
    s3Title: string;
    s3Text: string; // {first}, {second}
    s4Title: string;
    s4Text: string; // {first}
    s5Title: string;
    s5Text: string; // {spread}
  };
}

export const NEURODIVERSITY_DEFAULT_UI: NeurodiversityUiStrings = {
  levels: {
    low: {
      label: '较少显现',
      text: '这类体验目前较少出现，或对日常影响较小。低分不排除在特定情境、疲惫或高要求时期仍有支持需要。',
    },
    mid: {
      label: '情境性显现',
      text: '这类体验会在部分环境、任务或状态下出现。重点是识别哪些条件会明显放大或减轻它，而不是把中间分数理解成“有一点诊断特征”。',
    },
    high: {
      label: '较明显',
      text: '这类体验在当前生活中较为明显，可能已经影响能量分配、舒适度、沟通方式或完成任务所需的支持。',
    },
    veryHigh: {
      label: '高频或高负荷',
      text: '本组符合程度均分较高，但题目混合不同体验，不能由均分确认频率、严重程度或恢复成本。是否需要支持应看实际处境。',
    },
  },
  patterns: {
    wide: {
      label: '多维广泛显现',
      text: '多个维度同时处于较明显或更高范围，当前负荷可能不是单一问题造成的。比逐个“纠正表现”更重要的是先降低整体环境要求、减少并发任务，并保护恢复时间。',
    },
    intertwined: {
      label: '多维交错显现',
      text: '有数个维度共同突出，彼此可能形成连锁效应。优先找出最常一起出现的场景，往往比单独解释每个分数更有实际价值。',
    },
    focused: {
      label: '局部突出画像',
      text: '您的维度差异较明显，负荷更集中在少数领域。可以优先针对高分维度做具体适配，同时保留对低分维度在特殊情境下变化的观察。',
    },
    contextual: {
      label: '情境依赖画像',
      text: '多数体验处于情境性范围，是否出现困难可能高度取决于任务清晰度、感官环境、睡眠、压力与可用支持。单看平均分容易低估环境差异。',
    },
    lowOverall: {
      label: '当前整体负荷较低',
      text: '八个维度目前大多较少显现。这个结果只描述当前六个月的自评，不用于排除任何状况；若某些具体场景仍造成明显困难，仍应以实际功能影响为准。',
    },
  },
  summaryBalancedTitle: '多维接近的相对均衡轮廓',
  summaryClusterSuffix: '领衔的多维交错轮廓',
  summaryFocusedSuffix: '较突出的差异化轮廓',
  highestDimLabel: '最高维度',
  secondDimLabel: '次高维度',
  lowestDimLabel: '最低维度',
  rangeLabel: '维度极差',
  pointUnit: '分',
  radarDatasetLabel: '体验强度',
  pairFallback:
    '{first}与{second}可能在同一情境中相互叠加。建议观察：当其中一个维度负荷上升时，另一个维度是否也随之变难，以及哪一种环境调整能同时改善两者。',
  leadHierarchyHigh: '较清楚的强弱层次',
  leadHierarchyMid: '一定程度的强弱分化',
  leadHierarchyLow: '较接近的多维分布',
  leadTemplate:
    '您的总体轮廓以<strong>{first}</strong>为相对突出方向，<strong>{second}</strong>次之；<strong>{lowest}</strong>相对收敛。维度极差为 <strong>{spread}</strong> 分，呈现{structure}。',
  profileHeading: '当前体验画像',
  profileFocusLabel: '较突出维度：',
  profileLowLabel: '相对较低维度：',
  profileLowNote:
    '高低仅是本组题目的符合程度均分；分档由本站自设，未经信效度验证，不能量化支持需求或决定诊断。同分时的显示顺序不代表强弱。',
  mainHeading: '核心体验组合',
  mainCloseThird:
    '<strong>{third}</strong>的得分也较接近前两项，但得分接近不能证明三者在实际生活中同时发生或彼此影响。',
  mainBoundaryNote:
    '组合解读是供核对的观察假设，分数不能证明因果或交互关系；具体表现仍需要结合环境要求、压力状态、可用支持与恢复条件理解。',
  deepHeading: '八维体验深度分析',
  cardCurrentLabel: '当前倾向',
  cardVisibleLabel: '可能表现',
  cardCostLabel: '需要留意',
  cardSupportLabel: '支持方向：',
  cardReflectionLabel: '可以继续观察：',
  tableHeading: '分项得分一览',
  tableHeaders: ['维度', '平均分', '当前状态', '观察范围'],
  reflectionHeading: '深度反思与行动建议',
  suggestions: {
    s1Title: '回看相对突出的体验',
    s1Text:
      '优先回想<strong>{first}</strong>最近一次明显影响效率、舒适度或恢复节奏的场景，并记录当时的任务要求、环境刺激和可用支持。{suggestion}',
    s2Title: '重新理解相对收敛的维度',
    s2Text:
      '<strong>{lowest}</strong>在本次作答中相对较低，更适合作为对照，而不是被理解为“完全没有”。比较高低维度出现的场景差异，有助于判断哪些困难更依赖具体环境。',
    s3Title: '观察维度如何共同出现',
    s3Text:
      '<strong>{first}</strong>与<strong>{second}</strong>都较突出时，可以留意它们是否经常在同一段经历中一起升高。比单独追踪一个分数更重要的是找出共同的触发条件、放大因素和恢复条件。',
    s4Title: '把支持需要改写成具体条件',
    s4Text:
      '不要只写“需要更专注”或“需要适应变化”，而是把需求写成可执行条件，例如更明确的步骤、提前通知、较少并发任务或固定恢复时间。可以先从<strong>{first}</strong>的一项低成本调整开始。',
    s5Title: '在合适时机重测',
    s5Text:
      '本次最高与最低维度相差<strong>{spread} 分</strong>。如果近期正处于高压、睡眠不足或重大变化期，可以在状态较稳定后再次作答，比较画像结构和情境变化，而不是追求固定分数。',
  },
};

function scoreLevel(score: number, ui: NeurodiversityUiStrings) {
  if (score < 1.5) return ui.levels.low;
  if (score < 2.75) return ui.levels.mid;
  if (score < 3.75) return ui.levels.high;
  return ui.levels.veryHigh;
}

export function computeNeurodiversityResult(
  answers: Record<string, string>,
  config: NeurodiversityConfig,
  ui: NeurodiversityUiStrings = NEURODIVERSITY_DEFAULT_UI,
): ScaleComputedResult {
  const { dimensions, dimensionReportMeta, pairInterpretations } = config;
  const scores: Record<string, number> = {};
  let questionNumber = 0;

  dimensions.forEach((dimension) => {
    let total = 0;
    dimension.questions.forEach(() => {
      questionNumber += 1;
      total += Number(answers[`q${questionNumber}`]);
    });
    scores[dimension.id] = total / dimension.questions.length;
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
  const spread = first.score - lowest.score;
  const topCluster = first.score - third.score;
  const topGap = first.score - second.score;

  const summaryTitle =
    spread <= 0.65
      ? ui.summaryBalancedTitle
      : topCluster <= 0.45 || (topGap <= 0.25 && topCluster <= 0.75)
        ? `${first.shortTitle}${ui.summaryClusterSuffix}`
        : `${first.shortTitle}${ui.summaryFocusedSuffix}`;

  const { scoreSummaryHtml } = renderResultSummaryHtml({
    title: summaryTitle,
    metrics: [
      { label: ui.highestDimLabel, value: `${first.shortTitle} ${first.score.toFixed(1)} / 5.0` },
      { label: ui.secondDimLabel, value: `${second.shortTitle} ${second.score.toFixed(1)} / 5.0` },
      { label: ui.lowestDimLabel, value: `${lowest.shortTitle} ${lowest.score.toFixed(1)} / 5.0` },
      { label: ui.rangeLabel, value: `${spread.toFixed(1)} ${ui.pointUnit}` },
    ],
  });

  const structure =
    spread >= 1.5 ? ui.leadHierarchyHigh : spread >= 0.8 ? ui.leadHierarchyMid : ui.leadHierarchyLow;
  const typeJudgmentHtml = `<p class="result-lead">${ui.leadTemplate
    .replace('{first}', first.title)
    .replace('{second}', second.title)
    .replace('{lowest}', lowest.title)
    .replace('{spread}', spread.toFixed(1))
    .replace('{structure}', structure)}</p>`;

  const veryHigh = ranked.filter((item) => item.score >= 3.75);
  const notable = ranked.filter((item) => item.score >= 2.75);
  const contextual = ranked.filter((item) => item.score >= 1.5 && item.score < 2.75);
  const pattern =
    veryHigh.length >= 4 || notable.length >= 6
      ? ui.patterns.wide
      : notable.length >= 3
        ? ui.patterns.intertwined
        : notable.length >= 1 && spread >= 1.5
          ? ui.patterns.focused
          : contextual.length >= 4
            ? ui.patterns.contextual
            : ui.patterns.lowOverall;

  const focus = ranked.slice(0, 3);
  const lower = ranked.slice(-2).reverse();
  const currentProfileHtml = `
    <section class="insight-card">
      <h3 class="result-section-heading">${ui.profileHeading}</h3>
      <p>${pattern.text}</p>
      <p><strong>${ui.profileFocusLabel}</strong>${focus.map((item) => `${item.title}（${item.score.toFixed(1)} / 5，${item.level.label}）`).join('、')}。</p>
      <p><strong>${ui.profileLowLabel}</strong>${lower.map((item) => `${item.title}（${item.score.toFixed(1)} / 5，${item.level.label}）`).join('、')}。${ui.profileLowNote}</p>
    </section>`;

  const pKey = [first.id, second.id].sort().join('|');
  const pairDesc =
    pairInterpretations[pKey] ||
    ui.pairFallback.replace('{first}', first.title).replace('{second}', second.title);
  const closeThird = first.score - third.score <= 0.75;
  const mainInterpretationHtml = `
    <section class="insight-card nd-combination-card">
      <h3 class="result-section-heading">${ui.mainHeading}</h3>
      <h4 class="nd-combination-title">${first.title} × ${second.title}</h4>
      <p>${pairDesc}</p>
      ${closeThird ? `<p>${ui.mainCloseThird.replace('{third}', third.title)}</p>` : ''}
      <p>${ui.mainBoundaryNote}</p>
    </section>`;

  const cards = ranked
    .map((item, index) => {
      const meta = dimensionReportMeta[item.id];
      return `
        <article class="insight-card nd-dimension-detail">
          ${createResultDimensionHeaderHtml({
            index: index + 1,
            title: item.title,
            score: item.score,
            max: 5,
            level: item.level.label,
          })}
          <p>${item.description}</p>
          <div class="nd-signal-grid">
            <section class="nd-signal-card">
              <h4>${ui.cardCurrentLabel}</h4>
              <p>${item.level.text}</p>
            </section>
            <section class="nd-signal-card">
              <h4>${ui.cardVisibleLabel}</h4>
              <p>${meta.visible}</p>
            </section>
            <section class="nd-signal-card">
              <h4>${ui.cardCostLabel}</h4>
              <p>${meta.cost}</p>
            </section>
          </div>
          <p><strong>${ui.cardSupportLabel}</strong>${meta.support}</p>
          <p class="nd-dimension-reflection"><strong>${ui.cardReflectionLabel}</strong>${meta.reflection}</p>
        </article>`;
    })
    .join('');
  const detailedAnalysisHtml = `<h3 class="result-section-heading">${ui.deepHeading}</h3>${cards}`;

  const rows = dimensions
    .map((dimension) => {
      const score = scores[dimension.id];
      const level = scoreLevel(score, ui);
      return `<tr>
        <td><strong>${dimension.title}</strong></td>
        <td>${score.toFixed(1)} / 5</td>
        <td>${level.label}</td>
        <td>${dimension.description}</td>
      </tr>`;
    })
    .join('');
  const sectionScoresHtml = enhanceResultTablesHtml(`
    <h3 class="result-section-heading">${ui.tableHeading}</h3>
    <table class="result-score-table">
      <colgroup><col><col><col><col></colgroup>
      <thead><tr>${ui.tableHeaders.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody>
    </table>`, ui.tableHeaders);

  const suggestionsHtml = renderReflectionActionsHtml(
    [
      {
        title: ui.suggestions.s1Title,
        text: ui.suggestions.s1Text
          .replace('{first}', first.title)
          .replace('{suggestion}', first.suggestions[0] || ''),
      },
      {
        title: ui.suggestions.s2Title,
        text: ui.suggestions.s2Text.replace('{lowest}', lowest.title),
      },
      {
        title: ui.suggestions.s3Title,
        text: ui.suggestions.s3Text
          .replace('{first}', first.title)
          .replace('{second}', second.title),
      },
      {
        title: ui.suggestions.s4Title,
        text: ui.suggestions.s4Text.replace('{first}', first.title),
      },
      {
        title: ui.suggestions.s5Title,
        text: ui.suggestions.s5Text.replace('{spread}', spread.toFixed(1)),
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
      labels: dimensions.map((d) => d.shortTitle),
      values: dimensions.map((d) => scores[d.id]),
      datasetLabel: ui.radarDatasetLabel,
      max: 5,
    },
  };
}
