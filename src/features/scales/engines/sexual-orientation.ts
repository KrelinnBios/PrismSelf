import type { ScaleComputedResult } from '../types';
import { createResultDimensionHeaderHtml, renderReflectionActionsHtml, renderResultSummaryHtml, enhanceResultTablesHtml } from './shared';

export interface SexualOrientationUiStrings {
  levels: {
    veryHigh: string;
    high: string;
    mid: string;
    low: string;
    veryLow: string;
  };
  intensities: {
    veryStrong: string;
    strong: string;
    moderate: string;
    weak: string;
    faint: string;
  };
  radarLabels: [string, string, string, string, string, string];
  radarDatasetLabel: string;
  directionShort: { women: string; men: string; nonbinary: string };
  directionFull: { women: string; men: string; nonbinary: string };
  summaryMetricLabels: [string, string, string];
  deepGuidance: [string, string, string][];
}

export const SEXUAL_ORIENTATION_DEFAULT_UI: SexualOrientationUiStrings = {
  levels: {
    veryHigh: '很高',
    high: '较高',
    mid: '中等',
    low: '偏低',
    veryLow: '很低',
  },
  intensities: {
    veryStrong: '非常强烈',
    strong: '中等偏强',
    moderate: '中等',
    weak: '中等偏弱',
    faint: '微弱',
  },
  radarLabels: ['女性方向', '男性方向', '非二元方向', '身体/气质触发', '以人为中心', '无性谱系线索'],
  radarDatasetLabel: '性吸引结构',
  directionShort: {
    women: '女性方向',
    men: '男性方向',
    nonbinary: '非二元方向',
  },
  directionFull: {
    women: '女性/女性气质',
    men: '男性/男性气质',
    nonbinary: '非二元/中性/混合表达',
  },
  summaryMetricLabels: ['三个方向均值', '相对突出方向', '辨别清晰度'],
  deepGuidance: [
    [
      '方向均分内部可能同时包含“会不会被纳入范围”“多久出现一次”和“被什么线索触发”。均分相同的人，实际模式也可能完全不同。',
      '低分可能表示确实缺少该方向，也可能来自整体性吸引偏低、偏好类型很窄或现实接触有限。',
      '回想最近三次与女性相关的强烈感受，分别标记是欣赏、浪漫心动、感官亲近还是性接触冲动。',
    ],
    [
      '男性方向尤其容易受到“应该喜欢男性”或“不能喜欢男性”等脚本影响，自发性线索通常比为了验证身份而刻意思考更有参考价值。',
      '把敬佩、竞争、害怕、想被认可和明确的性欲望分开；它们都可能带来强烈身体反应。',
      '比较对男性的自发幻想、关系脚本与实际触碰想象是否指向同一个结论。',
    ],
    [
      '这一分数同时受现实接触机会与具体表达影响。支持多元性别、欣赏中性风格，并不自动等于性吸引。',
      '低分不能直接解释为排斥非二元者；先确认是没有吸引、没有样本，还是题目中的表达并非您的触发类型。',
      '遇到难以立即二分的人时，记录吸引是否在知道身份前已经出现，以及知道身份后有没有变化。',
    ],
    [
      '高分说明具体身体与表达线索很重要，不等于您必须偏好某种固定身体，也不代表对不符合偏好的人作价值判断。',
      '低分既可能表示您更看身份、关系或个体，也可能只是整体性吸引较少。',
      '分栏记录声音、姿态、气味、身体性征或互动方式，区分“觉得好看”和“真正点燃性欲望”。',
    ],
    [
      '以人为中心描述的是吸引怎样围绕具体的人形成，不是“对所有性别、所有人都会有吸引”。',
      '高分可能接近泛性恋式体验，也可能只是说明标签退居次要；仍需结合三个方向和整体频率判断。',
      '比较哪类经历更常见：先因性别类别产生兴趣，还是相处后因具体互动才出现吸引。',
    ],
    [
      '无性恋谱系线索需要区分四种路径：整体很少、审美与性分离、低频／微弱，以及深度连接后才出现。',
      '本表只能提示宽泛谱系位置，不能单凭这一均分区分无性恋、灰性恋或半性恋。',
      '优先观察第 54 至 57 题谁更高，再结合无性恋谱系量表继续查看具体位置。',
    ],
    [
      '高分不会让您的吸引失效，而是提示自我报告可能混入掩饰、迎合、否认或安全策略。',
      '外部压力既可能压低某个方向，也可能让您为了符合期待而高估另一个方向。',
      '在确保安全的前提下，分别写下“没有后果时会怎么感受”和“现实中会怎么选择”。',
    ],
    [
      '清晰度反映您能否拆分不同体验，不是性吸引本身的强弱。低分时，对方向的结论应更留余地，以描述为主。',
      '幻想内容、性经历和伴侣性别都可能与现实吸引方向不完全一致。',
      '用想看、想恋爱、想依偎、想性接触、想被认可五栏记录同一对象，查看哪些冲动真正出现。',
    ],
    [
      '高分表示您偏好比例化、条件化或开放叙述，不等于取向一定流动；低分表示您更需要稳定名称，也不等于不允许变化。',
      '标签的作用是帮助理解、沟通和找到社群，不需要反过来要求每次经历都完美符合定义。',
      '尝试先写一句不含身份名词的描述，再判断哪个标签最接近、是否需要保留例外。',
    ],
  ],
};

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function avg(scores: Record<string, number>, nums: number[]): number {
  return mean(nums.map((num) => scores[`q${num}`]));
}

