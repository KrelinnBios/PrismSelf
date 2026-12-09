import type { ScaleComputedResult } from '../types';
import { createResultDimensionHeaderHtml, renderReflectionActionsHtml, renderResultSummaryHtml, enhanceResultTablesHtml } from './shared';

export interface LeaningsQuestion {
  id: number;
  category: string;
  text: string;
  weights: Record<string, number>;
}

export interface FeministConfig {
  categoriesMap: Record<string, { name: string; desc: string }>;
  categoryMaxScores: Record<string, number>;
  categoryMinScores: Record<string, number>;
  tensionMap: Record<string, { tenseName: string; allyName: string }>;
  activismMap: Record<string, string>;
  coreClaimsMap: Record<string, string[]>;
  booksMap: Record<string, { classics: string[]; contemporary: string[]; challenge: string[] }>;
  epistemologyMap: Record<string, string>;
  blindSpotMap: Record<string, string>;
  questions: LeaningsQuestion[];
}

export const FEMINIST_TENSIONS_ON_TOP: Record<string, string> = {
  liberal: '这一流派认为您所依赖的法律与市场框架本身就是父权资本主义的产物，形式平等不等于实质解放。',
  radical: '酷儿女权批评您可能将女性本质化，忽略性别流动性；自由女权则认为您对家庭和性的批判走得过远，忽略了个体能动性。',
  socialist: '自由女权担忧您对个体选择的轻视；文化女权则认为您的阶级分析框架未能充分重视女性特质本身的伦理价值。',
  intersectional: '自由女权认为交叉分析过于碎片化，难以形成有效政治联盟；激进女权则担心性别分析被稀释。',
  cultural: '酷儿女权指出您对女性特质的肯定可能恰恰巩固了父权制赋予的分类；社会主义女权认为这忽略了物质结构的决定作用。',
  queer: '激进女权认为解构主体会导致政治集结困难，在应对具体物质性暴力时力量有限；文化女权觉得您否定了真实存在的性别差异经验。',
  eco: '自由女权认为生态女权对技术的警惕妨碍了女性进入科技领域；社会主义女权认为单纯的生态叙事可能回避了阶级剥削的核心矛盾。',
  postcolonial: '自由女权认为文化相对主义有时成为庇护本土父权的借口；激进女权则担心后殖民视角使针对特定文化中性别暴力的批判丧失了立足点。',
};

export const FEMINIST_LOW_REC: Record<string, string> = {
  liberal: '《女权辩护》（沃斯通克拉夫特）——作为自由女权的奠基文本，重新理解平等的历史与多重含义。',
  radical: '《性政治》（米利特）——重新理解权力如何渗透日常关系与私领域。',
  socialist: '《凯列班与女巫》（费代里奇）——追溯资本主义原始积累与女性压迫之间的历史共谋。',
  intersectional: '《绘制边缘》（克伦肖）——通过具体法律案例理解交叉性的现实意涵。',
  cultural: '《不同的声音》（吉利根）——重新评估关怀伦理作为道德哲学资源的可能性。',
  queer: '《性别麻烦》（巴特勒）——挑战性别概念的自然化，理解表演性理论的政治含义。',
  eco: '《自然之死》（麦茜特）——追溯机械自然观的兴起与对女性及自然支配的深层关联。',
  postcolonial: '《在西方的目光下》（莫汉蒂）——正面挑战女权运动中的殖民主义认知模式。',
};

