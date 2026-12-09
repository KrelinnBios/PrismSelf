import type { ScaleComputedResult } from '../types';
import { createResultDimensionHeaderHtml, escapeHtml, renderReflectionActionsHtml, renderResultSummaryHtml, enhanceResultTablesHtml } from './shared';

export interface GenderDimension {
  id: string;
  title: string;
  shortTitle: string;
  items: number[];
  direction: string;
}

export interface GenderConfig {
  dimensions: GenderDimension[];
  totalQuestions: number;
}

export interface GenderUiStrings {
  noAnswerLevel: string;
  descMeanLevel: string;
  summaryTitle: string;
  validAnswersLabel: string;
  naLabel: string;
  naUnit: string;
  natureLabel: string;
  natureValue: string;
  radarDatasetLabel: string;
  leadWithHighest: string; // {title}
  leadInsufficient: string;
  generalTipHtml: string;
  deepHeading: string;
  cardMeasuresLabel: string;
  cardAnswerLabel: string;
  tableHeading: string;
  tableNote: string;
  tableHeaders: [string, string, string, string];
  naInterp: string;
  coveragePrefix: string; // {answered}, {total}, {score}
  dimensionDescById: Record<string, string>;
  reflectionHeading: string;
  suggestions: {
    s1Title: string;
    s1Text: string;
    s2Title: string;
    s2Text: string;
    s3Title: string;
    s3Text: string;
    s4Title: string;
    s4TextWithScore: string; // {score}
    s4TextNoScore: string;
    s5Title: string;
    s5DistressScore: string; // {score}
    s5BodyNote: string;
    s5Text: string; // {distress}, {body}
  };
}

export const GENDER_DEFAULT_UI: GenderUiStrings = {
  noAnswerLevel: '无有效回答',
  descMeanLevel: '描述性均值',
  summaryTitle: '描述性性别体验画像',
  validAnswersLabel: '有效回答',
  naLabel: '不适用 / 难判断',
  naUnit: '题',
  natureLabel: '结果性质',
  natureValue: '维度描述',
  radarDatasetLabel: '性别体验维度',
  leadWithHighest:
    '本次回答在“{title}”维度的平均分相对较高，但这只是维度描述，不是类型结论。请同时查看每个维度的有效回答数量和具体解释。',
  leadInsufficient: '目前没有足够的有效回答形成维度画像。',
  generalTipHtml: `<div class="insight-card"><h3>如何阅读这份结果</h3><p>这是一份<strong>非标准化、非诊断性的描述性自评</strong>。它呈现不同体验维度的回答模式，不输出“顺性别、跨性别、非二元”等身份判定，也不能证明或否定任何身份。</p><ul><li>分数是各维度题目的平均值，题目之间可能相关，不能把九个维度相加成总分。</li><li>“不适用 / 难以判断”不会被当作 0 分；有效回答数量会显示在结果中。</li><li>高分只说明该维度描述的体验更常见或更符合，低分也不代表更健康、更真实或更确定。</li><li>身份标签、是否公开、是否改变表达或身体，都由你根据长期体验、现实条件和自主意愿决定。</li></ul></div>`,
  deepHeading: '九个观察维度',
  cardMeasuresLabel: '这个维度衡量什么？',
  cardAnswerLabel: '本次回答：',
  tableHeading: '维度得分详情',
  tableNote: '平均分范围为 0–5。表中的“回答情况”只统计 0–5 分回答，不适用/难以判断不会进入平均值。',
  tableHeaders: ['维度', '平均分', '回答情况', '如何理解'],
  naInterp: '本维度没有可用于计算的回答。没有相关经历时选择“不适用”是合理的。',
  coveragePrefix: '有效回答 {answered}/{total} 题，平均分 {score} / 5.0。',
  dimensionDescById: {
    identityClarity:
      '这表示你目前能把自己的性别体验、语言和概念边界描述到什么程度，不等于任何身份的确定程度。',
    nonbinaryExperience:
      '这表示单一男女性别框架对你的描述是否充分，不等于必须使用非二元或其他标签。',
    genderFluidity:
      '这表示你觉察到性别认同随时间或情境变化的程度。低分不代表更真实，高分也不代表不稳定。',
    genderAffirmation:
      '这表示符合内在感受的称呼、表达或生活想象带来的舒适和确认，不需要以不适或痛苦作为补充证明。',
    genderIncongruence:
      '这表示与出生指派性别相关的不一致或不适，不是性别认同的必要条件，也不能单独用于诊断性别不安。',
    socialGenderExperience:
      '这表示社会归类、性别规范和安全条件对你的影响；高分也可能主要反映外部环境压力。',
    bodyRelation:
      '这表示身体性征与你的性别体验之间的关联、改变偏好或相关不适。没有身体改变愿望不否定任何身份。',
    expressionRolePressure:
      '这表示表达自主需要或传统性别规范带来的张力。性别表达和性别角色不决定性别认同。',
    explorationAgency:
      '这表示你在获取资料、支持和安全实践机会方面遇到的现实条件；高分不表示认同较弱，也不表示你缺乏能动性。',
  },
  reflectionHeading: '深度反思与行动建议',
  suggestions: {
    s1Title: '记录具体情境，而不是追逐总分',
    s1Text:
      '分别记录一次让你更自在、一次让你不适的经历，写下当时的称呼、身体感受、表达方式、在场的人和安全程度。情境记录比单次类型结论更有帮助。',
    s2Title: '把四件事分开观察',
    s2Text:
      '分别观察性别认同、性别表达、性别角色压力和性别相关不适。喜欢某种服装或反感性别规范，都不能单独推出性别认同。',
    s3Title: '只做安全、可逆的探索',
    s3Text:
      '如果现实条件允许，可以在私密或可信任的环境中尝试不同称呼、名字、表达或记录方式；任何尝试都可以暂停、调整或不继续。',
    s4Title: '优先评估现实安全与支持',
    s4TextWithScore: '为 {score} / 5.0，具体含义请结合题目和有效回答数量阅读',
    s4TextNoScore: '没有形成有效均值',
    s5Title: '在持续影响生活时寻求支持',
    s5DistressScore: '（本次不一致与不适维度平均分 {score} / 5.0）',
    s5BodyNote: '身体相关决定应基于充分信息、专业沟通和知情同意。',
    s5Text:
      '如果性别相关的不适{distress}持续影响睡眠、情绪、社交或日常功能，可以寻找尊重性别多样性的心理或医疗专业人员讨论支持选项。{body}',
  },
};

