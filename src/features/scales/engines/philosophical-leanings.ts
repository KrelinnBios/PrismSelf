import type { ScaleComputedResult } from '../types';
import { createResultDimensionHeaderHtml, renderReflectionActionsHtml, renderResultSummaryHtml, enhanceResultTablesHtml } from './shared';
import type { LeaningsQuestion } from './feminist-leanings';

export interface PhilosophicalConfig {
  categoriesMap: Record<string, { name: string; desc: string }>;
  categoryMaxScores: Record<string, number>;
  categoryMinScores: Record<string, number>;
  tensionMap: Record<string, { tenseName: string; allyName: string }>;
  practiceMap: Record<string, string>;
  coreClaimsMap: Record<string, string[]>;
  booksMap: Record<string, { classics: string[]; contemporary: string[]; challenge: string[] }>;
  epistemologyMap: Record<string, string>;
  blindSpotMap: Record<string, string>;
  questions: LeaningsQuestion[];
}

export const PHILOSOPHICAL_LOW_REC: Record<string, string> = {
  existentialism: '《存在与虚无》（萨特）或《西西弗神话》（加缪）——重新理解“自由”与“荒诞”的积极意义。',
  stoicism: '《沉思录》（马可·奥勒留）或《像哲学家一样生活》（威廉·B·埃尔文）——体验理性平静的力量。',
  empiricism: '《人类理解研究》（休谟）或《猜想与反驳》（波普尔）——感受经验证据的坚实魅力。',
  rationalism: '《第一哲学沉思集》（笛卡尔）或《伦理学》（斯宾诺莎）——体验纯粹理性推演的秩序之美。',
  pragmatism: '《实用主义》（威廉·詹姆斯）或《民主与教育》（杜威）——理解“有用即真理”的深层逻辑。',
  kantianism: '《道德形而上学奠基》（康德）或《正义论》（罗尔斯）——重新评估绝对义务的尊严。',
  utilitarianism: '《功利主义》（密尔）或《实践伦理学》（彼得·辛格）——审视结果导向的道德计算。',
  postmodernism: '《规训与惩罚》（福柯）或《后现代状况》（利奥塔）——理解解构的批判力量。',
};

export const PHILOSOPHICAL_LOW_WHY: Record<string, string> = {
  existentialism: '您可能更相信世界存在某种客观意义或秩序，而非完全由个体自由创造。',
  stoicism: '您可能更倾向于通过改变外部世界或激情投入来解决问题，而非通过内在情绪抽离。',
  empiricism: '您可能更相信先验理性、直觉或形而上学真理的存在，而非仅依赖感官经验。',
  rationalism: '您可能更看重观察、实验和具体数据，而非纯粹的思辨与演绎。',
  pragmatism: '您可能更重视原则的绝对正确性或理论的精致性，而非仅以实用效果为标准。',
  kantianism: '您可能更倾向于结果导向的伦理判断，或认为绝对义务在复杂现实中过于僵化。',
  utilitarianism: '您可能更重视个体权利、动机纯洁性或非功利的价值，而非单纯的整体效益计算。',
  postmodernism: '您可能更相信存在某种可被理性把握的客观真理或宏大叙事，而非彻底解构与视角主义。',
};

export interface PhilosophicalUiBundle {
  config: PhilosophicalConfig;
  lowRec: Record<string, string>;
  lowWhy: Record<string, string>;
  percentageLevels: [string, string, string, string, string, string, string];
  typeLabels: {
    cross: [string, string];
    multi: [string, string];
    moderate: [string, string];
    focused: [string, string];
  };
  labels: {
    dominant: string;
    tie: string;
    secondary: string;
    lowest: string;
    spread: string;
    pointUnit: string;
    tieJoiner: string;
    highestSuffix: string;
    tieVerb: string;
    radarDatasetLabel: string;
    profileHeading: string;
    profileIntro: string;
    spreadNote: string;
    mainHeading: string;
    practiceLabel: string;
    classicsHeading: string;
    contemporaryHeading: string;
    challengeHeading: string;
    deepHeading: string;
    currentReading: string;
    calibrateLabel: string;
    epistemologyHeading: string;
    coreClaimsHeading: string;
    coreClaimsIntro: string;
    compatiblePrefix: string;
    tensionHeading: string;
    otherTensionLabel: string;
    allyLabel: string;
    overflowHeading: string;
    dissentLabel: string;
    consistentLabel: string;
    overflowLabel: string;
    scoreLabel: string;
    contrastHeading: string;
    lowWhyLabel: string;
    extendLabel: string;
    tableHeading: string;
    tableHeaders: [string, string, string, string, string];
    reflectionHeading: string;
    suggestions: {
      s1Title: string;
      s1Text: string;
      s2Title: string;
      s2Text: string;
      s3Title: string;
      s3Text: string;
      s4Title: string;
      s4WithQ: string;
      s4WithoutQ: string;
      s5Title: string;
      s5Text: string;
    };
  };
}