export const FEMINIST_LOW_WHY: Record<string, string> = {
  liberal: '您可能认为，仅仅修补规则而不触动结构，无法实现真正的解放。',
  radical: '您可能认为父权制高于一切的单一轴线分析有所不足，或不认同其对异性恋制度的系统批判。',
  socialist: '您可能不认为经济结构是压迫的决定性根源，或者认为文化、身体层面的变革同样不可化约。',
  intersectional: '您可能倾向于寻找更统一的压迫叙事，或认为过度细分会消解政治行动的集聚力。',
  cultural: '您可能担忧女性特质的本质化会反向强化刻板印象，或认为差异叙事本身是父权制的产物。',
  queer: '您可能认为解构主体在面对现实物质压迫时，缺乏足够的政治集结基础。',
  eco: '您可能对将女性与自然本质化联系的论述持审慎态度，或认为技术有潜力成为解放工具而非压迫装置。',
  postcolonial: '您可能认为文化相对主义有时为地方性的父权实践提供了庇护，或更偏向于普世性的人权框架。',
};

export const FEMINIST_HISTORY_LOC: Record<string, string> = {
  liberal: '自由女权主义根植于启蒙理性、法律平等和个人权利传统。该视角通常较重视政策可操作性和制度可见性，同时也需要回应结构批判对形式平等局限的提醒。',
  radical: '激进女权主义在 20 世纪 60-70 年代第二波女权运动中影响显著，强调私人领域和身体政治中的权力关系。该视角通常能揭示日常关系中的结构性问题，同时也需要处理差异经验和政策实践中的复杂边界。',
  socialist: '社会主义女权主义强调性别政治与阶级政治、再生产劳动之间的关联。您的立场在照护危机、平台劳动和公共服务讨论中具有较强解释力，同时也需要避免把文化和身体议题完全化约为经济结构。',
  intersectional: '克伦肖在 1989 年以黑人女性在反歧视法中的处境阐述交叉性；其背景也包括更早的黑人女性主义实践，不能归结为单一浪潮的贡献。您的立场接近当代女权研究中重要的分析框架，但也需要回应实践中如何形成共同议程和行动优先级的问题。',
  cultural: '文化/差异女权主义强调平等不应等同于同化，重视照护和关系价值。该视角可补充主流竞争性价值的不足，同时也需要持续区分价值重估与性别本质化。',
  queer: '酷儿理论在 90 年代的后结构主义思潮中兴起，以巴特勒的《性别麻烦》为标志性文本。您的立场接近女权主义与性别理论中的后结构方向，适合分析分类、规范和身份承认问题，同时也需要回应资源分配、统计和安全政策中的操作难题。',
  eco: '生态女权主义在环保运动和反支配伦理中发展起来。该视角可用于把气候、照护、身体和资源议题联系起来，同时也需要避免把女性与自然简单绑定。',
  postcolonial: '后殖民女权主义在去殖民化运动和全球南方女权思想中发展起来。该视角可提醒人们审查西方中心和跨国权力关系，同时也需要保留对在地父权和性别暴力的批判能力。',
};

export const FEMINIST_PRIMARY_READING: Record<string, string> = {
  liberal: '从沃斯通克拉夫特的理性平等论，到密尔的自由主义女权，再到当代的能力取径（努斯鲍姆），梳理该流派在三个世纪里如何回应批评、自我更新。',
  radical: '从米利特对性权力的命名，到费尔斯通对生殖技术的乌托邦想象，再到麦金农对法律的批判，追踪激进女权如何在坚持父权制优先性的前提下分化出多个支流。',
  socialist: '从恩格斯的家庭起源论，到哈特曼的双重体系论，再到费代里奇的共同体经济学，理解社会主义女权如何持续更新自身的经济分析工具。',
  intersectional: '从克伦肖的法律交叉性，到柯林斯的矩阵压迫论，再到当代的交叉性政策分析，思考交叉性如何从法律描述工具演变为完整的社会分析框架。',
  cultural: '从吉利根对科尔伯格道德发展理论的挑战，到诺丁斯的关怀伦理教育，再到当代对关怀经济的倡议，理解文化女权如何在差异即劣势与差异即资源之间寻找立足点。',
  queer: '从巴特勒对性别表演性的哲学论证，到塞吉维克的同性社会欲望分析，再到近年跨性别理论的发展，追踪酷儿理论如何在去稳定化的同时形成新的政治集结方式。',
  eco: '从麦茜特的历史考古，到普拉姆伍德的价值二元论批判，再到哈拉维的赛博女权主义，理解生态女权如何在本质主义与后人类主义之间的张力中演进。',
  postcolonial: '从莫汉蒂对第三世界女性的话语分析，到斯皮瓦克的庶民研究，再到当代的去殖民女权行动主义，追踪后殖民女权如何在批判帝国主义的同时处理本地父权的复杂性。',
};