interface DimScoreResult {
  score: number | null;
  answered: number;
  total: number;
}

function calculateDimensionScore(
  dimension: GenderDimension,
  scores: Record<string, number | null>,
): DimScoreResult {
  const values = dimension.items
    .map((id) => scores[`q${id}`])
    .filter((value): value is number => Number.isFinite(value));
  if (!values.length) return { score: null, answered: 0, total: dimension.items.length };
  const score = Number((values.reduce((sum, v) => sum + v, 0) / values.length).toFixed(1));
  return { score, answered: values.length, total: dimension.items.length };
}

function dimensionInterpretation(
  dimension: GenderDimension,
  result: DimScoreResult,
  ui: GenderUiStrings,
): string {
  if (result.score === null) return ui.naInterp;
  const coverage = ui.coveragePrefix
    .replace('{answered}', String(result.answered))
    .replace('{total}', String(result.total))
    .replace('{score}', result.score.toFixed(1));
  const detail = ui.dimensionDescById[dimension.id];
  return detail ? `${coverage}${detail}` : coverage;
}

export function computeGenderExplorationResult(
  answers: Record<string, string>,
  config: GenderConfig,
  ui: GenderUiStrings = GENDER_DEFAULT_UI,
): ScaleComputedResult {
  const { dimensions, totalQuestions } = config;
  const scores: Record<string, number | null> = {};
  let answeredCount = 0;

  for (let i = 1; i <= totalQuestions; i += 1) {
    const val = answers[`q${i}`];
    if (val === 'na') {
      scores[`q${i}`] = null;
    } else {
      scores[`q${i}`] = Number(val);
      answeredCount += 1;
    }
  }

  const results = dimensions.map((dimension) => ({
    dimension,
    result: calculateDimensionScore(dimension, scores),
  }));
  const numericResults = results.filter((item) => item.result.score !== null);
  const notApplicableCount = totalQuestions - answeredCount;
  const highest = numericResults.reduce<(typeof results)[number] | null>(
    (current, item) =>
      !current || (item.result.score ?? -1) > (current.result.score ?? -1) ? item : current,
    null,
  );

  const summaryLead = highest
    ? ui.leadWithHighest.replace('{title}', highest.dimension.title)
    : ui.leadInsufficient;

  const { scoreSummaryHtml, typeJudgmentHtml } = renderResultSummaryHtml({
    title: ui.summaryTitle,
    metrics: [
      { label: ui.validAnswersLabel, value: `${answeredCount} / ${totalQuestions}` },
      { label: ui.naLabel, value: `${notApplicableCount} ${ui.naUnit}` },
      { label: ui.natureLabel, value: ui.natureValue },
    ],
    lead: summaryLead,
  });

  const mainInterpretationHtml = ui.generalTipHtml;

  const cardsHtml = results
    .map(
      ({ dimension, result }, index) => `
      <div class="insight-card result-dimension-card">
        ${createResultDimensionHeaderHtml({
          index: index + 1,
          title: dimension.title,
          score: result.score ?? undefined,
          max: 5,
          level: result.score === null ? ui.noAnswerLevel : ui.descMeanLevel,
        })}
        <p><strong>${ui.cardMeasuresLabel}</strong><br>${escapeHtml(dimension.direction)}</p>
        <p><strong>${ui.cardAnswerLabel}</strong><br>${escapeHtml(dimensionInterpretation(dimension, result, ui))}</p>
      </div>`,
    )
    .join('');
  const detailedAnalysisHtml = `<h3 class="result-section-heading">${ui.deepHeading}</h3>${cardsHtml}`;

  const tableRows = results
    .map(({ dimension, result }) => {
      const scoreStr = result.score === null ? '—' : `${result.score.toFixed(1)} / 5.0`;
      return `<tr><td><strong>${escapeHtml(dimension.title)}</strong></td><td>${scoreStr}</td><td>${result.answered}/${result.total}</td><td>${escapeHtml(dimensionInterpretation(dimension, result, ui))}</td></tr>`;
    })
    .join('');
  const sectionScoresHtml = enhanceResultTablesHtml(`<h3>${ui.tableHeading}</h3><p class="result-data-note">${ui.tableNote}</p><table class="result-score-table"><thead><tr>${ui.tableHeaders.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${tableRows}</tbody></table>`, ui.tableHeaders);

  const distress = results.find((item) => item.dimension.id === 'genderIncongruence');
  const social = results.find((item) => item.dimension.id === 'socialGenderExperience');
  const body = results.find((item) => item.dimension.id === 'bodyRelation');

  const socialPart =
    social?.result.score !== null && social?.result.score !== undefined
      ? ui.suggestions.s4TextWithScore.replace('{score}', social.result.score.toFixed(1))
      : ui.suggestions.s4TextNoScore;
  const distressPart =
    distress?.result.score !== null && distress?.result.score !== undefined
      ? ui.suggestions.s5DistressScore.replace('{score}', distress.result.score.toFixed(1))
      : '';
  const bodyPart =
    body?.result.score !== null && body?.result.score !== undefined ? ui.suggestions.s5BodyNote : '';

  const suggestionsHtml = renderReflectionActionsHtml(
    [
      { title: ui.suggestions.s1Title, text: ui.suggestions.s1Text },
      { title: ui.suggestions.s2Title, text: ui.suggestions.s2Text },
      { title: ui.suggestions.s3Title, text: ui.suggestions.s3Text },
      {
        title: ui.suggestions.s4Title,
        text: `本次社会相关维度的回答${socialPart}。无论分数如何，公开表达前请考虑居住、经济、人际、学习、工作和人身安全，并选择适合自己的支持方式。`,
      },
      {
        title: ui.suggestions.s5Title,
        text: ui.suggestions.s5Text.replace('{distress}', distressPart).replace('{body}', bodyPart),
      },
    ],
    ui.reflectionHeading,
  );

  const radar =
    numericResults.length >= 3
      ? {
          labels: dimensions.map((d) => d.shortTitle),
          values: results.map((item) => item.result.score ?? 0),
          datasetLabel: ui.radarDatasetLabel,
          max: 5,
        }
      : null;

  return {
    scoreSummaryHtml,
    typeJudgmentHtml,
    mainInterpretationHtml,
    detailedAnalysisHtml,
    sectionScoresHtml,
    suggestionsHtml,
    radar,
  };
}