export const PHILOSOPHICAL_DEFAULT_LABELS: PhilosophicalUiBundle['labels'] = {
  dominant: '主导倾向',
  tie: '并列倾向',
  secondary: '次要倾向',
  lowest: '最低匹配',
  spread: '极差跨度',
  pointUnit: '分',
  tieJoiner: '与',
  highestSuffix: '得分最高',
  tieVerb: '并列',
  radarDatasetLabel: '流派匹配度',
  profileHeading: '理论题组作答解读',
  profileIntro:
    '“匹配度”为本站正负权重换算值，不是认同题目比例、身份概率或人群百分位；分类名称和分档未经验证，不能评价知识、成熟度或长期立场。',
  spreadNote: '极差跨度只用于概括本次作答中最高与最低匹配流派之间的相对分差，不代表思想立场的优劣、深浅或成熟度。',
  mainHeading: '核心特征与经典书目',
  practiceLabel: '生活实践应用：',
  classicsHeading: '奠基性经典读物',
  contemporaryHeading: '当代应用与延伸',
  challengeHeading: '最具挑战性的读物：',
  deepHeading: '综合深度分析',
  currentReading: '当前解读：',
  calibrateLabel: '需要校准：',
  epistemologyHeading: '一、认识论与价值基底',
  coreClaimsHeading: '二、核心命题确认',
  coreClaimsIntro: '以下是本站关联题目中您较认同的表述，不能代表完整立场：',
  compatiblePrefix: '（兼容思考）',
  tensionHeading: '三、潜在理论盲区与内在张力',
  otherTensionLabel: '与其他流派的张力：',
  allyLabel: '潜在的思想盟友：',
  overflowHeading: '四、个体思想画像及溢出分析',
  dissentLabel: '对主导流派的内部异见：',
  consistentLabel: '对主导流派的高度一致：',
  overflowLabel: '对偏离流派的意外认同：',
  scoreLabel: '您的打分：',
  contrastHeading: '五、认知对照：最低匹配流派分析',
  lowWhyLabel: '为何权重较低？',
  extendLabel: '扩展建议：',
  tableHeading: '各流派数据分布详情',
  tableHeaders: ['排名', '哲学流派', '匹配度', '强度评级', '基础定义'],
  reflectionHeading: '深度反思与行动建议',
  suggestions: {
    s1Title: '回到主导流派的原典',
    s1Text: '选择“{top}”的一本代表作，观察概念和论证如何逐步展开，再检验自己是否认同其基本前提。',
    s2Title: '理解差异最大的视角',
    s2Text: '阅读“{lowest}”的一篇入门文章或代表作，先理解它要解决什么问题、为何形成这些前提，再决定自己是否赞同。',
    s3Title: '把理论带入日常判断',
    s3Text: '遇到一次工作、人际或生活选择时，停下来问：“如果从“{top}”出发，我会怎样理解和处理这件事？”再记录这个框架帮到了什么、遗漏了什么。',
    s4Title: '观察个人思想边界',
    s4WithQ: '以“{text}”（本次得分：{score}/6）为起点，写下您赞同、保留和仍不确定的部分，辨认自己的细分立场。',
    s4WithoutQ: '从主导流派中挑选一个最犹豫的命题，分别写下赞同、保留和仍需了解的部分，不必让个人立场完全服从某个流派。',
    s5Title: '在合适时机重新作答',
    s5Text: '经历重要事件、系统阅读或生活环境改变后，可以再次作答。比较的是思考重心如何变化，而不是追求固定分数。',
  },
};

function percentageLevel(score: number, levels: PhilosophicalUiBundle['percentageLevels']): string {
  if (score >= 90) return levels[0];
  if (score >= 80) return levels[1];
  if (score >= 70) return levels[2];
  if (score >= 60) return levels[3];
  if (score >= 50) return levels[4];
  if (score >= 40) return levels[5];
  return levels[6];
}