export interface FeministUiBundle {
  config: FeministConfig;
  tensionsOnTop: Record<string, string>;
  lowRec: Record<string, string>;
  lowWhy: Record<string, string>;
  historyLoc: Record<string, string>;
  primaryReading: Record<string, string>;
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
    historyLabel: string;
    spreadNote: string;
    mainHeading: string;
    activismLabel: string;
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
      s2Title: string;
      s2Text: string;
      s3Title: string;
      s3Text: string;
      s4Title: string;
      s4Text: string;
      s5Title: string;
      s5WithQ: string;
      s5WithoutQ: string;
    };
  };
}

export const FEMINIST_DEFAULT_LABELS: FeministUiBundle['labels'] = {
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
  historyLabel: '历史谱系定位：',
  spreadNote: '极差跨度只用于概括本次作答中最高与最低匹配流派的相对分差，不代表理论立场的优劣或成熟度。',
  mainHeading: '核心特征与学术脉络',
  activismLabel: '行动主义实践路径：',
  classicsHeading: '奠基性经典',
  contemporaryHeading: '当代延伸阅读',
  challengeHeading: '建设性挑战读物：',
  deepHeading: '综合深度分析',
  currentReading: '当前解读：',
  calibrateLabel: '需要校准：',
  epistemologyHeading: '一、认识论基础',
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
  scoreLabel: '得分：',
  contrastHeading: '五、认知对照：最低匹配流派分析',
  lowWhyLabel: '为何权重较低？',
  extendLabel: '扩展建议：',
  tableHeading: '各流派数据分布详情',
  tableHeaders: ['排名', '理论流派', '匹配度', '强度评级', '基础定义'],
  reflectionHeading: '深度反思与行动建议',
  suggestions: {
    s1Title: '深化主导立场',
    s2Title: '主动接触挑战性视角',
    s2Text: '阅读“{lowest}”的一本入门文本，暂缓反驳，先追问这个框架看见了哪些自己容易遗漏的问题。',
    s3Title: '进行具体议题的交叉演练',
    s3Text: '挑选一道作答时较犹豫的题，分别用主导流派和得分最低的流派写一段分析，比较两种框架关注和遗漏的内容。',
    s4Title: '连接在地实践',
    s4Text: '可关注或参与这类实践：{practice}。观察理论进入具体行动后能够解释什么，又会遗漏什么。',
    s5Title: '观察个人思想边界',
    s5WithQ:
      '以“{text}”（本次得分：{score}）为起点，写下产生保留或抵触的具体原因，看看它反映了怎样的个人边界和细分立场。',
    s5WithoutQ:
      '从主导流派中挑选一个最犹豫的议题，写下赞同、保留和仍需了解的部分，允许立场保持细致而不必完全一致。',
  },
};

function percentageLevel(score: number, levels: FeministUiBundle['percentageLevels']): string {
  if (score >= 90) return levels[0];
  if (score >= 80) return levels[1];
  if (score >= 70) return levels[2];
  if (score >= 60) return levels[3];
  if (score >= 50) return levels[4];
  if (score >= 40) return levels[5];
  return levels[6];
}