function getLevel(score: number, ui: SexualOrientationUiStrings): string {
  if (score >= 4.0) return ui.levels.veryHigh;
  if (score >= 3.0) return ui.levels.high;
  if (score >= 2.0) return ui.levels.mid;
  if (score >= 1.0) return ui.levels.low;
  return ui.levels.veryLow;
}

function getIntensityText(score: number, ui: SexualOrientationUiStrings): string {
  if (score >= 4.5) return ui.intensities.veryStrong;
  if (score >= 3.5) return ui.intensities.strong;
  if (score >= 2.5) return ui.intensities.moderate;
  if (score >= 1.5) return ui.intensities.weak;
  return ui.intensities.faint;
}

export function computeSexualOrientationResult(
  answersRaw: Record<string, string>,
  ui: SexualOrientationUiStrings = SEXUAL_ORIENTATION_DEFAULT_UI,
): ScaleComputedResult {
  const scores: Record<string, number> = {};
  for (let i = 1; i <= 60; i += 1) {
    scores[`q${i}`] = parseInt(answersRaw[`q${i}`], 10);
  }

  const avgWomen = avg(scores, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const avgMen = avg(scores, [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]);
  const avgNb = avg(scores, [25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36]);
  const maxAvg = Math.max(avgWomen, avgMen, avgNb);
  const embodiedSpecificity = avg(scores, [37, 38, 39, 40, 42, 43, 44]);
  const personCenteredAttraction = avg(scores, [39, 41, 43, 44]);
  const socialPressure = avg(scores, [45, 46, 47, 48]);
  const aceSpectrumSignal = avg(scores, [54, 55, 56, 57]);
  const conditionalAttraction = avg(scores, [56, 57]);
  const overallSexualAttraction = mean([
    avgWomen,
    avgMen,
    avgNb,
    embodiedSpecificity,
    personCenteredAttraction,
  ]);
  const distinctionClarity = avg(scores, [49, 50, 51, 52, 53]);
  const labelFlexibility = avg(scores, [58, 59, 60]);
  const lowFrequencyClear = scores.q58;

  // Label selection
  let label: { title: string; desc: string };
  if (
    overallSexualAttraction < 1.5 ||
    (maxAvg < 1.2 && embodiedSpecificity < 1.5) ||
    (maxAvg < 1.8 && aceSpectrumSignal >= 3.4)
  ) {
    label = {
      title: '无性恋谱系倾向',
      desc: '您的性别相关吸引、身体性征吸引和气质触发线索整体都偏低，且无性恋谱系线索较明显。这并不表示您不能有浪漫、审美、情感或感官亲密需求，而是说明“想与他人发生性接触”的内在吸引可能很少、甚至几乎不出现。',
    };
  } else if (aceSpectrumSignal >= 3.6 && overallSexualAttraction < 2.4) {
    label = {
      title: '灰性恋／条件性吸引倾向',
      desc: '您的性吸引并非完全缺席，但整体强度、频率或自发性偏低，可能更依赖特定条件、深度情感联结或少数明确对象。建议结合无性恋谱系量表进一步区分灰性恋、半性恋或其他条件性吸引模式。',
    };
  } else {
    const active: string[] = [];
    if (avgWomen >= 2.6) active.push('women');
    if (avgMen >= 2.6) active.push('men');
    if (avgNb >= 2.6) active.push('nb');
    const panish = personCenteredAttraction >= 3.6;
    const strongEmbodied = embodiedSpecificity >= 3.6;
    const questioning = labelFlexibility >= 3.8;
    const fluid = lowFrequencyClear >= 4 || conditionalAttraction >= 3.6;

    if (active.length === 0) {
      label = {
        title: '性吸引方向暂不清晰',
        desc: '您对女性/女性气质、男性/男性气质、非二元/中性混合表达的评分都未明显高于中位水平。可能是性吸引本身较少、体验较低频，或仍在辨别不同吸引类型。',
      };
    } else if (active.length === 1) {
      const g = active[0];
      const targetName =
        g === 'women'
          ? ui.directionFull.women
          : g === 'men'
            ? ui.directionFull.men
            : ui.directionFull.nonbinary;
      const notes = [
        questioning ? '您也更适合用开放或比例化语言描述自己。' : '',
        fluid ? '您的吸引可能较少出现、依赖特定条件或集中在某些阶段。' : '',
      ]
        .filter(Boolean)
        .join('');
      label = {
        title: `${targetName}单向倾向`,
        desc: `您的评分显示性吸引主要集中在${targetName}，其他方向相对较弱。${panish ? '不过您在“更看具体的人/气质/互动”上也较高，说明这个单向倾向未必是僵硬的身份筛选。' : ''}${strongEmbodied ? '您的身体性征或气质触发点也较明显，建议进一步记录具体是什么线索在起作用。' : ''}${notes}`,
      };
    } else {
      const targets: string[] = [];
      if (active.includes('women')) targets.push(ui.directionFull.women);
      if (active.includes('men')) targets.push(ui.directionFull.men);
      if (active.includes('nb')) targets.push(ui.directionFull.nonbinary);
      const title = panish
        ? '泛性恋／不限性别倾向'
        : active.includes('nb')
          ? '多性恋倾向'
          : '双性恋倾向';
      const notes = [
        questioning ? '您仍可能更适合开放标签。' : '',
        fluid ? '您的体验也可能较少出现、依赖特定条件或随阶段流动。' : '',
      ]
        .filter(Boolean)
        .join('');
      label = {
        title,
        desc: `您的评分显示性吸引可能同时指向${targets.join('、')}。${panish ? '性别标签不是您的第一筛选条件，触发了本站“不限性别”的提示，但这一题组不足以区分双性恋和泛性恋。' : '不同方向强度不对称也很常见，并不影响多向取向的成立。'}${strongEmbodied ? '同时，身体性征或气质触发点对您可能很重要。' : ''}${notes}`,
      };
    }
  }

  const ranking = [
    { key: 'women', name: ui.directionFull.women, short: ui.directionShort.women, score: avgWomen },
    { key: 'men', name: ui.directionFull.men, short: ui.directionShort.men, score: avgMen },
    {
      key: 'nonbinary',
      name: ui.directionFull.nonbinary,
      short: ui.directionShort.nonbinary,
      score: avgNb,
    },
  ].sort((a, b) => b.score - a.score);

  const directionAverage = mean([avgWomen, avgMen, avgNb]);
  const orientationOverview =
    '本站预设规则显示“' +
    label.title +
    '”的阅读提示；没有群体常模或身份识别效度。' +
    label.desc +
    '请结合吸引频率、触发条件和三个方向的相对差异阅读，结果不能替您决定身份标签。';

  const { scoreSummaryHtml, typeJudgmentHtml } = renderResultSummaryHtml({
    title: label.title,
    metrics: [
      { label: ui.summaryMetricLabels[0], value: `${directionAverage.toFixed(1)} / 5.0` },
      {
        label: ui.summaryMetricLabels[1],
        value: `${ranking[0].short} ${ranking[0].score.toFixed(1)}`,
      },
      {
        label: ui.summaryMetricLabels[2],
        value: `${distinctionClarity.toFixed(1)} · ${getLevel(distinctionClarity, ui)}`,
      },
    ],
    lead: orientationOverview,
  });

  const top = ranking[0];
  const second = ranking[1];
  const gap = top.score - second.score;
  const directionPattern =
    top.score < 1.5
      ? '三个方向的性吸引线索整体都较少。此时更值得先观察整体性吸引的频率、条件和无性恋谱系线索，而不是勉强比较哪个方向更高。'
      : gap < 0.35
        ? `三个方向之间的差距较小，${top.name}与${second.name}都进入了您的相对高位。多向吸引并不要求各方向完全对称，比例不同仍可能构成稳定模式。`
        : second.score >= 2.6
          ? `${top.name}相对最突出，但${second.name}同样有清楚线索。您的结构更像有主次的多向吸引，而不是只能归入单一方向。`
          : `${top.name}明显高于另外两个方向，当前作答呈现较清楚的主方向。仍需结合具体触发点与社会脚本压力，判断这种差异来自稳定吸引、接触机会还是压抑影响。`;

  const pressureNote =
    socialPressure >= 3.6
      ? '<p><strong>需要额外留意：</strong>您在社会期待相关题目上评分较高。阅读方向差异时，可分别记录幻想、身体反应与主观意愿，不以其中一项替代吸引，同时允许“暂时看不清”存在。</p>'
      : '<p><strong>结果稳定性：</strong>社会期待相关题目评分较低，不能证明其实际影响有限，但现实接触机会、关系状态与近期压力仍可能影响作答。</p>';

  const currentProfileHtml = `<div class="insight-card">
    <h3>一、当前画像与阅读边界</h3>
    <p><strong>当前倾向描述：</strong>${label.title}</p>
    <p><strong>您的具体表现：</strong></p>
    <ul>
      <li><strong>方向结构：</strong>${directionPattern}</li>
      <li><strong>频率与条件：</strong>${aceSpectrumSignal >= 3.6 ? '低频、微弱或条件性线索较突出，需要把“有没有方向”和“整体出现得多不多”分开理解。' : '相关题目没有触发本站提示，不能据此排除无性恋谱系身份或确认真实吸引范围。'}</li>
      <li><strong>触发方式：</strong>${personCenteredAttraction >= 3.6 ? '您更看具体的人、气质与互动，性别类别未必是第一筛选条件。' : embodiedSpecificity >= 3.6 ? '身体性征、声音、姿态或气质等具体线索对吸引是否出现较重要。' : '身份类别与具体触发点都未形成绝对主导，当前模式更适合结合情境继续观察。'}</li>
    </ul>
    <p><strong>重要澄清：</strong>本页的权重与分界未经验证，题组混合性别认同、表达与身体线索，不能据此区分双性恋、泛性恋或多性恋。分数描述的是您的作答模式，不会证明、否定或替您决定身份。性吸引、浪漫吸引、审美吸引、性行为经历和关系选择是不同维度；标签可以使用，也可以暂缓。</p>
    ${pressureNote}
  </div>`;

  const frequencyReading =
    aceSpectrumSignal >= 3.6
      ? '方向分数需要和低频、微弱或条件性线索一起读：某个方向相对最高，不等于性吸引会经常出现。'
      : '整体低频或条件性线索不突出，三个方向之间的差异更适合作为当前性吸引范围的主要参考。';
  const triggerReading =
    personCenteredAttraction >= 3.6
      ? '您对具体的人与互动相关题目评分较高，这不证明它们更能预测吸引；“不限性别”仍不等于会被所有人吸引。'
      : embodiedSpecificity >= 3.6
        ? '身体性征、声音、姿态或性别气质是较重要触发点，同一性别内部也可能出现很大的吸引差异。'
        : '性别类别与具体身体／互动线索都没有绝对主导，建议继续记录吸引发生时的实际触发条件。';
  const calibrationReading =
    socialPressure >= 3.6
      ? '社会期待或压抑影响较高，当前结果更适合作为待校准的线索。先比较自发幻想、身体反应与真实靠近冲动，再考虑标签。'
      : distinctionClarity < 2.6
        ? '外部压力并不突出，但不同吸引类型的边界仍较模糊。先拆分“想看、想恋爱、想拥抱、想性接触”，会比立即选标签更可靠。'
        : '社会期待相关题目评分较低，不能证明其实际影响有限，且吸引类型辨别较清楚；当前结构只记录这次回答，不能证明长期稳定或决定身份。';

  const mainInterpretationHtml = `<div class="insight-card">
    <h3>二、吸引方向的相对结构</h3>
    <p>${directionPattern}</p>
    <div class="direction-ranking">
      ${ranking.map((item, index) => `<div class="direction-rank-item"><span>相对第 ${index + 1} 位</span><strong>${item.name}</strong><small>${item.score.toFixed(1)} / 5.0 · ${getLevel(item.score, ui)}</small></div>`).join('')}
    </div>
    <p class="result-data-note">这里比较的是您自己的三个方向，而不是与他人比较排名。较低方向不等于排斥，较高方向也不等于必须采用某个标签。</p>
    <div class="orientation-cross-grid">
      <div class="orientation-cross-card"><strong>方向 × 频率</strong><p>${frequencyReading}</p></div>
      <div class="orientation-cross-card"><strong>性别 × 具体触发</strong><p>${triggerReading}</p></div>
      <div class="orientation-cross-card"><strong>清晰度 × 外部压力</strong><p>${calibrationReading}</p></div>
      <div class="orientation-cross-card"><strong>吸引 × 现实选择</strong><p>性经历、伴侣性别、是否愿意行动和关系选择都受机会、安全与价值观影响，不能单独反推出性取向。</p></div>
    </div>
  </div>`;

  const cardData = [
    {
      index: '1',
      title: '女性/女性气质相关性吸引',
      score: avgWomen,
      body:
        avgWomen >= 3.2
          ? '女性、女性气质或女性相关线索明显进入您的性吸引范围，且并非偶发。'
          : avgWomen >= 2.0
            ? '女性/女性气质相关吸引存在，但可能更依赖具体情境、类型或关系互动。'
            : '女性/女性气质相关吸引整体较弱，可能偏向其他方向，或整体性吸引较低。',
      details: `<ul><li>自发幻想：第 2 题 ${scores.q2}/5</li><li>女性是否进入性吸引范围：第 3 题 ${scores.q3}/5</li><li>女性化身体/气质线索：第 4 题 ${scores.q4}/5</li><li>总体情绪基调：第 12 题 ${scores.q12}/5</li></ul>`,
    },
    {
      index: '2',
      title: '男性/男性气质相关性吸引',
      score: avgMen,
      body:
        avgMen >= 3.2
          ? '男性、男性气质或男性相关线索明显进入您的性吸引范围，且并非偶发。'
          : avgMen >= 2.0
            ? '男性/男性气质相关吸引存在，但可能更依赖特定类型、回应信号或情境。'
            : '男性/男性气质相关吸引整体较弱；若社会脚本压力高，可特别留意是否有高估或压低。',
      details: `<ul><li>自发幻想：第 14 题 ${scores.q14}/5</li><li>男性是否进入性吸引范围：第 15 题 ${scores.q15}/5</li><li>男性化身体/气质线索：第 16 题 ${scores.q16}/5</li><li>总体情绪基调：第 24 题 ${scores.q24}/5</li></ul>`,
    },
    {
      index: '3',
      title: '非二元/中性/混合表达相关性吸引',
      score: avgNb,
      body:
        avgNb >= 3.2
          ? '您的性吸引范围明显覆盖非二元、中性或混合表达对象。'
          : avgNb >= 2.0
            ? '您可能对非二元/中性/混合表达有一定开放度，但强度受接触机会和具体表达影响。'
            : '此维度偏低不必直接理解为排除某个方向，也可能只是现实中接触或线索不足。',
      details: `<ul><li>中性/混合表达：第 26 题 ${scores.q26}/5</li><li>不先归类性别：第 34 题 ${scores.q34}/5</li><li>频率线索：第 30 题 ${scores.q30}/5</li><li>总体情绪基调：第 36 题 ${scores.q36}/5</li></ul>`,
    },
    {
      index: '4',
      title: '身体性征、性别气质与具体触发点',
      score: embodiedSpecificity,
      body:
        embodiedSpecificity >= 3.6
          ? '您的性吸引明显受身体性征、性别气质、声音、姿态、动作或互动方式影响。'
          : embodiedSpecificity >= 2.4
            ? '您可能既会参考身份标签，也会参考身体/气质/互动等具体线索。'
            : '身体性征或气质触发点在您的性吸引结构中可能不是主轴，或整体性吸引本来就较低。',
      details: `<ul><li>身体性征影响：第 37 题 ${scores.q37}/5</li><li>性别气质影响：第 38 题 ${scores.q38}/5</li><li>声音/气味/姿态影响：第 39 题 ${scores.q39}/5</li><li>标签之外的触发：第 43 题 ${scores.q43}/5</li></ul>`,
    },
    {
      index: '5',
      title: '更看具体的人与互动',
      score: personCenteredAttraction,
      body:
        personCenteredAttraction >= 3.6
          ? '性别类别通常不是您的第一筛选条件，具体的人、互动张力、气质与关系感受更能预测吸引。'
          : personCenteredAttraction >= 2.4
            ? '您会同时参考性别类别与具体互动，两者都不是绝对条件。'
            : '性别或身体线索可能比相处后的个体互动更早进入您的吸引判断。',
      details: `<ul><li>声音／姿态等具体线索：第 39 题 ${scores.q39}/5</li><li>更看具体的人：第 41 题 ${scores.q41}/5</li><li>标签之外仍可能触发：第 43 题 ${scores.q43}/5</li><li>身体反应先于身份分类：第 44 题 ${scores.q44}/5</li></ul>`,
    },
    {
      index: '6',
      title: '无性恋谱系线索',
      score: aceSpectrumSignal,
      body:
        aceSpectrumSignal >= 3.6
          ? '您有明显无性恋谱系线索：性吸引可能整体少、弱、低频、条件性强，或需要深度情感联结才出现。'
          : aceSpectrumSignal >= 2.4
            ? '您可能有部分低频或条件性吸引线索，但仍需结合前三个方向维度一起看。'
            : '无性恋谱系线索不突出，若前三个方向维度有明显高分，可优先理解为性吸引方向差异。',
      details: `<ul><li>很少对任何性别/性征/气质产生性吸引：第 54 题 ${scores.q54}/5</li><li>审美强但性吸引弱：第 55 题 ${scores.q55}/5</li><li>低频/微弱/条件性：第 56 题 ${scores.q56}/5</li><li>深度情感后才可能出现：第 57 题 ${scores.q57}/5</li></ul>`,
    },
    {
      index: '7',
      title: '社会脚本压力与压抑影响',
      score: socialPressure,
      body:
        socialPressure >= 3.6
          ? '外部评价、家庭/同伴期待或内化偏见可能正在干扰您的取向判断。建议优先参考身体反应、自发幻想和想触碰的冲动。'
          : '外部压力对结果的干扰相对有限，您的方向判断通常更稳定。',
      details: `<ul><li>社会期待影响：第 45 题 ${scores.q45}/5</li><li>“应该喜欢”脚本：第 46 题 ${scores.q46}/5</li><li>压抑/否认：第 47 题 ${scores.q47}/5</li><li>去除外部评价后更清楚：第 48 题 ${scores.q48}/5</li></ul>`,
    },
    {
      index: '8',
      title: '吸引类型辨别清晰度',
      score: distinctionClarity,
      body:
        distinctionClarity >= 3.6
          ? '您较能区分性吸引、浪漫吸引、审美吸引、感官吸引、幻想与经历，结果可信度更高。'
          : '您可能仍在辨别不同吸引类型。建议把具体体验分成“想看、想靠近、想恋爱、想性接触”等项目记录。',
      details: `<ul><li>经历与取向分开：第 49 题 ${scores.q49}/5</li><li>幻想与现实分开：第 50 题 ${scores.q50}/5</li><li>浪漫与性分开：第 51 题 ${scores.q51}/5</li><li>审美与性分开：第 52 题 ${scores.q52}/5</li><li>感官与性分开：第 53 题 ${scores.q53}/5</li></ul>`,
    },
    {
      index: '9',
      title: '标签整合与开放描述',
      score: labelFlexibility,
      body:
        labelFlexibility >= 3.6
          ? '您更适合用比例、倾向、条件和开放标签描述自己，而不是只用单一标签概括。'
          : '您可能更需要一个相对稳定的标签，再用分量表细节修正它。',
      details: `<ul><li>低频但明确：第 58 题 ${scores.q58}/5</li><li>证据标准：第 59 题 ${scores.q59}/5</li><li>结果用于理解而非固定：第 60 题 ${scores.q60}/5</li></ul>`,
    },
  ];

  const detailedAnalysisHtml =
    `<h3 class="result-section-heading">三、九项线索的细读</h3>
    <p class="result-data-note">以下把方向、身体与气质触发点、无性恋谱系线索、外部压力、辨别清晰度和标签整合分开呈现。维度之间可以同时成立，不应彼此替代。</p>` +
    cardData
      .map((card, idx) => {
        const g = ui.deepGuidance[idx];
        const header = createResultDimensionHeaderHtml({
          index: card.index,
          title: card.title,
          score: card.score,
          level: `${getIntensityText(card.score, ui)} · ${getLevel(card.score, ui)}`,
        });
        return `<div class="insight-card result-dimension-card">
          ${header}
          <p><strong>当前解读：</strong>${card.body}</p>
          ${card.details}
          <div><p><strong>怎样理解：</strong>${g[0]}</p><p><strong>需要校准：</strong>${g[1]}</p><p><strong>继续观察：</strong>${g[2]}</p></div>
        </div>`;
      })
      .join('');

  const obsRow = (group: string, name: string, score: number, interpretation: string, checkpoint: string) =>
    `<tr>
      <td class="observation-dimension"><small>${group}</small><strong>${name}</strong></td>
      <td class="observation-score"><strong>${score.toFixed(1)}</strong><span>${getLevel(score, ui)}</span></td>
      <td>${interpretation}</td>
      <td>${checkpoint}</td>
    </tr>`;

  const tableHeaders = ['观察维度', '分数与位置', '当前线索', '建议核对'];
  const sectionScoresHtml = enhanceResultTablesHtml(`<h3 class="result-section-heading">四、九项观察数据</h3>
    <table class="observation-table">
      <colgroup><col><col><col><col></colgroup>
      <thead><tr>${tableHeaders.map((label) => `<th>${label}</th>`).join('')}</tr></thead>
      <tbody>
        ${obsRow('方向线索', '女性/女性气质相关性吸引', avgWomen, avgWomen >= 3.2 ? '女性相关题组的回答符合程度较高；题目混合性别与气质线索，不能据此确定吸引对象的性别或吸引的稳定性。' : avgWomen >= 2 ? '女性相关题组的回答符合程度处于本站中间分段，具体对应哪些体验需逐题核对。' : '女性相关题组的回答符合程度较低，不能据此排除吸引或判断其稳定性。', '对照自发幻想、想发生性接触的冲动与具体身体/气质线索，避免只凭审美欣赏判断。')}
        ${obsRow('方向线索', '男性/男性气质相关性吸引', avgMen, avgMen >= 3.2 ? '男性相关题组的回答符合程度较高；题目混合性别与气质线索，不能据此确定吸引对象的性别或吸引的稳定性。' : avgMen >= 2 ? '男性相关题组的回答符合程度处于本站中间分段，具体对应哪些体验需逐题核对。' : '男性相关题组的回答符合程度较低，不能据此排除吸引或判断其稳定性。', '比较主动幻想、真实靠近冲动和身体反应，并留意社会期待是否造成高估或压低。')}
        ${obsRow('方向线索', '非二元/中性/混合表达相关性吸引', avgNb, avgNb >= 3.2 ? '非二元、中性或混合表达明确进入您的性吸引范围。' : avgNb >= 2 ? '存在一定开放度，强度可能受具体表达与接触机会影响。' : '当前相关线索较少，也可能与现实接触样本有限有关。', '把“未遇到合适对象”与“明确没有性吸引”分开记录，不用单次接触替代长期模式。')}
        ${obsRow('触发方式', '身体性征/性别气质触发点', embodiedSpecificity, embodiedSpecificity >= 3.6 ? '身体性征、声音、姿态或气质是较明确的性吸引触发源。' : embodiedSpecificity >= 2.4 ? '身份类别与具体身体/气质线索都可能参与触发。' : '具体身体或气质线索目前不是主要触发轴，或整体性吸引较低。', '记录真正引发性冲动的线索，而不是事后根据对象身份补充解释。')}
        ${obsRow('触发方式', '更看具体的人/互动', personCenteredAttraction, personCenteredAttraction >= 3.6 ? '具体的人、互动张力与关系感受比性别分类更能预测吸引。' : personCenteredAttraction >= 2.4 ? '您会同时参考对象身份和具体互动，两者都不是绝对条件。' : '性别或身体线索可能比个体互动更早进入判断。', '比较“先被类别吸引”和“相处后才出现吸引”两类经验，确认哪一种更常见。')}
        ${obsRow('频率与条件', '无性恋谱系线索', aceSpectrumSignal, aceSpectrumSignal >= 3.6 ? '低频、微弱、条件性或需要深度连接后才出现的线索较突出。' : aceSpectrumSignal >= 2.4 ? '有部分低频或条件性体验，需要与方向分数一起判断。' : '整体低频或条件性线索不突出，方向差异更值得优先观察。', '分别记录“是否有方向”“多久出现一次”“需要什么条件”，不要把频率低直接等同于没有方向。')}
        ${obsRow('校准因素', '社会脚本压力/压抑影响', socialPressure, socialPressure >= 3.6 ? '家庭、同伴或内化期待可能明显干扰您对吸引方向的判断。' : socialPressure >= 2.4 ? '外部脚本可能在部分场景影响表达或自我解释。' : '外部评价对当前判断的干扰相对有限。', '设想没有评价与后果时您会靠近谁，再与现实选择比较；安全风险始终优先。')}
        ${obsRow('识别能力', '吸引类型辨别清晰度', distinctionClarity, distinctionClarity >= 3.6 ? '较能区分性、浪漫、审美、感官吸引以及幻想和经历。' : distinctionClarity >= 2.4 ? '能做部分区分，但某些“喜欢”仍可能混合多种体验。' : '不同吸引类型的边界目前较模糊，方向分数需要谨慎阅读。', '用“想看、想靠近、想恋爱、想性接触、想被认可”五栏记录具体对象。')}
        ${obsRow('叙述方式', '标签弹性与叙述偏好', labelFlexibility, labelFlexibility >= 3.6 ? '比例、条件和开放标签可能比单一固定标签更贴合您的体验。' : labelFlexibility >= 2.4 ? '您可以使用一个主标签，同时保留例外、比例与变化空间。' : '您目前更偏好稳定明确的标签或结论。', '尝试写一句不依赖身份名词的描述，例如“我主要被……吸引，但在……条件下也可能……”。')}
      </tbody>
    </table>
    <p class="result-data-note">方向、触发、清晰度和压力并不是同一种指标；表格用于并列观察，不用于相加得出“总取向分”。</p>`, tableHeaders);

  const attractionNote =
    overallSexualAttraction < 1.8 || aceSpectrumSignal >= 3.6
      ? '整体性吸引偏低、低频或较依赖条件时，方向判断也可能更难稳定。可以把性吸引与浪漫、审美、感官吸引分别记录，不必用一次结果证明身份。'
      : '记录性吸引在什么情境、对什么人、以什么方式出现，比反复追问“我到底是什么”更容易看见稳定模式。';
  const triggerNote =
    personCenteredAttraction >= 3.6
      ? '如果更看重具体的人、气质和互动，可以先使用“不限性别倾向”或“更看人本身”等描述，不必急着在多个标签之间二选一。'
      : '把身份类别和具体触发线索分开记录，例如身体特征、声音、气质、姿态、互动方式和关系安全感。';

  const suggestionsHtml = renderReflectionActionsHtml([
    { title: '分开记录不同吸引', text: attractionNote },
    { title: '观察具体触发条件', text: triggerNote },
    {
      title: '辨认外部期待的影响',
      text: '留意家庭期待、同伴评价和圈层标签是否影响了作答。若公开取向可能影响安全、住所、经济来源或重要关系，请优先保护自己。',
    },
    {
      title: '允许低频、条件性与不确定',
      text: '少见不等于不真实，依赖特定条件也不表示体验有误。可以使用“主要、也会、很少、需要情感联结、目前不确定”等描述。',
    },
    {
      title: '把结果当作阶段性地图',
      text: `本次结果较接近“${label.title}”的描述。它不是身份判决；经历、关系状态或自我理解变化后，可以重新作答并比较模式。`,
    },
  ]);

  return {
    scoreSummaryHtml,
    typeJudgmentHtml,
    currentProfileHtml,
    mainInterpretationHtml,
    detailedAnalysisHtml,
    sectionScoresHtml,
    suggestionsHtml,
    radar: {
      labels: [...ui.radarLabels],
      values: [
        avgWomen,
        avgMen,
        avgNb,
        embodiedSpecificity,
        personCenteredAttraction,
        aceSpectrumSignal,
      ],
      datasetLabel: ui.radarDatasetLabel,
      max: 5,
    },
  };
}