export function computePhilosophicalResult(
  answersRaw: Record<string, string>,
  bundle: PhilosophicalUiBundle,
): ScaleComputedResult {
  const { config, labels, percentageLevels, typeLabels } = bundle;
  const { categoriesMap, categoryMaxScores, categoryMinScores, tensionMap, practiceMap, coreClaimsMap, booksMap, epistemologyMap, blindSpotMap, questions } = config;

  const sums: Record<string, number> = {};
  Object.keys(categoriesMap).forEach((k) => {
    sums[k] = 0;
  });
  const answers: Record<number, number> = {};

  questions.forEach((q) => {
    const val = parseInt(answersRaw[`q${q.id}`], 10);
    answers[q.id] = val;
    if (q.weights) {
      Object.keys(q.weights).forEach((cat) => {
        sums[cat] += val * q.weights[cat];
      });
    }
  });

  const normalized = Object.keys(categoriesMap)
    .map((key) => {
      const range = categoryMaxScores[key] - categoryMinScores[key];
      const rawPct = range > 0 ? ((sums[key] - categoryMinScores[key]) / range) * 100 : 0;
      const score = Math.round(Math.max(0, Math.min(100, rawPct)) * 10) / 10;
      return {
        key,
        name: categoriesMap[key].name,
        score,
        desc: categoriesMap[key].desc,
      };
    })
    .sort((a, b) => b.score - a.score);

  const top = normalized[0];
  const second = normalized[1];
  const third = normalized[2];
  const lowest = normalized[normalized.length - 1];

  const topTies = normalized.filter((n) => Math.abs(n.score - top.score) <= 1);
  const tieOthers = topTies.filter((t) => t.key !== top.key);
  const above60 = normalized.filter((n) => n.score >= 60).length;
  const above40 = normalized.filter((n) => n.score >= 40).length;

  const [typeLabel, typeDesc] =
    above60 >= 5
      ? typeLabels.cross
      : above60 >= 3
        ? typeLabels.multi
        : above40 >= 5
          ? typeLabels.moderate
          : typeLabels.focused;

  const spread = top.score - lowest.score;
  const secondaryLabel = tieOthers.length > 0 ? labels.tie : labels.secondary;
  const secondaryValue =
    tieOthers.length > 0
      ? tieOthers.map((item) => `${item.name} ${item.score}%`).join('、')
      : `${second.name} ${second.score}%`;

  const { scoreSummaryHtml, typeJudgmentHtml } = renderResultSummaryHtml({
    title: typeLabel,
    metrics: [
      { label: labels.dominant, value: `${top.name} ${top.score}%` },
      { label: secondaryLabel, value: secondaryValue },
      { label: labels.lowest, value: `${lowest.name} ${lowest.score}%` },
      { label: labels.spread, value: `${spread.toFixed(1)} ${labels.pointUnit}` },
    ],
    lead: typeDesc,
  });

  let judgmentHtml = `<h3>${labels.profileHeading}</h3><p>${labels.profileIntro}</p>`;
  judgmentHtml += `<p>本次加权分数中，<strong>${
    tieOthers.length > 0
      ? `${top.name}${labels.tieJoiner}${tieOthers.map((t) => t.name).join('、')}${labels.tieVerb}`
      : `${top.name}${labels.highestSuffix}`
  }</strong>。`;
  if (top.score >= 80) {
    judgmentHtml += `本站换算分数较高（${top.score}%）。它只反映这次回答与本站权重的计算结果，不能证明长期稳定或实际使用频率。`;
  } else if (top.score >= 65) {
    judgmentHtml += `本站换算分数达到较高分段（${top.score}%）。它不能证明价值观稳定，也不能推断您在复杂问题中的判断方式。`;
  } else if (top.score >= 50) {
    judgmentHtml += `本站换算分数处于中间分段（${top.score}%）。它不能说明您如何选择或运用理论，也不代表对该流派完整主张的认同程度。`;
  } else {
    judgmentHtml += `最高换算分数低于 50%。这一结果受题目和正负权重影响，不能据此推断您是否认同某个流派，或是否倾向以问题为导向。`;
  }
  judgmentHtml += `从雷达分布形态看，极差跨度为 ${spread.toFixed(1)} ${labels.pointUnit}。${
    spread > 50
      ? '本站题组换算分数的最高值与最低值相差较大，不等于实际理论立场之间的距离。'
      : spread > 30
        ? '本站题组换算分数存在一定差异，不能据此评价思维弹性。'
        : '本站题组换算分数较为接近，不能据此评价开放程度或是否形成明确立场。'
  }</p>`;
  judgmentHtml += `<div class="result-profile-tags">${normalized
    .map((item) => `<span class="result-profile-tag">${item.name} ${item.score}%</span>`)
    .join('')}</div><p class="result-data-note">${labels.spreadNote}</p>`;
  const currentProfileHtml = `<div class="insight-card">${judgmentHtml}</div>`;

  const books = booksMap[top.key];
  const mainInterpretationHtml = `<h3>${labels.mainHeading}</h3>
    <p>${categoriesMap[top.key].desc}</p>
    <p><strong>${labels.practiceLabel}</strong>以下是本站用于讨论“${top.name}”的应用示例，不代表所有认同者或您的实际行为：${practiceMap[top.key]}。</p>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-top:20px;">
      <div style="background:#fcffff; padding:20px; border-radius:12px; border-top:4px solid #06b6d4; box-shadow:0 2px 6px rgba(0,0,0,0.02);">
        <strong style="color:#0e7490; font-size:1.05em;">${labels.classicsHeading}</strong>
        <ul style="margin:12px 0 0; padding-left:20px; line-height:2; font-size:0.95em;">
          ${books.classics.map((b) => `<li>${b}</li>`).join('')}
        </ul>
      </div>
      <div style="background:#ecfeff; padding:20px; border-radius:12px; border-top:4px solid #3c9ab1; box-shadow:0 2px 6px rgba(0,0,0,0.02);">
        <strong style="color:#0e7490; font-size:1.05em;">${labels.contemporaryHeading}</strong>
        <ul style="margin:12px 0 0; padding-left:20px; line-height:2; font-size:0.95em;">
          ${books.contemporary.map((b) => `<li>${b}</li>`).join('')}
        </ul>
      </div>
    </div>
    <div style="background:#f0fdfa; padding:18px 24px; border-radius:12px; margin-top:20px; border-left:4px solid #0d9488; font-size:0.95em; color:#115e59;">
      <strong style="font-size:1.05em;">${labels.challengeHeading}</strong><br>${books.challenge[0]}<br>${books.challenge[1]}
    </div>`;

  const dimensionCards = normalized
    .map(
      (item, index) => `<div class="insight-card">
      ${createResultDimensionHeaderHtml({
        index: index + 1,
        title: item.name,
        score: item.score,
        max: 100,
        level: percentageLevel(item.score, percentageLevels),
      })}
      <p><strong>${labels.currentReading}</strong>${item.desc}</p>
      <p><strong>${labels.calibrateLabel}</strong>${blindSpotMap[item.key]}</p>
      </div>`,
    )
    .join('');

  const tension = tensionMap[top.key];
  let deepHtml = `${dimensionCards}<h3 class="result-section-heading">${labels.deepHeading}</h3><div class="insight-card">
    <h3>${labels.epistemologyHeading}</h3>
    <p>您在“<strong>${top.name}</strong>”上得分最高（${top.score}%）。以下介绍与题组关联的部分理论主张，不代表您已全部认同：${epistemologyMap[top.key]}</p>`;
  if (second && second.score > 50) {
    deepHtml += `<p>与此同时，您在“<strong>${second.name}</strong>”上的得分达到 ${second.score}%，它在本站规则下也处于较高位置。${epistemologyMap[second.key]}可自行比较两种视角，不必同时接受。</p>`;
  }
  if (third && third.score > 45) {
    deepHtml += `<p>“<strong>${third.name}</strong>”（${third.score}%）位列第三倾向，可继续了解的视角为：${epistemologyMap[third.key]}分数不证明您在实际讨论中使用该视角。</p>`;
  }
  deepHtml += `</div>`;

  deepHtml += `<div class="insight-card">
    <h3>${labels.coreClaimsHeading}</h3>
    <p>${labels.coreClaimsIntro}</p>
    <ul style="margin:0; padding-left:20px; line-height:2;">
      ${coreClaimsMap[top.key].map((c) => `<li>${c}</li>`).join('')}
      ${second && second.score > 50 ? coreClaimsMap[second.key].slice(0, 1).map((c) => `<li style="color:#666; font-style:italic;">${labels.compatiblePrefix}${c}</li>`).join('') : ''}
    </ul></div>`;

  deepHtml += `<div class="insight-card">
    <h3>${labels.tensionHeading}</h3>
    <p>${blindSpotMap[top.key]}</p>
    <p><strong>${labels.otherTensionLabel}</strong>可将“${tension.tenseName}”作为对照阅读。这些传统可能在部分问题上有分歧，也可能重叠；本站固定配对不证明它们必须相互排斥。</p>
    <p><strong>${labels.allyLabel}</strong>“${tension.allyName}”是本站预设的对照阅读方向；是否兼容要看具体主张，不能由分数确定。</p>
    </div>`;

  const contradictions: { text: string; score: number }[] = [];
  const strongAgrees: { text: string; score: number }[] = [];
  for (const q of questions) {
    const sc = answers[q.id];
    if (sc !== undefined) {
      if (sc <= 2 && q.category === top.key) {
        contradictions.push({ text: `${q.text.substring(0, 70)}…`, score: sc });
      } else if (sc >= 4 && q.category === lowest.key) {
        strongAgrees.push({ text: `${q.text.substring(0, 70)}…`, score: sc });
      }
    }
  }
  deepHtml += `<div class="insight-card"><h3>${labels.overflowHeading}</h3>`;
  if (contradictions.length > 0) {
    deepHtml += `<p><strong>${labels.dissentLabel}</strong>尽管整体倾向“${top.name}”，您在该流派的以下议题上表现出明确的保留（甚至抵触），这只能说明您对这些表述的回答与整体不同，不能评价思辨能力：</p>
      <ul style="margin:0; padding-left:20px; line-height:2; color:#164e63;">
        ${contradictions.slice(0, 4).map((c) => `<li>“${c.text}”（${labels.scoreLabel}${c.score} / 6）</li>`).join('')}
      </ul>`;
  } else {
    deepHtml += `<p><strong>${labels.consistentLabel}</strong>本页所列的“${top.name}”题目均未触发“内部异见”提示；这不证明完全认同或长期稳定。</p>`;
  }
  if (strongAgrees.length > 0) {
    deepHtml += `<p style="margin-top:16px;"><strong>${labels.overflowLabel}</strong>值得注意的是，您在整体得分最低的“${lowest.name}”中，仍对以下议题表示较高认同。这些题目可能提示您对该流派并非完全排斥：</p>
      <ul style="margin:0; padding-left:20px; line-height:2; color:#164e63;">
        ${strongAgrees.slice(0, 3).map((c) => `<li>“${c.text}”（${labels.scoreLabel}${c.score} / 6）</li>`).join('')}
      </ul>`;
  }
  deepHtml += `</div>`;

  deepHtml += `<div class="insight-card">
    <h3>${labels.contrastHeading}</h3>
    <p>您得分最低的流派是“<strong>${lowest.name}</strong>”（${lowest.score}%）。该流派的核心认识论主张是：${epistemologyMap[lowest.key]}</p>
    <strong>${labels.lowWhyLabel}</strong>低分原因不能由本页确定。以下是供您核对的可能问题，并非对您的判断——${bundle.lowWhy[lowest.key] || ''}
    <p><strong>${labels.extendLabel}</strong>阅读该流派的一手文本往往会发现，其内部主张比本页题目呈现的更丰富。建议从以下切入点开始阅读：${bundle.lowRec[lowest.key] || ''}</p>
  </div>`;

  const tableRows = normalized
    .map(
      (item, idx) =>
        `<tr><td>${idx + 1}</td><td><strong>${item.name}</strong></td><td>${item.score}%</td><td>${percentageLevel(item.score, percentageLevels)}</td><td style="font-size:0.9em; line-height:1.5;">${item.desc}</td></tr>`,
    )
    .join('');
  const sectionScoresHtml = enhanceResultTablesHtml(`<h3>${labels.tableHeading}</h3><table><thead><tr>${labels.tableHeaders.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${tableRows}</tbody></table>`, labels.tableHeaders);

  const reflectQ = questions
    .filter((q) => q.category === top.key && answers[q.id] !== undefined)
    .sort((a, b) => answers[a.id] - answers[b.id])[0];

  const suggestionsHtml = renderReflectionActionsHtml(
    [
      { title: labels.suggestions.s1Title, text: labels.suggestions.s1Text.replace('{top}', top.name) },
      { title: labels.suggestions.s2Title, text: labels.suggestions.s2Text.replace('{lowest}', lowest.name) },
      { title: labels.suggestions.s3Title, text: labels.suggestions.s3Text.replace('{top}', top.name) },
      {
        title: labels.suggestions.s4Title,
        text: reflectQ
          ? labels.suggestions.s4WithQ
              .replace('{text}', reflectQ.text)
              .replace('{score}', String(answers[reflectQ.id]))
          : labels.suggestions.s4WithoutQ,
      },
      { title: labels.suggestions.s5Title, text: labels.suggestions.s5Text },
    ],
    labels.reflectionHeading,
  );

  return {
    scoreSummaryHtml,
    typeJudgmentHtml,
    currentProfileHtml,
    mainInterpretationHtml,
    detailedAnalysisHtml: deepHtml,
    sectionScoresHtml,
    suggestionsHtml,
    radar: {
      labels: normalized.map((d) => d.name.split('/')[0]),
      values: normalized.map((d) => d.score),
      datasetLabel: labels.radarDatasetLabel,
      max: 100,
    },
  };
}