export function computeFeministResult(
  answersRaw: Record<string, string>,
  bundle: FeministUiBundle,
): ScaleComputedResult {
  const { config, labels, percentageLevels, typeLabels } = bundle;
  const { categoriesMap, categoryMaxScores, categoryMinScores, tensionMap, activismMap, coreClaimsMap, booksMap, epistemologyMap, blindSpotMap, questions } = config;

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
    judgmentHtml += `对该流派的基础预设与分析框架展现出高度一致的认同（${top.score}%），不能据此证明长期稳定或实际运用情况。`;
  } else if (top.score >= 65) {
    judgmentHtml += `在该流派核心命题上已形成清晰的价值坐标（${top.score}%），不能据此判断您对整个理论传统的认识。`;
  } else if (top.score >= 50) {
    judgmentHtml += `对该流派表现出温和偏向（${top.score}%），但同时吸纳了多个流派的解释力。不能据此推断是否切换框架或属于某个流派。`;
  } else {
    judgmentHtml += `最高得分未达到本站较高分段（最高仅 ${top.score}%）。这可能意味着您更重视具体议题判断，或尚未在本量表覆盖的问题上形成强烈分化。`;
  }
  judgmentHtml += ` 从雷达图的分布形态来看，您的思想谱系在各轴向的分值${
    spread > 50
      ? `极差达 ${spread.toFixed(1)} ${labels.pointUnit}，呈现出<strong>高度清晰的倾向性轮廓</strong>`
      : spread > 30
        ? `极差为 ${spread.toFixed(1)} ${labels.pointUnit}，呈现出<strong>有重心的梯度分布</strong>`
        : `极差仅 ${spread.toFixed(1)} ${labels.pointUnit}，各轴向分布<strong>相当均衡</strong>`
  }。</p>`;
  judgmentHtml += `<p><strong>${labels.historyLabel}</strong>${bundle.historyLoc[top.key] || ''}</p>`;
  judgmentHtml += `<div class="result-profile-tags">${normalized
    .map((item) => `<span class="result-profile-tag">${item.name} ${item.score}%</span>`)
    .join('')}</div><p class="result-data-note">${labels.spreadNote}</p>`;
  const currentProfileHtml = `<div class="insight-card">${judgmentHtml}</div>`;

  const books = booksMap[top.key];
  const mainInterpretationHtml = `<h3>${labels.mainHeading}</h3>
    <p>${categoriesMap[top.key].desc}</p>
    <p><strong>${labels.activismLabel}</strong>认同“${top.name}”的人通常在以下领域中将理论转化为实践：${activismMap[top.key]}。</p>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-top:20px;">
      <div style="background:#fffcf8; padding:20px; border-radius:12px; border-top:4px solid #f97316; box-shadow:0 2px 6px rgba(0,0,0,0.02);">
        <strong style="color:#c2410c; font-size:1.05em;">${labels.classicsHeading}</strong>
        <ul style="margin:12px 0 0; padding-left:20px; line-height:2; font-size:0.95em;">
          ${books.classics.map((b) => `<li>${b}</li>`).join('')}
        </ul>
      </div>
      <div style="background:#fff7ed; padding:20px; border-radius:12px; border-top:4px solid #fb923c; box-shadow:0 2px 6px rgba(0,0,0,0.02);">
        <strong style="color:#c2410c; font-size:1.05em;">${labels.contemporaryHeading}</strong>
        <ul style="margin:12px 0 0; padding-left:20px; line-height:2; font-size:0.95em;">
          ${books.contemporary.map((b) => `<li>${b}</li>`).join('')}
        </ul>
      </div>
    </div>
    <div style="background:#fff1f2; padding:18px 24px; border-radius:12px; margin-top:20px; border-left:4px solid #f43f5e; font-size:0.95em; color:#881337;">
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
    <p>您在“<strong>${top.name}</strong>”上得分最高（${top.score}%）。以下介绍题组关联的部分分析视角，不代表您已全部认同：${epistemologyMap[top.key]}</p>`;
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
    <p><strong>${labels.otherTensionLabel}</strong>可对照阅读“${tension.tenseName}”。以下是部分争论的简化提示，不代表所有作者，也不是对您的指认——${bundle.tensionsOnTop[top.key] || ''}</p>
    <p><strong>${labels.allyLabel}</strong>“${tension.allyName}”是本站预设的对照阅读方向；是否兼容要看具体主张，不能由分数确定。</p>
    </div>`;

  const contradictions: { text: string; score: number }[] = [];
  const strongAgrees: { text: string; score: number }[] = [];
  for (const q of questions) {
    const sc = answers[q.id];
    if (sc !== undefined) {
      if (sc <= 1 && q.category === top.key) {
        contradictions.push({ text: `${q.text.substring(0, 70)}…`, score: sc });
      } else if (sc >= 4 && q.category === lowest.key) {
        strongAgrees.push({ text: `${q.text.substring(0, 70)}…`, score: sc });
      }
    }
  }
  deepHtml += `<div class="insight-card"><h3>${labels.overflowHeading}</h3>`;
  if (contradictions.length > 0) {
    deepHtml += `<p><strong>${labels.dissentLabel}</strong>尽管整体倾向“${top.name}”，您在该流派的以下议题上表现出明确的保留或抵触，只能说明对这些表述的回答不同，不能评价思辨能力：</p>
      <ul style="margin:0; padding-left:20px; line-height:2; color:#9a3412;">
        ${contradictions.slice(0, 4).map((c) => `<li>“${c.text}”（${labels.scoreLabel}${c.score}）</li>`).join('')}
      </ul>`;
  } else {
    deepHtml += `<p><strong>${labels.consistentLabel}</strong>您对“${top.name}”的本页所列题目没有触发“内部异见”提示；这不证明完全认同或长期稳定。</p>`;
  }
  if (strongAgrees.length > 0) {
    deepHtml += `<p style="margin-top:16px;"><strong>${labels.overflowLabel}</strong>您在整体得分最低的“${lowest.name}”类题目中，仍对以下议题表示较强认同。这些溢出点可能提示您对该流派并非完全排斥：</p>
      <ul style="margin:0; padding-left:20px; line-height:2; color:#9a3412;">
        ${strongAgrees.slice(0, 3).map((c) => `<li>“${c.text}”（${labels.scoreLabel}${c.score}）</li>`).join('')}
      </ul>`;
  }
  deepHtml += `</div>`;

  deepHtml += `<div class="insight-card"><h3>${labels.contrastHeading}</h3>
    <p>您得分最低的流派是“<strong>${lowest.name}</strong>”（${lowest.score}%）。该流派的核心认识论主张是：${epistemologyMap[lowest.key]}</p>
    <p><strong>${labels.lowWhyLabel}</strong>低分原因不能由本页确定。以下是供您核对的可能问题，并非对您的判断——${bundle.lowWhy[lowest.key] || ''}</p>
    <p><strong>${labels.extendLabel}</strong>阅读该流派的一手文本往往会发现，其内部主张比本页题目呈现的更丰富。建议从以下切入点开始阅读：${bundle.lowRec[lowest.key] || ''}</p></div>`;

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
      {
        title: labels.suggestions.s1Title,
        text: `系统阅读“${top.name}”的奠基文本，不只接受结论，也追溯其核心论证：${bundle.primaryReading[top.key] || ''}`,
      },
      {
        title: labels.suggestions.s2Title,
        text: labels.suggestions.s2Text.replace('{lowest}', lowest.name),
      },
      { title: labels.suggestions.s3Title, text: labels.suggestions.s3Text },
      {
        title: labels.suggestions.s4Title,
        text: labels.suggestions.s4Text.replace('{practice}', activismMap[top.key]),
      },
      {
        title: labels.suggestions.s5Title,
        text: reflectQ
          ? labels.suggestions.s5WithQ
              .replace('{text}', reflectQ.text)
              .replace('{score}', String(answers[reflectQ.id]))
          : labels.suggestions.s5WithoutQ,
      },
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
