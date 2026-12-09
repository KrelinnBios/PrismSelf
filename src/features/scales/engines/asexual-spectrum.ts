import type { ScaleComputedResult } from '../types';
import { createResultDimensionHeaderHtml, renderReflectionActionsHtml, renderResultSummaryHtml, enhanceResultTablesHtml } from './shared';

interface IdentifiedType {
  name: string;
  type: 'primary' | 'sub';
  score: number;
  desc: string;
  keyQuestions: { q: number | 'core'; score: number; desc: string }[];
}

export function computeAsexualResult(
  answersRaw: Record<string, string>,
): ScaleComputedResult {
  const scores: Record<string, number> = {};
  for (let i = 1; i <= 60; i += 1) {
    scores[`q${i}`] = parseInt(answersRaw[`q${i}`], 10);
  }

  // 2. 计算核心性吸引加权平均分（前10题权重2倍；第5、6、7、12题1-5反向、0保持0）
  const calculateSexualCore = () => {
    let total = 0;
    let weightedCount = 0;
    for (let i = 1; i <= 10; i += 1) {
      let value = scores[`q${i}`];
      if (i === 5 || i === 6 || i === 7) {
        if (value >= 1 && value <= 5) {
          value = 6 - value;
        }
      }
      total += value * 2;
      weightedCount += 2;
    }
    for (let i = 11; i <= 15; i += 1) {
      let value = scores[`q${i}`];
      if (i === 12) {
        if (value >= 1 && value <= 5) {
          value = 6 - value;
        }
      }
      total += value;
      weightedCount += 1;
    }
    return parseFloat((total / weightedCount).toFixed(1));
  };

  const sexualCore = calculateSexualCore();

  const getSexualBehaviorLabel = () => {
    const q16 = scores.q16 || 0;
    const q52 = scores.q52 || 0;
    const q53 = scores.q53 || 0;
    const q54 = scores.q54 || 0;
    const q55 = scores.q55 || 0;
    const q56 = scores.q56 || 0;
    const q20 = scores.q20 || 0;

    let q20Reversed = q20;
    if (q20 >= 1 && q20 <= 5) q20Reversed = 6 - q20;

    let baseLabel = '';
    let baseDesc = '';
    if (q54 >= 4 || q16 <= 1) {
      baseLabel = '性厌恶/排斥 (Sex-Averse/Repulsed)';
      baseDesc = '对性行为本身存在强烈的反感、厌恶或回避情绪，明确拒绝参与任何形式的性活动。';
    } else if (q16 >= 4 && q54 <= 1) {
      baseLabel = '性行为友好 (Sex-Favorable)';
      baseDesc = '对性行为持积极或开放态度，甚至可能享受生理过程，尽管缺乏强烈的性吸引。';
    } else {
      baseLabel = '性无感 (Sex-Indifferent)';
      baseDesc = '对性行为没有强烈好恶，可能出于伴侣需求、好奇或其他原因参与，但不主动追求。';
    }

    const diff = q52 - q53;
    let roleLabel = '';
    let roleDesc = '';
    if (q52 <= 2 && q53 <= 2) {
      roleLabel = '无性互动角色偏好';
      roleDesc = '对性互动中的接受者或给予者角色均无明显倾向或兴趣。';
    } else if (Math.abs(diff) <= 1) {
      if (q52 >= 4 && q53 >= 4) {
        roleLabel = '双向均衡型';
        roleDesc = '在性互动中既能接受也能给予，角色灵活性较高，无明显倾向。';
      } else if (q52 >= 3 && q53 >= 3) {
        roleLabel = '灵活适应型';
        roleDesc = '性互动中角色偏好不明显，可以根据情境和伴侣需求灵活调整。';
      } else {
        roleLabel = '无明显角色偏好';
        roleDesc = '性互动中的角色偏好不明显或未形成稳定模式。';
      }
    } else if (diff >= 2) {
      const confidence = q52 >= 5 ? '强烈' : q52 >= 4 ? '中等' : '轻微';
      roleLabel = `接受型偏好（${confidence}）`;
      roleDesc = `倾向于在性互动中扮演接受者角色，愿意接受来自他人的性行为或性表达，但缺乏主动发起意愿。${confidence === '强烈' ? '这种偏好非常明确且稳定。' : '这种偏好存在但可能随情境变化。'}`;
    } else {
      const confidence = q53 >= 5 ? '强烈' : q53 >= 4 ? '中等' : '轻微';
      roleLabel = `给予型偏好（${confidence}）`;
      roleDesc = `倾向于在性互动中扮演给予者角色，愿意为他人提供性愉悦或参与性活动，但不期望成为被动接受方。${confidence === '强烈' ? '这种偏好非常明确且稳定。' : '这种偏好存在但可能随情境变化。'}`;
    }

    const behaviorDiff = q55 - q56;
    let behaviorAttractionLabel = '';
    let behaviorAttractionDesc = '';
    if (q55 <= 2 && q56 <= 2) {
      behaviorAttractionLabel = '吸引-行为相对一致';
      behaviorAttractionDesc = '性吸引与性行为意愿基本匹配，无明显分离倾向。性吸引体验通常会转化为行为意愿，或两者同时缺失。';
    } else if (q55 >= 3 && q56 >= 3) {
      if (q55 >= 4 && q56 >= 4) {
        behaviorAttractionLabel = '强烈矛盾混合型';
        behaviorAttractionDesc =
          '同时存在明显的吸引-行为分离（体验吸引但不想行动）和行为优先（无吸引但渴望行为）的矛盾倾向，这可能带来内部冲突和决策困难。';
      } else {
        behaviorAttractionLabel = '矛盾混合型';
        behaviorAttractionDesc = '同时存在吸引-行为分离和行为优先的矛盾倾向，体验复杂且可能随情境变化。';
      }
    } else if (Math.abs(behaviorDiff) >= 2) {
      if (behaviorDiff > 0) {
        const intensity = q55 >= 5 ? '强烈' : q55 >= 4 ? '中等' : '轻微';
        behaviorAttractionLabel = `吸引-行为分离型（${intensity}）`;
        behaviorAttractionDesc = `能够体验到性吸引，但不希望将这种吸引转化为实际的性行为或性关系。吸引感受与行为意愿是分离的。${intensity === '强烈' ? '这种分离非常明确且稳定。' : '这种分离存在但可能随情境变化。'}`;
      } else {
        const intensity = q56 >= 5 ? '强烈' : q56 >= 4 ? '中等' : '轻微';
        behaviorAttractionLabel = `行为优先型（${intensity}）`;
        behaviorAttractionDesc = `尽管缺乏典型的性吸引体验，但基于寻求亲密感、情感联结、好奇心或其他非性吸引动机，仍然渴望建立性关系。${intensity === '强烈' ? '这种倾向非常明确且稳定。' : '这种倾向存在但可能随情境变化。'}`;
      }
    } else if (behaviorDiff > 0) {
      behaviorAttractionLabel = '轻微分离倾向';
      behaviorAttractionDesc = '性吸引与性行为意愿有轻微分离倾向，但未形成明确模式。吸引体验有时会转化为行为，有时不会。';
    } else if (behaviorDiff < 0) {
      behaviorAttractionLabel = '轻微行为优先倾向';
      behaviorAttractionDesc = '在缺乏典型性吸引的情况下，有时会基于非性动机考虑性关系，但未形成明确模式。';
    } else {
      behaviorAttractionLabel = '矛盾混合倾向';
      behaviorAttractionDesc = '吸引-行为关系复杂，同时存在分离和优先的倾向，但强度都不高，可能随情境波动。';
    }

    let afterExperienceLabel = '';
    let afterExperienceDesc = '';
    if (q20 === 0) {
      afterExperienceLabel = '暂无相关体验';
      afterExperienceDesc = '目前没有参与过性行为，无法评估事后的感受体验。';
    } else if (q20Reversed >= 4) {
      afterExperienceLabel = '积极体验主导';
      afterExperienceDesc = '参与性行为后通常感到满足、放松或积极，负面情绪较少。';
    } else if (q20Reversed <= 2) {
      afterExperienceLabel = '负面体验主导';
      afterExperienceDesc = '参与性行为后经常感到后悔、不适、空虚或失落，体验以负面为主。';
    } else {
      afterExperienceLabel = '中性或混合体验';
      afterExperienceDesc = '性行为后的感受中性或时好时坏，无稳定倾向。';
    }

    let comprehensiveLabel = baseLabel;
    if ((q52 >= 4 || q53 >= 4) && q52 >= 4 && q53 >= 4) {
      comprehensiveLabel += ` - ${roleLabel}`;
    }
    if (q55 >= 4 || q56 >= 4) {
      comprehensiveLabel += ` - ${behaviorAttractionLabel}`;
    }

    const detailedDescription = `
      <p><strong>基础态度：</strong>${baseLabel} - ${baseDesc}</p>
      <p><strong>角色偏好：</strong>${roleLabel} - ${roleDesc}</p>
      <p><strong>行为-吸引关系：</strong>${behaviorAttractionLabel} - ${behaviorAttractionDesc}</p>
      <p><strong>事后体验：</strong>${afterExperienceLabel} - ${afterExperienceDesc}</p>
    `;

    return { comprehensiveLabel, detailedDescription };
  };

  const scanAllTypes = (): IdentifiedType[] => {
    const allTypes: IdentifiedType[] = [];

    if (
      sexualCore >= 0.5 &&
      sexualCore <= 2.5 &&
      scores.q5 >= 4 &&
      scores.q10 <= 2 &&
      scores.q13 <= 2 &&
      scores.q49 <= 2 &&
      scores.q48 >= 3
    ) {
      allTypes.push({
        name: '半性恋 (Demisexual)',
        type: 'primary',
        score: scores.q5,
        desc: '仅在与特定对象建立深度情感联结后，才可能体验到性吸引。',
        keyQuestions: [
          { q: 5, score: scores.q5, desc: '情感联结前提' },
          { q: 10, score: scores.q10, desc: '对象范围' },
          { q: 13, score: scores.q13, desc: '随机性' },
          { q: 49, score: scores.q49, desc: '磨损性恋反向验证' },
          { q: 48, score: scores.q48, desc: '触发复杂性' },
        ],
      });
    }

    if (
      sexualCore >= 0.5 &&
      sexualCore <= 2.5 &&
      scores.q4 <= 2 &&
      scores.q10 <= 2 &&
      scores.q13 <= 2 &&
      (scores.q6 >= 4 || scores.q7 >= 4)
    ) {
      allTypes.push({
        name: '灰性恋 (Greysexual)',
        type: 'primary',
        score: Math.max(scores.q6, scores.q7),
        desc: '仅在特定情境或条件下，才可能体验到微弱或模糊的性吸引，频率低且不稳定。',
        keyQuestions: [
          { q: 4, score: scores.q4, desc: '频率' },
          { q: 10, score: scores.q10, desc: '对象范围' },
          { q: 13, score: scores.q13, desc: '随机性' },
          { q: 6, score: scores.q6, desc: '情境依赖' },
          { q: 7, score: scores.q7, desc: '强度微弱' },
        ],
      });
    }

    if (sexualCore <= 0.5) {
      allTypes.push({
        name: '无性恋 (Asexual)',
        type: 'primary',
        score: 5 - sexualCore * 2,
        desc: '完全或几乎不体验性吸引，但可能仍有浪漫、情感或其他类型的吸引。',
        keyQuestions: [{ q: 'core', score: sexualCore, desc: '核心性吸引均分' }],
      });
    }

    const subtypeConfigs = [
      {
        q: 12,
        name: '无参与性恋 (Aegosexual)',
        desc: '可能有抽象的性幻想、会欣赏与性相关的内容，也可能自慰，但不愿意在现实中参与任何涉及他人的性行为。',
      },
      {
        q: 46,
        name: '流动无性恋 (Aceflux)',
        desc: '性吸引的强度和频率随时间、情绪或环境波动，有时接近无性恋，有时接近灰性恋。',
      },
      {
        q: 47,
        name: '突发无性恋 (Acespike)',
        desc: '平时基本不体验性吸引，但会间歇性地经历短暂而相对强烈的性吸引。',
      },
      {
        q: 48,
        name: '触发性恋 (Apressexual)',
        desc: '性吸引的产生需要其他类型吸引（如情感吸引、浪漫吸引等）作为前提条件。',
      },
      {
        q: 49,
        name: '磨损性恋 (Fraysexual)',
        desc: '对陌生人或关系尚浅的对象容易产生性吸引，但随着情感联结的加深和关系的发展，性吸引反而会减弱或消失。',
      },
      {
        q: 50,
        name: '单向性恋 (Lithosexual / Akiosexual)',
        desc: '能够对他人产生性吸引，但当这种吸引得到回应或可能发展为双向关系时，反而会产生不适感或失去兴趣。',
      },
      {
        q: 51,
        name: '回应性恋 (Reciprosexual)',
        desc: '仅在明确感知到对方对自己存在性吸引时，才可能对该对象产生相应的性吸引。',
      },
      {
        q: 52,
        name: '接受性恋 (Accipiosexual / Iamvanosexual)',
        desc: '愿意接受来自他人的性行为或性表达，但缺乏主动发起或施行性行为的意愿。',
      },
      {
        q: 53,
        name: '给予性恋 (Placiosexual)',
        desc: '愿意为他人提供性愉悦或参与性活动，但不期望或不愿意成为性行为的被动接受方。',
      },
      {
        q: 54,
        name: '厌性恋 (Apothisexual)',
        desc: '对性行为本身存在强烈的反感、厌恶或回避情绪，明确拒绝参与任何形式的性活动。',
      },
      {
        q: 55,
        name: '不渴望关系性恋 (Orchidsexual)',
        desc: '能够体验到性吸引，但不希望将这种吸引转化为实际的性行为或性关系。',
      },
      {
        q: 56,
        name: '渴望关系性恋 (Cupiosexual)',
        desc: '尽管缺乏典型的性吸引体验，但基于寻求亲密感、情感联结、好奇心或其他非性吸引动机，仍然渴望建立性关系。',
      },
      {
        q: 57,
        name: '疑性恋 (Quoisexual)',
        desc: '对"性吸引"这一概念本身存在理解困难，无法确定自己是否曾经体验过性吸引，也不确定该概念是否适用于描述自己的体验。',
      },
      {
        q: 58,
        name: '吸引模糊性恋 (Idemsexual)',
        desc: '难以区分自己所体验的是性吸引还是其他类型的吸引（如柏拉图式吸引、审美吸引、情感吸引等），也难以用现有的吸引术语描述这种体验。',
      },
      {
        q: 59,
        name: '感受模糊性恋 (Desinosexual)',
        desc: '无法体验典型、明确的性吸引，只能感受到模糊、难以定义的吸引，说不清这种体验是否属于性吸引。',
      },
      {
        q: 60,
        name: '性互动兴趣 (Bellussexual)',
        desc: 'Bellussexual 的部分社群用法涉及对性相关互动或关系元素的兴趣，而不是性学层面的研究兴趣。第 60 题不能据此识别这一标签。',
      },
    ];

    subtypeConfigs.forEach((config) => {
      if (scores[`q${config.q}`] >= 4) {
        allTypes.push({
          name: config.name,
          type: 'sub',
          score: scores[`q${config.q}`],
          desc: config.desc,
          keyQuestions: [{ q: config.q, score: scores[`q${config.q}`], desc: '关键特征题' }],
        });
      }
    });

    return allTypes;
  };

  const allTypes = scanAllTypes();
  const primaryTypes = allTypes.filter((t) => t.type === 'primary');
  const subTypes = allTypes.filter((t) => t.type === 'sub');

  const isMultipleAsexual = () => {
    if (sexualCore >= 0.5 && sexualCore <= 2.5) {
      if (
        primaryTypes.length >= 2 ||
        (primaryTypes.length >= 1 && subTypes.length >= 1) ||
        subTypes.length >= 2
      ) {
        return true;
      }
    }
    if (sexualCore <= 0.5 && subTypes.length >= 1) return true;
    return false;
  };

  const multipleAsexual = isMultipleAsexual();

  const getPrimaryTypeDescription = (typeName: string) => {
    const descriptions: Record<string, string> = {
      '半性恋 (Demisexual)':
        '半性恋通常指仅在建立情感联结后才可能出现性吸引。联结是前提，不保证吸引会出现，也没有统一的等待时长。它不能预测关系发展速度、深度或稳定性。是否用这个词描述自己，应由您结合实际体验决定。',
      '灰性恋 (Greysexual)':
        '灰性恋可用于描述性吸引较少、较弱、模糊或仅在某些条件下出现等体验；不同人的用法可能不同。它没有统一的次数或强度界值，不能用本站分数确认，也不必理解成必须位于某条连续刻度上的固定位置。',
    };
    return descriptions[typeName] || '这是可供自主了解的社群术语，本站得分不能证明其适用。';
  };

  const getPrimaryTypeImplications = (typeName: string) => {
    const implications: Record<string, string> = {
      '半性恋 (Demisexual)': `<p><strong>关系发展：</strong></p>
        <ul>
          <li><strong>节奏耐心：</strong>您需要时间培养情感联结，速食关系或一见钟情模式可能不适合您。给自己和伴侣足够的时间，不必与他人比较进度。</li>
          <li><strong>沟通重点：</strong>在关系中，情感深度和信任比外表或性技巧更重要。明确告诉伴侣您需要情感基础才能发展性吸引。</li>
          <li><strong>自我接纳：</strong>如果这一描述适合您，不必与他人比较吸引出现的速度或强度；吸引模式不能预测关系的深度或稳定性。</li>
          <li><strong>伴侣选择：</strong>寻找愿意投入时间建立情感基础的伴侣，避免那些急于推进性关系的人。明确沟通您的模式，筛选出能理解您的人。</li>
          <li><strong>关系框架：</strong>考虑从深度友谊发展而来的关系，或者明确寻找也重视情感深度的伴侣。</li>
        </ul>`,
      '灰性恋 (Greysexual)': `<p><strong>生活适应：</strong></p>
        <ul>
          <li><strong>模式接纳：</strong>接受您的性吸引是偶尔的、条件性的，不必强迫自己符合主流频率。您的“灰色”体验本身就是完整的、有效的。</li>
          <li><strong>关系设计：</strong>建立能理解性吸引较少出现的关系框架。与伴侣沟通您的模式，比如“偶尔有，大多无”。</li>
          <li><strong>自我定义：</strong>您不需要在“有性恋”和“无性恋”之间二选一，灰区本身就是完整身份。您可以认同为“灰性恋”而不需要进一步归类。</li>
          <li><strong>情境优化：</strong>识别触发您性吸引的情境（如特定情绪、环境、互动方式），但不强求它的规律性。可以创造这些情境，但接受它不一定每次都有效。</li>
          <li><strong>沟通策略：</strong>向伴侣解释您的性吸引是“稀有事件”而非“日常体验”，设定合理的期望值。</li>
        </ul>`,
    };
    return implications[typeName] || '<p>请根据您的具体体验调整关系策略和期望。</p>';
  };

  let baseType = '';
  let mainInterpretation = '';

  const generalTip = `<div style="background-color: #fff; border-radius: 10px; padding: 20px; margin: 25px 0; box-shadow: 0 3px 10px rgba(0,0,0,0.1); border-left: 6px solid #ff9800;">
    <h3 style="color: #ff9800; margin-top: 0;">理解结果的局限</h3>
    <p>这是本站自编问卷，题目、权重和类型分界未经验证；结果不能确认或排除身份。下列术语与建议供自主对照，不代表已经确认的个人特征。不适用按 0 分计入，也可能影响结果。</p>
    <h4 style="color: #ff9800; margin-top: 20px;">如果您发现结果中有任何逻辑矛盾或不一致：</h4>
    <ul style="background-color: #fff3e0; padding: 15px; border-radius: 6px;">
      <li><strong>回顾题目解释：</strong>点击每个问题的标题可以查看详细解释和具体示例</li>
      <li><strong>重新思考：</strong>基于过去几年的真实经历，而非社会期望或理想状态</li>
      <li><strong>区分不同类型吸引：</strong>确保正确区分性吸引、浪漫吸引、情感吸引、审美吸引和感官吸引</li>
      <li><strong>重新测试：</strong>如有疑问，可以重新进行一次测试</li>
    </ul>
    <h4 style="color: #ff9800; margin-top: 20px;">为什么结果可能有矛盾？</h4>
    <ul style="background-color: #e8f5e9; padding: 15px; border-radius: 6px;">
      <li><strong>复杂性：</strong>人类吸引体验可能具有流动性、情境依赖性或非典型组合</li>
      <li><strong>探索过程：</strong>您可能正处于身份探索或转变的过程中</li>
      <li><strong>理解偏差：</strong>某些概念（如性吸引与其他吸引的区别）需要时间来理解和区分</li>
      <li><strong>体验多样性：</strong>人类体验有时丰富到难以被分类系统完整捕捉</li>
    </ul>
    <p style="margin-top: 15px; font-size: 0.95em; color: #666;">
      <strong>重要提示：</strong>本结果基于您的当前回答计算。如果您觉得结果与您的实际体验不符，
      可以：①相信当前结果，接受可能存在的复杂性；②重新测试，更仔细地作答；③将疑问点作为自我探索的起点。
      身份认同是一个持续的过程，不必急于一次确定。
    </p>
  </div>`;

  if (sexualCore > 2.5) {
    baseType = '有性恋 (Allosexual)';
    mainInterpretation = `<h3>有性恋特征解读</h3>
      <p><strong>什么是“有性恋”？</strong></p>
      <p>有性恋 (Allosexual) 指的是那些能够规律、自发地体验性吸引的人群。这是人类性吸引谱系中占比最大的一类，也是社会主流认知中的“常态”模式。这个词本身是中性的，仅仅描述了一种吸引模式的存在，不带有任何价值判断。</p>
      <p><strong>可自行核对的描述：</strong></p>
      <ul>
        <li><strong>性吸引强度：</strong>核心题组达到本站较高分段。由于题目混合吸引、幻想和行为愿望，这不直接意味着吸引频繁、强烈或明确。</li>
        <li><strong>自发幻想：</strong>如有性幻想，可以分别记录幻想内容及是否希望自己参与；幻想或身体反应本身不能证明对某人的性吸引。</li>
        <li><strong>生理反应：</strong>您可能体验过因某人而产生的生理性兴奋，如心跳加速、性器官反应等，这些反应通常是无法靠意志控制的。</li>
        <li><strong>行为意愿：</strong>性吸引与是否愿意发生性行为是不同问题；吸引不等于同意，也不必伴随迫切的行动愿望。</li>
        <li><strong>对象广度：</strong>您的性吸引可能指向较广泛类型的人，而不是仅限于极少数符合特定条件的个体。</li>
      </ul>
      <p><strong>重要澄清：</strong></p>
      <p>1. <strong>有性恋是一个中性描述</strong>，没有优劣之分，只是描述了一种吸引模式的存在频率和强度。</p>
      <p>2. <strong>这并不妨碍您拥有丰富的其他吸引</strong>，您可能同时体验强烈的浪漫吸引、深刻的情感联结、纯粹的审美欣赏或舒适的感官接触。</p>
      <p>3. <strong>您可能仍然有独特的偏好、条件和边界</strong>，比如特定的情境触发、情绪依赖或对象类型偏好，这些都可以在详细的维度分析中找到。</p>
      <p>4. <strong>有性恋内部也有巨大差异</strong>，从每周几次到每天多次，从微弱感受到强烈驱动，您的具体模式是独特的。</p>
      <p><strong>生活启示：</strong></p>
      <p>作为有性恋者，您可能会发现：</p>
      <ul>
        <li>社会主流叙事与您的体验有更多共鸣</li>
        <li>建立包含性元素的亲密关系相对符合社会预期</li>
        <li>但仍需关注性吸引与其他吸引的平衡，避免让性吸引主导所有关系决策</li>
        <li>理解并尊重无性恋谱系人群的体验差异</li>
      </ul>`;
  } else if (sexualCore <= 0.5) {
    if (multipleAsexual) {
      baseType = '多重无性恋 (Myrsexual)';
      const subtypeList = subTypes
        .map((st) => `<li><strong>${st.name}</strong>（第${st.keyQuestions[0].q}题得分${st.score}/5）：${st.desc}</li>`)
        .join('');
      mainInterpretation = `<h3>多重无性恋特征解读</h3>
        <p><strong>无性恋的核心特征：</strong></p>
        <p>本页根据综合分数显示以下术语介绍。综合分数混合多种题意，不能直接证明您是否体验吸引；以下内容需要您自行对照，不能当作已确认的个人画像。</p>
        <p><strong>什么是多重无性恋？</strong></p>
        <p>多重无性恋 (Myrsexual) 描述的是同时符合无性恋谱系中两种或多种身份特征的情况。这一标签由个人自主使用；本页没有提供其在人群中的出现比例。</p>
        <p><strong>您的具体组合：</strong></p>
        <ul>
          <li><strong>可自行了解的术语：无性恋 (Asexual)</strong> - 几乎或完全不体验性吸引，这是术语的常见描述，不是本次作答已证明的事实。</li>
          ${subtypeList}
        </ul>
        <p><strong>这意味着：</strong></p>
        <p>1. 多个题目得分较高只表示本次回答涉及不同描述，不证明某种固定身份组合。</p>
        <p>2. 这些特征可能<strong>同时存在</strong>，也可能在不同情境下<strong>交替显现</strong>，形成动态的吸引图谱。</p>
        <p>3. 这些阅读提示是否贴合您的体验，需要由您结合实际情况判断。</p>
        <p>4. 您可能需要<strong>灵活的关系策略</strong>来应对不同特征的显现，比如在某些时期完全无性，在某些情境下有特定模式的微弱吸引。</p>
        <p><strong>生活启示：</strong></p>
        <p>如果您认同多个标签，可按实际需要考虑：</p>
        <ul>
          <li>您的体验可能需要更细致的解释才能被他人理解</li>
          <li>建立关系时需要沟通您的复杂性，而不是简化成单一标签</li>
          <li>您可能在不同关系中寻求不同的连接方式</li>
          <li>自我接纳包括接纳这种复杂性，而不是追求简单的分类</li>
        </ul>`;
    } else {
      baseType = '无性恋 (Asexual)';
      mainInterpretation = `<h3>无性恋特征解读</h3>
        <p><strong>什么是“无性恋”？</strong></p>
        <p>无性恋 (Asexual) 指的是那些完全或几乎不体验性吸引的人群。这<strong>不是一种疾病、缺陷或选择</strong>，而是一种自然的性取向，就像异性恋、同性恋或双性恋一样，是人类多元性取向谱系中的一种。</p>
        <p><strong>可自行核对的描述：</strong></p>
        <ul>
          <li><strong>性吸引较少：</strong>您可能从未或极少产生过想与特定对象发生性行为的冲动。当别人谈论性感或性吸引时，您可能较难共鸣。</li>
          <li><strong>幻想模式：</strong>如果有过与性相关的幻想，它们可能是抽象的、不涉及具体人物的，或者完全没有。任何性相关的想法都可能是理性的、分析性的，而非感性的、冲动的。</li>
          <li><strong>生理反应：</strong>您的生理反应可能与性吸引脱钩，或者即使有生理反应（如晨勃、生理周期变化）也不伴随心理上的性欲望或对特定他人的吸引。</li>
          <li><strong>社会体验：</strong>您可能难以理解社会中对性的普遍关注和讨论，感到自己像个“旁观者”，在一旁看着别人投入其中。</li>
          <li><strong>关系模式：</strong>在亲密关系中，您可能更重视情感联结、智力共鸣、共同兴趣或生活陪伴，而非性亲密。</li>
        </ul>
        <p><strong>重要澄清：</strong></p>
        <p>1. <strong>无性恋 ≠ 无浪漫：</strong>您仍然可以渴望和体验浪漫关系、深度情感联结。许多无性恋者有强烈的浪漫倾向，渴望牵手、拥抱、约会、共同生活等浪漫元素，只是不包含性。</p>
        <p>2. <strong>无性恋 ≠ 性功能障碍：</strong>这是性吸引的缺乏，而非生理能力的缺失。一些无性恋者有正常的生理功能，只是不将这些功能与对特定他人的吸引联系起来。</p>
        <p>3. <strong>无性恋 ≠ 性压抑：</strong>这不是因为创伤、信仰或心理问题导致的压抑，而是一种内在的、自然的体验模式。当然，有些人的无性恋认同可能与创伤有关（创伤无性恋），但这不是必然的。</p>
        <p>4. <strong>无性恋 ≠ 反对性：</strong>您可能对性持积极、中立或消极态度，这与是否体验性吸引是两个独立维度。</p>
        <p><strong>生活启示：</strong></p>
        <p>如果您认同这一标签，可按实际需要考虑：</p>
        <ul>
          <li>需要花时间向他人解释您的体验，因为这是少数派体验</li>
          <li>寻找理解并尊重您无性恋身份的伴侣或朋友很重要</li>
          <li>您的关系模式可能需要创新，探索无性浪漫关系、酷儿柏拉图式关系等</li>
          <li>加入无性恋社群（如 AVEN、中文无性恋社群）可以提供归属感和支持</li>
          <li>您的幸福感来源可能更多元，比如事业成就、个人成长、深度友谊、艺术创造等</li>
        </ul>`;
    }
  } else if (multipleAsexual) {
    baseType = '多重无性恋 (Myrsexual)';
    const typeDetails = [...primaryTypes, ...subTypes]
      .map((t) => `<li><strong>${t.name}</strong>（得分${t.score}/5）：${t.desc}</li>`)
      .join('');
    mainInterpretation = `<h3>多重无性恋特征解读</h3>
      <p><strong>谱系定位：</strong></p>
      <p>本次综合分数触发了本站的谱系术语提示，不能确定您在谱系中的位置。以下只是可自行核对的经验描述：</p>
      <ul>
        <li><strong>频率极低</strong>（如一年仅几次，甚至更少）</li>
        <li><strong>强度非常微弱</strong>（模糊、易被忽略、转瞬即逝）</li>
        <li><strong>条件非常严格</strong>（仅在特定情境、情绪状态、或与特定类型的人互动时触发）</li>
        <li><strong>对象极其有限</strong>（一生中只对极少数人产生过吸引）</li>
        <li><strong>模式不稳定</strong>（有时有，有时无，没有规律可循）</li>
      </ul>
      <p><strong>什么是多重无性恋？</strong></p>
      <p>多重无性恋 (Myrsexual) 描述的是同时符合无性恋谱系中多种身份认同特征的情况。这反映了人类吸引体验的复杂性——我们的体验很少是单一、纯粹的，而常常是多种模式的混合、交替或叠加。</p>
      <p><strong>您的具体组合：</strong></p>
      <ul>${typeDetails}</ul>
      <p><strong>这种多重性意味着：</strong></p>
      <p>1. 您的体验是<strong>动态且情境依赖的</strong>，可能在不同时间、不同关系中表现出不同特征。</p>
      <p>2. 单一的“灰性恋”或“半性恋”标签可能<strong>无法完整捕捉您的复杂性</strong>，您需要更灵活的身份框架。</p>
      <p>3. 您可能需要<strong>多维度的关系策略</strong>来应对不同的吸引模式，以及与不同伴侣的互动方式。</p>
      <p>4. 您的自我认知可能经历<strong>更多探索和调整</strong>，因为您的模式可能随时间演变。</p>
      <p><strong>生活启示：</strong></p>
      <p>如果您认同多个标签，可按实际需要考虑：</p>
      <ul>
        <li>您的吸引模式可能需要用一段描述而非单一词汇来解释</li>
        <li>建立关系时，沟通您的复杂模式比简单出柜更重要</li>
        <li>您可能需要尝试不同的关系形式，找到最适合您当前模式的那一种</li>
        <li>允许自己的身份随时间变化，不必拘泥于特定标签</li>
        <li>寻找能理解复杂性、不要求简单分类的伴侣和朋友</li>
      </ul>`;
  } else if (primaryTypes.length === 1 && subTypes.length === 0) {
    const primaryType = primaryTypes[0];
    baseType = primaryType.name;
    const keyQuestionsDesc = primaryType.keyQuestions
      .map((kq) =>
        kq.q === 'core'
          ? `核心性吸引加权均分：${kq.score.toFixed(1)}/5（极低）`
          : `第${kq.q}题（${kq.desc}）：${kq.score}/5 分`,
      )
      .join('；');
    mainInterpretation = `<h3>${primaryType.name}特征解读</h3>
      <p><strong>什么是“${primaryType.name.split(' ')[0]}”？</strong></p>
      <p>${primaryType.desc}</p>
      <p><strong>可自行核对的描述：</strong></p>
      <ul>
        <li><strong>核心分数：</strong>您的核心题组加权均分为${sexualCore.toFixed(1)}分（满分 5 分）。这是本站混合题组的计算结果，不能单独说明吸引强度、频率或出现条件。</li>
        <li><strong>关键特征：</strong>${keyQuestionsDesc}</li>
        <li><strong>体验特点：</strong>${getPrimaryTypeDescription(primaryType.name)}</li>
      </ul>
      <p><strong>生活启示：</strong></p>
      ${getPrimaryTypeImplications(primaryType.name)}`;
  } else if (primaryTypes.length === 0 && subTypes.length === 1) {
    const subType = subTypes[0];
    baseType = `无性恋谱系 / ${subType.name}`;
    mainInterpretation = `<h3>${subType.name}特征解读</h3>
      <p><strong>谱系定位：</strong></p>
      <p>本站规则选出了以下术语供了解，不能据此判断您的吸引是否频繁或稳定。您的核心性吸引分数${sexualCore.toFixed(1)}分（满分 5 分）仅解释为什么出现本站提示，不能作为身份依据。</p>
      <p><strong>什么是“${subType.name.split(' ')[0]}”？</strong></p>
      <p>${subType.desc}</p>
      <p><strong>您的回答表明：</strong></p>
      <ul>
        <li><strong>关键题目：</strong>第${subType.keyQuestions[0].q}题得分${subType.score}/5 分，达到本站显示该术语提示的自设分界（≥4 分）；此分界未经验证，不是身份识别标准。</li>
        <li><strong>分数依据：</strong>结果结合了您${sexualCore.toFixed(1)}分的核心性吸引均分，形成了这一参考。</li>
        <li><strong>模式参考：</strong>相关回答触发了本站预设提示；请自行对照术语定义，单题高分不能证明身份。</li>
      </ul>
      <p><strong>与其他维度的关系：</strong></p>
      <p>这种特定模式可能会影响：</p>
      <ul>
        <li><strong>浪漫关系：</strong>您建立浪漫关系的方式可能需要调整以适应这种特殊模式</li>
        <li><strong>性行为态度：</strong>您对性行为的看法可能与您的吸引模式相互作用</li>
        <li><strong>自我认知：</strong>理解这种模式有助于您建立更坚实的自我认同</li>
        <li><strong>社交互动：</strong>您与他人的互动方式可能反映出这种独特的吸引模式</li>
      </ul>
      <p><strong>生活启示：</strong></p>
      <p>请查看下方的详细维度分析和个性化建议，了解这种特定模式在您整体吸引画像中的位置，以及如何据此提升您的生活质量和关系满意度。</p>`;
  } else {
    baseType = '无性恋谱系 (具体位置待定)';
    mainInterpretation = `<h3>谱系特征解读</h3>
      <p><strong>您的谱系位置：</strong></p>
      <p>本次分数未触发更具体的术语提示。灰性恋是社群中用于描述多种经验的标签，没有由本站分数确定的学术分界；是否适合您，需自行结合体验判断。</p>
      <p><strong>可能的情况：</strong></p>
      <ul>
        <li><strong>微弱灰性恋倾向：</strong>性吸引极其微弱、罕见，但未触发本站为特定术语设置的提示条件。您的体验可能像远处传来的微弱信号，时有时无，难以捕捉。</li>
        <li><strong>混合特征：</strong>同时具有多种模式的元素，但没有一种占主导地位。就像调色板上的颜色混合，产生了独特的中间色调。</li>
        <li><strong>流动特征：</strong>您的体验可能随时间变化，难以用单一时间点的测量固定。今天是 A，明天是 B，后天又是 C，这种流动性本身就是一种模式。</li>
        <li><strong>独特个体模式：</strong>您的吸引模式可能是独特的，不完全符合现有分类体系。人类体验的多样性总是超过我们的分类能力。</li>
        <li><strong>探索早期阶段：</strong>您可能还在理解自己的体验，模式尚未完全清晰或稳定。</li>
      </ul>
      <p><strong>这不是“匹配失败”：</strong></p>
      <p>未能匹配到特定类型<strong>不意味着您的体验无效或有问题</strong>，而是反映了：</p>
      <ul>
        <li>人类体验的丰富性超出了我们当前分类系统的捕捉能力</li>
        <li>您的模式可能是流动的、情境依赖的或高度独特的</li>
        <li>吸引相关认同是一个过程，而非一次性的分类</li>
        <li>有时候，“在谱系上但未确定具体位置”本身就是一个有意义的定位</li>
      </ul>
      <p><strong>建议：</strong></p>
      <p>1. <strong>不必急于给自己贴上特定标签</strong>，可以先观察自己的长期模式，记录什么情境下有什么感受。</p>
      <p>2. <strong>关注您的具体体验而非分类</strong>，什么让您舒适，什么让您不适，什么让您感到连接，什么让您感到疏离。</p>
      <p>3. <strong>探索“无性恋谱系”这个更宽泛的身份</strong>，它本身就是一个完整、有效的身份认同。</p>
      <p>4. <strong>如果未来模式变得更清晰</strong>，可以重新评估或尝试更具体的标签。</p>
      <p>5. <strong>记住身份是工具而非监狱</strong>，它应该服务于您的自我理解和生活优化，而不是限制您的可能性。</p>`;
  }

  const calculateSectionAvgStrict = (start: number, end: number, reverseQs: number[] = []) => {
    let total = 0;
    let count = 0;
    for (let i = start; i <= end; i += 1) {
      let value = scores[`q${i}`];
      if (reverseQs.includes(i) && value >= 1 && value <= 5) {
        value = 6 - value;
      }
      total += value;
      count += 1;
    }
    return parseFloat((total / count).toFixed(1));
  };

  const sectionAverages = {
    sexual: calculateSectionAvgStrict(1, 15, [5, 6, 7, 12]),
    behavior: calculateSectionAvgStrict(16, 20, [20]),
    romantic: calculateSectionAvgStrict(21, 25),
    emotional: calculateSectionAvgStrict(26, 30),
    aesthetic: calculateSectionAvgStrict(31, 35),
    sensual: calculateSectionAvgStrict(36, 40),
    self: calculateSectionAvgStrict(41, 45),
    advanced: calculateSectionAvgStrict(46, 60),
  };

  const getIntensityText = (score: number) => {
    if (score >= 4.5) return '非常强烈';
    if (score >= 3.5) return '中等偏强';
    if (score >= 2.5) return '中等';
    if (score >= 1.5) return '中等偏弱';
    return '微弱';
  };

  const sexualBehaviorAnalysis = getSexualBehaviorLabel();

  const detailedAnalysis = `<div>
    <h3 class="result-section-heading">详细维度分析</h3>
    <p class="result-data-note">以下是对您八大维度的深入解析，帮助您理解各维度吸引在您生活中的具体表现和相互作用。</p>
    <div class="insight-card result-dimension-card">
      ${createResultDimensionHeaderHtml({ index: 1, title: '性吸引维度', score: sectionAverages.sexual, level: getIntensityText(sectionAverages.sexual) })}
      <p><strong>关键发现：</strong></p>
      <ul>
        <li><strong>频率特征：</strong>第 4 题得分${scores.q4}/5 - ${scores.q4 === 0 ? '无性吸引体验或从未经历过性吸引' : scores.q4 <= 1 ? '性吸引体验极少，可能一年仅几次或更少' : scores.q4 <= 2 ? '偶尔体验性吸引，每月几次' : '经常体验性吸引，每周或更频繁'}</li>
        <li><strong>对象范围：</strong>第 10 题得分${scores.q10}/5 - ${scores.q10 === 0 ? '无相关体验，无法评估对象范围' : scores.q10 <= 1 ? '范围极窄，仅对极少数特定类型有吸引' : scores.q10 <= 2 ? '范围较窄，对少数类型有吸引' : scores.q10 <= 3 ? '中等范围，对若干类型有吸引' : scores.q10 <= 4 ? '范围较广，对多种类型有吸引' : '范围非常广，对很多人都有吸引'}</li>
        <li><strong>条件特征：</strong>第 5 题得分${scores.q5}/5，第 6 题得分${scores.q6}/5 - ${scores.q5 === 0 && scores.q6 === 0 ? '无任何条件依赖体验，无法评估条件特征' : scores.q5 >= 4 ? '强烈依赖情感联结' : scores.q6 >= 4 ? '高度依赖特定情境' : '条件限制较少'}</li>
        <li><strong>强度特征：</strong>第 7 题得分${scores.q7}/5 - ${scores.q7 === 0 ? '无强度体验，无法评估强度特征' : scores.q7 >= 4 ? '微弱短暂，快速消退' : scores.q7 <= 2 ? '强烈持久，影响显著' : '中等强度，变化多样'}</li>
      </ul>
      <p><strong>作答解读：</strong>${sexualCore > 2.5 ? '综合分数处于本站较高范围；这不证明吸引频繁，也不能排除谱系身份。' : sexualCore <= 0.5 ? '综合分数处于本站较低范围；不适用回答也可能拉低得分，不能据此认定缺少吸引。' : '综合分数处于本站中间范围，不能将频率、强度和发生条件混为一种程度；请分别回看相关题目。'}</p>
    </div>
    <div class="insight-card result-dimension-card">
      ${createResultDimensionHeaderHtml({ index: 2, title: '性行为态度维度', score: sectionAverages.behavior, level: sexualBehaviorAnalysis.comprehensiveLabel })}
      <p><strong>多维度分析：</strong></p>
      ${sexualBehaviorAnalysis.detailedDescription}
      <p><strong>关键题项得分：</strong></p>
      <ul>
        <li><strong>整体态度（第 16 题）：</strong>${scores.q16}/5 - ${scores.q16 === 0 ? '强烈排斥或厌恶' : scores.q16 <= 2 ? '大多不感兴趣' : scores.q16 === 3 ? '中立，无强烈好恶' : scores.q16 === 4 ? '通常开放或积极' : '非常感兴趣或享受'}</li>
        <li><strong>接受性恋倾向（第 52 题）：</strong>${scores.q52}/5 - ${scores.q52 >= 4 ? '倾向于接受者角色' : scores.q52 <= 2 ? '无明显接受倾向' : '中等接受倾向'}</li>
        <li><strong>给予性恋倾向（第 53 题）：</strong>${scores.q53}/5 - ${scores.q53 >= 4 ? '倾向于给予者角色' : scores.q53 <= 2 ? '无明显给予倾向' : '中等给予倾向'}</li>
        <li><strong>厌性恋倾向（第 54 题）：</strong>${scores.q54}/5 - ${scores.q54 >= 4 ? '强烈厌恶或回避' : scores.q54 >= 3 ? '有时感到厌恶' : scores.q54 <= 1 ? '基本不厌恶' : '轻微不适'}</li>
        <li><strong>吸引-行为分离（第 55 题）：</strong>${scores.q55}/5 - ${scores.q55 >= 4 ? '吸引不转化为行为的倾向强' : scores.q55 <= 2 ? '吸引与行为相对一致' : '中等分离倾向'}</li>
        <li><strong>行为优先倾向（第 56 题）：</strong>${scores.q56}/5 - ${scores.q56 >= 4 ? '缺乏吸引但渴望行为的倾向强' : scores.q56 <= 2 ? '行为需求与吸引一致' : '中等行为优先倾向'}</li>
        <li><strong>事后体验质量（第 20 题）：</strong>${scores.q20}/5 - ${scores.q20 === 0 ? '无性活动参与经验' : scores.q20 >= 4 ? '经常后悔或不适' : scores.q20 <= 2 ? '通常感到满足' : '体验复杂，时好时坏'}</li>
      </ul>
      <p><strong>作答解读：</strong>${sectionAverages.behavior < 2.5 ? '您的负面体验可能影响亲密关系质量，建议优先考虑个人舒适边界，学习坚定表达拒绝。特别注意您的吸引-行为分离特征（如存在）可能需要在关系中额外沟通。' : sectionAverages.behavior > 3.5 ? '您的开放态度有助于灵活地构建性关系，但仍需确保行为与真实意愿一致，避免为迎合他人而参与。注意您的角色偏好和事后体验质量，这有助于设计更符合您需求的关系模式。' : '您的态度中性，可能在关系中具有灵活性，但需要明确自己的核心边界和舒适区。考虑您的角色偏好和吸引-行为关系特征，以提升关系满意度。'}</p>
    </div>
    <div class="insight-card result-dimension-card">
      ${createResultDimensionHeaderHtml({ index: 3, title: '浪漫吸引维度', score: sectionAverages.romantic, level: getIntensityText(sectionAverages.romantic) })}
      <p><strong>关键发现：</strong></p>
      <ul>
        <li><strong>存在参考：</strong>第 21 题得分${scores.q21}/5 - ${scores.q21 >= 4 ? '明确体验过浪漫吸引' : scores.q21 <= 2 ? '很少或从未体验浪漫吸引' : '偶尔或不确定地体验浪漫吸引'}</li>
        <li><strong>重要性：</strong>第 22 题得分${scores.q22}/5 - ${scores.q22 >= 4 ? '浪漫关系对幸福感至关重要' : scores.q22 <= 2 ? '浪漫关系并非生活必需' : '浪漫是重要但不唯一的需求'}</li>
        <li><strong>区分能力：</strong>第 23 题得分${scores.q23}/5 - ${scores.q23 >= 4 ? '能清晰区分浪漫与性吸引' : scores.q23 <= 2 ? '难以区分不同类型吸引' : '有一定区分能力但不稳定'}</li>
        <li><strong>独立性：</strong>第 25 题得分${scores.q25}/5 - ${scores.q25 === 0 ? '无相关体验，无法评估独立性' : scores.q25 >= 4 ? '浪漫吸引独立于性吸引发生' : scores.q25 <= 2 ? '浪漫吸引常伴随性吸引' : '两者有时独立有时相关'}</li>
      </ul>
      <p><strong>作答解读：</strong>${sectionAverages.romantic > 3.0 && sexualCore <= 2.5 ? '本次浪漫题组与性吸引综合分数不同，但两组题意和计分不同，不能据此推荐特定关系形式。' : sectionAverages.romantic <= 2.0 ? '本组浪漫相关题目评分较低，不能确认无浪漫身份，也不能推断哪种关系更能满足您。' : '本次分数不能判断哪种关系框架适合您；请分别讨论吸引、互动意愿与关系期待。'}</p>
    </div>
    <div class="insight-card result-dimension-card">
      ${createResultDimensionHeaderHtml({ index: 4, title: '情感吸引维度', score: sectionAverages.emotional, level: getIntensityText(sectionAverages.emotional) })}
      <p><strong>关键发现：</strong></p>
      <ul>
        <li><strong>深度需求：</strong>第 27 题得分${scores.q27}/5 - ${scores.q27 >= 4 ? '深层情感联结是幸福感的核心' : scores.q27 <= 2 ? '对情感深度需求较低' : '中等情感联结需求'}</li>
        <li><strong>区分精度：</strong>第 28 题得分${scores.q28}/5 - ${scores.q28 >= 4 ? '能精确区分情感与其他吸引类型' : scores.q28 <= 2 ? '情感边界模糊，易与其他吸引混淆' : '有一定区分能力'}</li>
        <li><strong>关系弹性：</strong>第 29 题得分${scores.q29}/5 - ${scores.q29 >= 4 ? '情感投资高度选择性，深度关系稀少' : scores.q29 <= 2 ? '情感深度在不同关系中相对均匀' : '中等选择性投资模式'}</li>
        <li><strong>主动寻求：</strong>第 30 题得分${scores.q30}/5 - ${scores.q30 >= 4 ? '主动寻求深度情感联结' : scores.q30 <= 2 ? '被动等待情感联结发生' : '偶尔主动寻求'}</li>
      </ul>
      <p><strong>作答解读：</strong>${sectionAverages.emotional > 3.5 ? '情感吸引可能是您的主要亲密感来源，建议优先经营高质量友谊和情感支持网络，将深度对话、共同成长作为关系核心。' : sectionAverages.emotional < 2.5 ? '您可能更注重个人独立空间，少量深度关系或充足独处时间对您很重要。不需要强迫自己建立过多情感联结。' : '您的情感联结需求适中，平衡了深度与广度，可以在维持少数深度关系的同时享受更广泛的社会联系。'}</p>
    </div>
    <div class="insight-card result-dimension-card">
      ${createResultDimensionHeaderHtml({ index: 5, title: '审美吸引维度', score: sectionAverages.aesthetic, level: getIntensityText(sectionAverages.aesthetic) })}
      <p><strong>关键发现：</strong></p>
      <ul>
        <li><strong>分离程度：</strong>第 31 题得分${scores.q31}/5 - ${scores.q31 >= 4 ? '审美欣赏与性幻想高度分离' : scores.q31 <= 2 ? '审美常自动触发性联想' : '审美与性欲部分关联'}</li>
        <li><strong>欣赏终止点：</strong>第 32 题得分${scores.q32}/5 - ${scores.q32 >= 4 ? '能纯欣赏而无占有欲' : scores.q32 <= 2 ? '欣赏易转化为接近冲动' : '欣赏与行动意图并存'}</li>
        <li><strong>性别中立性：</strong>第 34 题得分${scores.q34}/5 - ${scores.q34 >= 4 ? '审美不受性取向限制' : scores.q34 <= 2 ? '审美与择偶高度绑定' : '审美有一定性别偏好'}</li>
        <li><strong>即时反应：</strong>第 35 题得分${scores.q35}/5 - ${scores.q35 >= 4 ? '第一反应是纯审美欣赏' : scores.q35 <= 2 ? '第一反应是接近或占有欲' : '两者混合'}</li>
      </ul>
      <p><strong>作答解读：</strong>${sectionAverages.aesthetic > 3.5 ? '您对本组审美吸引描述的评分较高；这不测量艺术能力、审美水平或创造力。可记录哪些外貌、声音或风格令您欣赏。' : sectionAverages.aesthetic < 2.5 ? '本组评分较低，不能据此判断您的审美能力、艺术兴趣或愉悦来源。' : '本组评分处于本站中间范围；这不证明您在审美与行动之间存在某种平衡。'}</p>
    </div>
    <div class="insight-card result-dimension-card">
      ${createResultDimensionHeaderHtml({ index: 6, title: '感官吸引维度', score: sectionAverages.sensual, level: getIntensityText(sectionAverages.sensual) })}
      <p><strong>关键发现：</strong></p>
      <ul>
        <li><strong>功能性需求：</strong>第 37 题得分${scores.q37}/5 - ${scores.q37 >= 4 ? '身体接触是重要的情绪调节工具' : scores.q37 <= 2 ? '对身体接触需求很低' : '中等身体接触需求'}</li>
        <li><strong>意图解码：</strong>第 38 题得分${scores.q38}/5 - ${scores.q38 >= 4 ? '能清晰区分感官与性意图' : scores.q38 <= 2 ? '常担心触碰被误解为性暗示' : '有一定区分能力但不稳定'}</li>
        <li><strong>关系普适性：</strong>第 39 题得分${scores.q39}/5 - ${scores.q39 >= 4 ? '触觉需求广泛适用于多种关系' : scores.q39 <= 2 ? '触觉需求高度集中于伴侣关系' : '触觉需求有选择性'}</li>
        <li><strong>表达主动性：</strong>第 40 题得分${scores.q40}/5 - ${scores.q40 >= 4 ? '主动表达触觉需求' : scores.q40 <= 2 ? '很少表达触觉需求' : '偶尔表达触觉需求'}</li>
      </ul>
      <p><strong>作答解读：</strong>${sectionAverages.sensual > 3.0 ? '非性身体接触可能是您表达和接收关爱的重要方式，建议在关系中明确沟通您的触觉偏好，建立清晰的触碰边界和共识。考虑将拥抱、握手、依偎等作为重要的关系仪式。' : sectionAverages.sensual < 2.0 ? '您可能更偏好语言交流、共同活动或礼物赠送等亲密表达方式，触觉不是您的主要连接渠道。明确告知他人您的偏好，避免不必要的触碰压力。' : '您的触觉需求适中，能在需要时享受身体接触，也能在独处时感到满足。这种灵活性有助于适应不同关系和情境。'}</p>
    </div>
    <div class="insight-card result-dimension-card">
      ${createResultDimensionHeaderHtml({ index: 7, title: '自我认知维度', score: sectionAverages.self, level: getIntensityText(sectionAverages.self) })}
      <p><strong>关键发现：</strong></p>
      <ul>
        <li><strong>差异感知：</strong>第 41 题得分${scores.q41}/5 - ${scores.q41 >= 4 ? '强烈意识到自身模式与主流不同' : scores.q41 <= 2 ? '较少感知到自身独特性' : '偶尔察觉差异但不强烈'}</li>
        <li><strong>接纳程度：</strong>第 42 题得分${scores.q42}/5 - ${scores.q42 >= 4 ? '高度自我接纳，身份认同稳固' : scores.q42 <= 2 ? '存在内部冲突或否认' : '中立态度，正在适应'}</li>
        <li><strong>知识获取：</strong>第 43 题得分${scores.q43}/5 - ${scores.q43 >= 4 ? '主动深入学习谱系知识' : scores.q43 <= 2 ? '信息接触有限' : '中等探索兴趣'}</li>
        <li><strong>沟通实践：</strong>第 44 题得分${scores.q44}/5 - ${scores.q44 >= 4 ? '主动在关系中沟通吸引模式' : scores.q44 <= 2 ? '很少沟通吸引模式' : '偶尔或选择性沟通'}</li>
      </ul>
      <p><strong>作答解读：</strong>${sectionAverages.self > 3.5 ? '您在这些自我理解与表达题目上的评分较高。它不能证明成熟度，也不要求您采用标签或向他人公开。' : sectionAverages.self < 2.5 ? '这些题目的较低评分不代表缺乏自我认识，也可能与标签不适用或不便公开有关。是否阅读资料、交流或记录由您决定。' : '这些题目得分处于本站中间范围，不能据此划分自我认识的发展阶段；可以继续观察，也可以暂不使用标签。'}</p>
    </div>
  </div>`;

  const tableSections = [
    { name: '性吸引核心', start: 1, end: 15, reverse: [5, 6, 7, 12] },
    { name: '性行为态度', start: 16, end: 20, reverse: [20] },
    { name: '浪漫吸引', start: 21, end: 25, reverse: [] },
    { name: '情感吸引', start: 26, end: 30, reverse: [] },
    { name: '审美吸引', start: 31, end: 35, reverse: [] },
    { name: '感官吸引', start: 36, end: 40, reverse: [] },
    { name: '自我认知', start: 41, end: 45, reverse: [] },
  ];

  const describeSection = (name: string, avg: number) => {
    if (name === '性行为态度') {
      return `${sexualBehaviorAnalysis.comprehensiveLabel}；这里描述的是参与性行为的舒适度与偏好，不代表性吸引一定高或低。`;
    }
    const descriptions: Record<string, string> = {
      '性吸引核心':
        avg >= 3.5
          ? '性吸引通常较容易出现，频率与明确度相对较高；这与是否愿意实际参与性行为仍是两件事。'
          : avg >= 2.5
            ? '性吸引存在但强度或频率居中，可能受对象、关系安全感与情境影响。'
            : avg >= 1.5
              ? '性吸引较少、较弱或较依赖条件，适合继续区分低频吸引、灰性恋与半性恋线索。'
              : '性吸引很少或几乎不出现，无性恋谱系线索较突出；浪漫、审美和亲密需求仍可独立存在。',
      '浪漫吸引':
        avg >= 3.5
          ? '建立恋爱关系、进行浪漫互动或成为彼此特别的人的愿望较明确，可与性吸引同时或独立出现。'
          : avg >= 2.5
            ? '浪漫吸引会在部分对象或情境中出现，但不一定稳定或强烈。'
            : '浪漫吸引较少；这不等于缺少情感联结，也不直接决定是否属于无浪漫谱系。',
      '情感吸引':
        avg >= 3.5
          ? '您较重视理解、倾诉与深层情感联结，这种联结可以完全不包含性吸引。'
          : avg >= 2.5
            ? '情感联结需求会随关系与信任程度变化，并非对所有对象都同样明显。'
            : '主动建立深层情感联结的倾向较低，可能更依赖少数关系、时间或安全感。',
      '审美吸引':
        avg >= 3.5
          ? '您较常欣赏外貌、气质或风格，但“觉得好看”本身不能作为存在性吸引的证据。'
          : avg >= 2.5
            ? '审美欣赏存在但并非持续主轴，可能集中在特定风格或对象。'
            : '外貌与气质带来的欣赏较少，或不是您注意他人的主要方式。',
      '感官吸引':
        avg >= 3.5
          ? '您较明确地渴望拥抱、依偎或非性触碰；需要把触觉亲密与性接触愿望分开理解。'
          : avg >= 2.5
            ? '非性身体亲密的需求受对象、边界与安全感影响较大。'
            : '对拥抱、依偎等非性触碰的主动需求较低，个人边界可能更重要。',
      '自我认知':
        avg >= 3.5
          ? '您较能识别、接纳并沟通自己的吸引模式，当前结果更适合用于细化描述。'
          : avg >= 2.5
            ? '您已形成部分理解，但标签、差异感与沟通方式仍在探索中。'
            : '您可能仍在辨别体验与学习相关概念，当前分数更适合作为问题清单，而不是身份结论。',
    };
    return descriptions[name] || '';
  };

  const sectionRows = tableSections
    .map((sec) => {
      const avg = calculateSectionAvgStrict(sec.start, sec.end, sec.reverse);
      return `<tr>
        <td><strong>${sec.name}</strong></td>
        <td style="text-align: center;"><strong>${avg.toFixed(1)}</strong></td>
        <td>${getIntensityText(avg)}</td>
        <td>${describeSection(sec.name, avg)}</td>
      </tr>`;
    })
    .join('');

  const tableHeaders = ['维度', '均分', '当前位置', '当前解读'];
  const sectionScoresHtml = enhanceResultTablesHtml(`<h3>各部分得分详情</h3><table class="result-score-table">
    <colgroup><col><col><col><col></colgroup>
    <thead><tr>${tableHeaders.map((label) => `<th>${label}</th>`).join('')}</tr></thead>
    <tbody>${sectionRows}</tbody>
  </table>`, tableHeaders);

  const asexualPattern =
    sexualCore > 2.5
      ? '核心题组加权均分高于本站的 2.5 分界；题组混合吸引、幻想和行为愿望，不能据此判断吸引的频率或自发性。'
      : sexualCore <= 0.5
        ? '核心题组加权均分不高于本站的 0.5 分界；低分不能确认没有性吸引，也不能排除不适用选项的影响。'
        : '核心题组加权均分处于本站两个分界之间，不能据此确定吸引较弱、较少或需要特定条件。';
  const asexualTypeNote =
    primaryTypes.length + subTypes.length > 0
      ? '部分题目触发了细分术语的阅读提示，具体对应题目可在下方查看。'
      : '当前回答未触发细分术语提示，这不排除相关体验。';
  const asexualOverview =
    '本站预设规则显示“' +
    baseType +
    '”的阅读提示；没有群体常模或身份识别效度。' +
    asexualPattern +
    asexualTypeNote +
    '请结合长期频率与实际舒适度阅读，结果不能替您决定身份标签。';
  const isAllosexual = baseType.startsWith('有性恋');

  const { scoreSummaryHtml, typeJudgmentHtml } = renderResultSummaryHtml({
    title: baseType,
    metrics: [
      { label: '核心性吸引', value: `${sexualCore.toFixed(1)} / 5.0` },
      { label: '主类型提示数', value: String(primaryTypes.length) },
      ...(isAllosexual ? [] : [{ label: '亚型提示数', value: String(subTypes.length) }]),
    ],
    lead: asexualOverview,
  });

  const reflectionActions = [
    {
      title: '分开记录性吸引与其他体验',
      text: '分别记录性吸引、身体唤起、幻想、浪漫吸引、审美吸引、感官亲近和现实行为意愿。它们可以同时出现，也可以彼此独立。',
    },
    {
      title: '观察性吸引出现的条件',
      text: `本次核心性吸引均分为 ${sexualCore.toFixed(1)} / 5.0。回想最近几次相关体验，留意对象、情感联结、频率、强度和持续时间是否存在稳定规律。`,
    },
    {
      title: '尊重现实意愿与行为边界',
      text: '有过性行为不等于一定体验过性吸引；体验到性吸引也不等于愿意实践。任何现实互动都需要在当时针对具体行为确认同意。',
    },
    {
      title: '保留标签选择空间',
      text: `“${baseType}”只是对本次作答模式的概括。${primaryTypes.length + subTypes.length > 0 ? '细分维度可用来描述条件差异，' : ''}您可以采用、暂缓或放弃任何标签。`,
    },
    {
      title: '在合适时机重新作答',
      text: '当关系状态、生活环境或自我理解发生变化时，可以再次作答。比较长期模式和情境差异，不必追求固定分数或用结果证明身份。',
    },
  ];

  const mainInterpretationHtml = `${mainInterpretation}${generalTip}<div style="margin-top: 30px;">${detailedAnalysis}</div>`;
  const suggestionsHtml = renderReflectionActionsHtml(reflectionActions);

  const radarAvg = (start: number, end: number) => {
    let total = 0;
    for (let i = start; i <= end; i += 1) total += scores[`q${i}`];
    return total / (end - start + 1);
  };

  return {
    scoreSummaryHtml,
    typeJudgmentHtml,
    mainInterpretationHtml,
    sectionScoresHtml,
    suggestionsHtml,
    radar: {
      labels: ['性吸引', '浪漫吸引', '情感联结', '审美吸引', '感官亲密', '自我认知'],
      values: [
        sexualCore,
        radarAvg(21, 25),
        radarAvg(26, 30),
        radarAvg(31, 35),
        radarAvg(36, 40),
        radarAvg(41, 45),
      ],
      datasetLabel: '吸引谱系维度',
      max: 5,
    },
  };
}
