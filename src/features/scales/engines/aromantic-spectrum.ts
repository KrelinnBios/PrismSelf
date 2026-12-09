import type { ScaleComputedResult } from '../types';
import { createResultDimensionHeaderHtml, renderReflectionActionsHtml, renderResultSummaryHtml, enhanceResultTablesHtml } from './shared';

interface IdentifiedType {
  name: string;
  type: 'primary' | 'sub';
  score: number;
  desc: string;
  keyQuestions: { q: number | 'core'; score: number; desc: string }[];
}

export function computeAromanticResult(
  answersRaw: Record<string, string>,
): ScaleComputedResult {
  const scores: Record<string, number> = {};
  for (let i = 1; i <= 45; i += 1) {
    scores[`q${i}`] = parseInt(answersRaw[`q${i}`], 10);
  }

  // 1. 核心浪漫吸引加权平均分（前10题权重2倍；第5、6、7、12题反向计分且0保持0）
  const calculateRomanticCore = () => {
    let total = 0;
    let weightedCount = 0;
    for (let i = 1; i <= 10; i += 1) {
      let value = scores[`q${i}`];
      if (i === 5 || i === 6 || i === 7) {
        value = value === 0 ? 0 : 6 - value;
      }
      total += value * 2;
      weightedCount += 2;
    }
    for (let i = 11; i <= 15; i += 1) {
      let value = scores[`q${i}`];
      if (i === 12) {
        value = value === 0 ? 0 : 6 - value;
      }
      total += value;
      weightedCount += 1;
    }
    return weightedCount ? parseFloat((total / weightedCount).toFixed(1)) : 0;
  };

  const romanticCore = calculateRomanticCore();

  // 2. 扫描主型与亚型
  const scanAllTypes = (): IdentifiedType[] => {
    const allTypes: IdentifiedType[] = [];

    if (
      romanticCore >= 0.5 &&
      romanticCore <= 2.5 &&
      scores.q5 >= 4 &&
      scores.q10 <= 2 &&
      scores.q33 >= 3
    ) {
      allTypes.push({
        name: '半浪漫 (Demiromantic)',
        type: 'primary',
        score: scores.q5,
        desc: '仅在与特定对象建立深度情感联结后，才可能体验到浪漫吸引。',
        keyQuestions: [
          { q: 5, score: scores.q5, desc: '情感联结前提' },
          { q: 10, score: scores.q10, desc: '对象范围' },
          { q: 33, score: scores.q33, desc: '其他吸引前提' },
        ],
      });
    }

    if (
      romanticCore >= 0.5 &&
      romanticCore <= 2.5 &&
      scores.q4 <= 2 &&
      (scores.q6 >= 4 || scores.q7 >= 4) &&
      scores.q13 <= 2
    ) {
      allTypes.push({
        name: '灰浪漫 (Greyromantic)',
        type: 'primary',
        score: Math.max(scores.q6, scores.q7),
        desc: '仅在特定情境或条件下，才可能体验到微弱或模糊的浪漫吸引，频率低且不稳定。',
        keyQuestions: [
          { q: 4, score: scores.q4, desc: '频率' },
          { q: 6, score: scores.q6, desc: '情境依赖' },
          { q: 7, score: scores.q7, desc: '强度微弱' },
          { q: 13, score: scores.q13, desc: '随机性' },
        ],
      });
    }

    if (romanticCore <= 0.5) {
      allTypes.push({
        name: '无浪漫 (Aromantic)',
        type: 'primary',
        score: 5 - romanticCore * 2,
        desc: '完全或几乎不体验浪漫吸引，但可能仍有情感、审美或其他类型的吸引。',
        keyQuestions: [{ q: 'core', score: romanticCore, desc: '核心浪漫吸引均分' }],
      });
    }

    const subtypeConfigs = [
      {
        q: 12,
        name: '无参与浪漫 (Aegoromantic)',
        desc: '可能有抽象的浪漫幻想、欣赏浪漫作品或内容，但不愿意在现实中参与任何涉及他人的浪漫关系。',
      },
      {
        q: 31,
        name: '流动无浪漫 (Aroflux)',
        desc: '浪漫吸引的强度和频率随时间、情绪或环境波动，有时接近无浪漫，有时接近灰浪漫。',
      },
      {
        q: 32,
        name: '突发无浪漫 (Arospike)',
        desc: '平时基本不体验浪漫吸引，但会间歇性地经历短暂而相对强烈的浪漫吸引。',
      },
      {
        q: 33,
        name: '触发浪漫 (Apresromantic)',
        desc: '浪漫吸引的产生需要其他类型吸引（如情感吸引、审美吸引等）作为前提条件。',
      },
      {
        q: 34,
        name: '磨损浪漫 (Frayromantic)',
        desc: '对陌生人或关系尚浅的对象容易产生浪漫吸引，但随着情感联结的加深和关系的发展，浪漫吸引反而会减弱或消失。',
      },
      {
        q: 35,
        name: '单向浪漫 (Lithromantic / Akioromantic)',
        desc: '能够对他人产生浪漫吸引，但当这种吸引得到回应或可能发展为双向关系时，反而会产生不适感或失去兴趣。',
      },
      {
        q: 36,
        name: '回应浪漫 (Reciproromantic)',
        desc: '仅在明确感知到对方对自己存在浪漫吸引时，才可能对该对象产生相应的浪漫吸引。',
      },
      {
        q: 37,
        name: '厌浪漫 (Apothiromantic)',
        desc: '对浪漫关系本身存在强烈的反感、厌恶或回避情绪，明确拒绝参与任何形式的浪漫互动。',
      },
      {
        q: 38,
        name: '不渴望关系浪漫 (Orchidromantic)',
        desc: '能够体验到浪漫吸引，但不希望将这种吸引转化为实际的浪漫关系。',
      },
      {
        q: 39,
        name: '渴望关系浪漫 (Cupioromantic)',
        desc: '尽管缺乏典型的浪漫吸引体验，但基于寻求亲密感、情感联结、好奇心或其他非浪漫动机，仍然渴望建立浪漫关系。',
      },
      {
        q: 40,
        name: '疑浪漫 (Quoiromantic)',
        desc: '对"浪漫吸引"这一概念本身存在理解困难，无法确定自己是否曾经体验过浪漫吸引，也不确定该概念是否适用于描述自己的体验。',
      },
      {
        q: 41,
        name: '同感浪漫 (Idemromantic)',
        desc: '内在感受中浪漫与柏拉图式吸引没有明显区别，可能根据相处方式等其他因素区分关系；不只是暂时拿不准。',
      },
      {
        q: 42,
        name: '止于喜欢浪漫 (Desinoromantic)',
        desc: '部分人用此标签描述会喜欢某人，但这种喜欢并未发展为其所理解的完整浪漫吸引；小众术语用法不一。',
      },
      {
        q: 43,
        name: '浪漫行为偏好者 (Bellusromantic)',
        desc: 'Bellusromantic 指对某些通常被视为浪漫的行为感兴趣，但不想建立浪漫关系。仅凭第 43 题询问的主题兴趣，不足以识别这一经验。',
      },
      {
        q: 44,
        name: '接受浪漫 (Accipioromantic)',
        desc: '愿意接受来自他人的浪漫表达或浪漫关系，但缺乏主动发起或表达浪漫的意愿。',
      },
      {
        q: 45,
        name: '给予浪漫 (Placioromantic)',
        desc: '愿意为他人提供浪漫表达或浪漫关怀，但不期望或不愿意成为浪漫互动的被动接受方。',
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

  const isMultipleAromantic = () => {
    if (romanticCore >= 0.5 && romanticCore <= 2.5) {
      if (
        primaryTypes.length >= 2 ||
        (primaryTypes.length >= 1 && subTypes.length >= 1) ||
        subTypes.length >= 2
      ) {
        return true;
      }
    }
    if (romanticCore <= 0.5 && subTypes.length >= 1) {
      return true;
    }
    return false;
  };

  const multipleAromantic = isMultipleAromantic();

  const getPrimaryTypeDescription = (typeName: string) => {
    const descriptions: Record<string, string> = {
      '半浪漫 (Demiromantic)':
        '半浪漫通常指仅在建立情感联结后才可能出现浪漫吸引。联结是前提，不保证吸引会出现，也没有统一的等待时长。它不能预测关系发展速度、深度或稳定性。是否用这一词描述自己，应由您结合实际体验决定。',
      '灰浪漫 (Greyromantic)':
        '灰浪漫可用于描述浪漫吸引较少、较弱、模糊或仅在某些条件下出现等体验；不同人的用法可能不同。它没有统一的次数或强度界值，不能用本站分数确认，也不必把它理解成必须位于某条连续刻度上的固定位置。',
    };
    return descriptions[typeName] || '这是可供自主了解的社群术语，本站得分不能证明其适用。';
  };

  const getPrimaryTypeImplications = (typeName: string) => {
    const implications: Record<string, string> = {
      '半浪漫 (Demiromantic)': `<p><strong>关系发展：</strong></p>
           <ul>
               <li><strong>节奏耐心：</strong>您需要时间培养情感联结，速食关系或一见钟情模式可能不适合您。给自己和伴侣足够的时间，不必与他人比较进度。</li>
               <li><strong>沟通重点：</strong>在关系中，情感深度和信任比外表或浪漫技巧更重要。明确告诉伴侣您需要情感基础才能发展浪漫吸引。</li>
               <li><strong>自我接纳：</strong>如果这一描述适合您，不必与他人比较吸引出现的速度或强度；吸引模式不能预测关系的深度或稳定性。</li>
               <li><strong>伴侣选择：</strong>寻找愿意投入时间建立情感基础的伴侣，避免那些急于推进浪漫关系的人。明确沟通您的模式，筛选出能理解您的人。</li>
               <li><strong>关系框架：</strong>考虑从深度友谊发展而来的关系，或者明确寻找也重视情感深度的伴侣。</li>
           </ul>`,
      '灰浪漫 (Greyromantic)': `<p><strong>生活适应：</strong></p>
           <ul>
               <li><strong>模式接纳：</strong>接受您的浪漫吸引是偶尔的、条件性的，不必强迫自己符合主流频率。您的“灰色”体验本身就是完整的、有效的。</li>
               <li><strong>关系设计：</strong>建立能理解浪漫吸引较少出现的关系框架。与伴侣沟通您的模式，比如“偶尔有，大多无”。</li>
               <li><strong>自我定义：</strong>您不需要在“有浪漫”和“无浪漫”之间二选一，灰区本身就是完整身份。您可以认同为“灰浪漫”而不需要进一步归类。</li>
               <li><strong>情境优化：</strong>识别触发您浪漫吸引的情境（如特定情绪、环境、互动方式），但不强求它有规律。可以创造这些情境，但接受它不一定每次都有效。</li>
               <li><strong>沟通策略：</strong>向伴侣解释您的浪漫吸引是“稀有事件”而非“日常体验”，设定合理的期望值。</li>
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
           <li><strong>区分不同类型吸引：</strong>确保正确区分浪漫吸引、情感吸引、审美吸引和感官吸引</li>
           <li><strong>重新测试：</strong>如有疑问，可以重新做一次测试</li>
       </ul>
       <h4 style="color: #ff9800; margin-top: 20px;">为什么结果可能有矛盾？</h4>
       <ul style="background-color: #e8f5e9; padding: 15px; border-radius: 6px;">
           <li><strong>复杂性：</strong>人类浪漫吸引体验可能流动、可能随情境而变，也可能是非典型的组合</li>
           <li><strong>探索过程：</strong>您可能正处于身份探索或转变的过程中</li>
           <li><strong>理解偏差：</strong>某些概念（如浪漫吸引与其他吸引的区别）需要时间来理解和区分</li>
           <li><strong>体验多样性：</strong>人类体验有时丰富到难以被分类系统完整捕捉</li>
       </ul>
       <p style="margin-top: 15px; font-size: 0.95em; color: #666;">
           <strong>重要提示：</strong>本结果基于您的当前回答计算。如果您觉得结果与您的实际体验不符，
           可以：①相信当前结果，接受可能存在的复杂性；②重新测试，更仔细地作答；③将疑问点作为自我探索的起点。
           身份认同是一个持续的过程，不必急于一次确定。
       </p>
   </div>`;

  if (romanticCore > 2.5) {
    baseType = '有浪漫 (Alloromantic)';
    mainInterpretation = `<h3>有浪漫特征解读</h3>
       <p><strong>什么是“有浪漫”？</strong></p>
       <p>有浪漫 (Alloromantic) 指的是那些能够规律、自发地体验浪漫吸引的人群。这是人类浪漫吸引谱系中占比最大的一类，也是社会主流认知中的“常态”模式。这个词本身是中性的，仅仅描述了一种吸引模式的存在，不带有任何价值判断。</p>
       <p><strong>可自行核对的描述：</strong></p>
       <ul>
           <li><strong>浪漫吸引强度：</strong>核心题组达到本站较高分段。由于题目混合吸引、幻想和关系愿望，这不直接意味着吸引频繁、强烈或明确。</li>
           <li><strong>自发幻想：</strong>如有关于约会或共同生活的想象，可以分别记录幻想内容及是否希望自己参与；幻想本身不能证明浪漫吸引。</li>
           <li><strong>情感反应：</strong>您可能体验过因某人而产生的情感悸动，如心跳加速、温暖感或兴奋感，这些反应通常是无法靠意志控制的。</li>
           <li><strong>行为意愿：</strong>吸引与是否希望接近对方、发展关系是不同问题，吸引也不必伴随迫切的行动愿望。</li>
           <li><strong>对象广度：</strong>您的浪漫吸引可能指向较广泛类型的人，而不是仅限于极少数符合特定条件的个体。</li>
       </ul>
       <p><strong>重要澄清：</strong></p>
       <p>1. <strong>有浪漫是一个中性描述</strong>，没有优劣之分，只是描述了一种吸引模式的存在频率和强度。</p>
       <p>2. <strong>这并不妨碍您拥有丰富的其他吸引</strong>，您可能同时体验强烈的情感吸引、深刻的智力共鸣、纯粹的审美欣赏或舒适的感官接触。</p>
       <p>3. <strong>您可能仍然有独特的偏好、条件和边界</strong>，比如特定的情境触发、情绪依赖或对象类型偏好，这些都可以在详细的维度分析中找到。</p>
       <p>4. <strong>有浪漫内部也有巨大差异</strong>，从每周几次到每天多次，从微弱感受到强烈驱动，您的具体模式是独特的。</p>
       <p><strong>生活启示：</strong></p>
       <p>作为有浪漫者，您可能会发现：</p>
       <ul>
           <li>社会主流叙事与您的体验有更多共鸣</li>
           <li>建立包含浪漫元素的亲密关系相对符合社会预期</li>
           <li>但仍需关注浪漫吸引与其他吸引的平衡，避免让浪漫吸引主导所有关系决策</li>
           <li>理解并尊重无浪漫谱系人群的体验差异</li>
       </ul>`;
  } else if (romanticCore <= 0.5) {
    if (multipleAromantic) {
      baseType = '多重无浪漫 (Myrromantic)';
      const subtypeList = subTypes
        .map((st) => `<li><strong>${st.name}</strong>（第${st.keyQuestions[0].q}题得分${st.score}/5）：${st.desc}</li>`)
        .join('');
      mainInterpretation = `<h3>多重无浪漫特征解读</h3>
           <p><strong>无浪漫的核心特征：</strong></p>
           <p>本页根据综合分数显示以下术语介绍。综合分数混合多种题意，不能直接证明您是否体验吸引；以下内容需要您自行对照，不能当作已确认的个人画像。</p>
           <p><strong>什么是多重无浪漫？</strong></p>
           <p>多重无浪漫 (Myrromantic) 描述的是同时符合无浪漫谱系中两种或多种身份特征的情况。这一标签由个人自主使用；本页没有提供其在人群中的出现比例。</p>
           <p><strong>您的具体组合：</strong></p>
           <ul>
               <li><strong>可自行了解的术语：无浪漫 (Aromantic)</strong> - 几乎或完全不体验浪漫吸引，这是术语的常见描述，不是本次作答已证明的事实。</li>
               ${subtypeList}
           </ul>
           <p><strong>这意味着：</strong></p>
           <p>1. 多个题目得分较高只表示本次回答涉及不同描述，不证明某种固定身份组合。</p>
           <p>2. 这些特征可能<strong>同时存在</strong>，也可能在不同情境下<strong>交替显现</strong>，形成动态的吸引图谱。</p>
           <p>3. 这些阅读提示是否贴合您的体验，需要由您结合实际情况判断。</p>
           <p>4. 您可能需要<strong>灵活的关系策略</strong>来应对不同特征的显现，比如在某些时期完全无浪漫，在某些情境下有特定模式的微弱吸引。</p>
           <p><strong>生活启示：</strong></p>
           <p>如果您认同多个标签，可按实际需要考虑：</p>
           <ul>
               <li>您的体验可能需要更细致的解释才能被他人理解</li>
               <li>建立关系时需要沟通您的复杂性，而不是简化成单一标签</li>
               <li>您可能在不同关系中寻求不同的连接方式</li>
               <li>自我接纳包括接纳这种复杂性，而不是追求简单的分类</li>
           </ul>`;
    } else {
      baseType = '无浪漫 (Aromantic)';
      mainInterpretation = `<h3>无浪漫特征解读</h3>
           <p><strong>什么是“无浪漫”？</strong></p>
           <p>无浪漫 (Aromantic) 指的是那些完全或几乎不体验浪漫吸引的人群。这<strong>不是一种疾病、缺陷或选择</strong>，而是一种自然的浪漫取向，就像异性浪漫、同性浪漫或双性浪漫一样，是人类多元浪漫取向谱系中的一种。</p>
           <p><strong>可自行核对的描述：</strong></p>
           <ul>
               <li><strong>浪漫吸引较少：</strong>您可能从未或极少产生过想与特定对象建立浪漫关系的冲动。当别人谈论浪漫心动或恋爱感觉时，您可能较难共鸣。</li>
               <li><strong>幻想模式：</strong>如果有过与浪漫相关的幻想，它们可能是抽象的、不涉及具体人物的，或者完全没有。任何浪漫相关的想法都可能是理性的、分析性的，而非感性的、冲动的。</li>
               <li><strong>情感反应：</strong>您的情感反应可能与浪漫吸引脱钩，或者即使有情感反应（如温暖感、兴奋感）也不伴随心理上的浪漫欲望或对特定他人的吸引。</li>
               <li><strong>社会体验：</strong>您可能难以理解社会中对浪漫的普遍关注和讨论，感到自己像个“旁观者”，在一旁看着别人投入其中。</li>
               <li><strong>关系模式：</strong>在亲密关系中，您可能更重视情感联结、智力共鸣、共同兴趣或生活陪伴，而非浪漫互动。</li>
           </ul>
           <p><strong>重要澄清：</strong></p>
           <p>1. <strong>无浪漫 ≠ 无情感：</strong>您仍然可以渴望和体验深度情感联结、亲密友谊和亲情。许多无浪漫者有强烈的情感倾向，渴望分享生活、相互支持、共同成长，只是不包含浪漫元素。</p>
           <p>2. <strong>无浪漫 ≠ 情感功能障碍：</strong>这是浪漫吸引的缺乏，而非情感能力的缺失。一些无浪漫者有丰富的情感体验和表达能力，只是不将这些与浪漫吸引联系起来。</p>
           <p>3. <strong>无浪漫 ≠ 浪漫压抑：</strong>这不是因为创伤、信仰或心理问题导致的压抑，而是一种内在的、自然的体验模式。</p>
           <p>4. <strong>无浪漫 ≠ 反对浪漫：</strong>您可能对浪漫持积极、中立或消极态度，这与是否体验浪漫吸引是两个独立维度。</p>
           <p><strong>生活启示：</strong></p>
           <p>如果您认同这一标签，可按实际需要考虑：</p>
           <ul>
               <li>需要花时间向他人解释您的体验，因为这是少数派体验</li>
               <li>寻找理解并尊重您无浪漫身份的伴侣或朋友很重要</li>
               <li>您的关系模式可能需要创新，探索无浪漫亲密关系、酷儿柏拉图式关系等</li>
               <li>加入无浪漫社区（如 AUREA、中文无浪漫社群）可以提供归属感和支持</li>
               <li>您的幸福感来源可能更多元，比如事业成就、个人成长、深度友谊、艺术创造等</li>
           </ul>`;
    }
  } else {
    if (multipleAromantic) {
      baseType = '多重无浪漫 (Myrromantic)';
      const typeDetails = [...primaryTypes, ...subTypes]
        .map((t) => `<li><strong>${t.name}</strong>（得分${t.score}/5）：${t.desc}</li>`)
        .join('');
      mainInterpretation = `<h3>多重无浪漫特征解读</h3>
           <p><strong>谱系定位：</strong></p>
           <p>本次综合分数触发了本站的谱系术语提示，不能确定您在谱系中的位置。以下只是可自行核对的经验描述：</p>
           <ul>
               <li><strong>频率极低</strong>（如一年仅几次，甚至更少）</li>
               <li><strong>强度非常微弱</strong>（模糊、易被忽略、转瞬即逝）</li>
               <li><strong>条件非常严格</strong>（仅在特定情境、情绪状态、或与特定类型的人互动时触发）</li>
               <li><strong>对象极其有限</strong>（一生中只对极少数人产生过吸引）</li>
               <li><strong>模式不稳定</strong>（有时有，有时无，没有规律可循）</li>
           </ul>
           <p><strong>什么是多重无浪漫？</strong></p>
           <p>多重无浪漫 (Myrromantic) 描述的是同时符合无浪漫谱系中多种身份认同特征的情况。这反映了人类吸引体验的复杂性——我们的体验很少是单一、纯粹的，而常常是多种模式的混合、交替或叠加。</p>
           <p><strong>您的具体组合：</strong></p>
           <ul>${typeDetails}</ul>
           <p><strong>这种多重性意味着：</strong></p>
           <p>1. 您的体验是<strong>动态且情境依赖的</strong>，可能在不同时间、不同关系中表现出不同特征。</p>
           <p>2. 单一的“灰浪漫”或“半浪漫”标签可能<strong>无法完整捕捉您的复杂性</strong>，您需要更灵活的身份框架。</p>
           <p>3. 您可能需要<strong>多维度的关系策略</strong>来应对不同的吸引模式，以及与不同伴侣的互动方式。</p>
           <p>4. 您的自我认知可能经历<strong>更多探索和调整</strong>，因为您的模式可能随时间演变。</p>
           <p><strong>生活启示：</strong></p>
           <p>如果您认同多个标签，可按实际需要考虑：</p>
           <ul>
               <li>您的吸引模式可能需要用一段描述而非单一词汇来解释</li>
               <li>建立关系时，沟通您的复杂模式比简单出柜更重要</li>
               <li>您可能需要尝试不同的关系形式，找到最适合您当前模式的那一种</li>
               <li>允许自己的身份随时间变化，不必固着于特定标签</li>
               <li>寻找能理解复杂性、不要求简单分类的伴侣和朋友</li>
           </ul>`;
    } else if (primaryTypes.length === 1 && subTypes.length === 0) {
      const primaryType = primaryTypes[0];
      baseType = primaryType.name;
      const keyQuestionsDesc = primaryType.keyQuestions
        .map((kq) =>
          kq.q === 'core'
            ? `核心浪漫吸引加权均分：${kq.score.toFixed(1)}/5（极低）`
            : `第${kq.q}题（${kq.desc}）：${kq.score}/5 分`,
        )
        .join('；');
      mainInterpretation = `<h3>${primaryType.name}特征解读</h3>
           <p><strong>什么是“${primaryType.name.split(' ')[0]}”？</strong></p>
           <p>${primaryType.desc}</p>
           <p><strong>可自行核对的描述：</strong></p>
           <ul>
               <li><strong>核心分数：</strong>您的核心题组加权均分为${romanticCore.toFixed(1)}分（满分 5 分）。这是本站混合题组的计算结果，不能单独说明吸引强度、频率或出现条件。</li>
               <li><strong>关键特征：</strong>${keyQuestionsDesc}</li>
               <li><strong>体验特点：</strong>${getPrimaryTypeDescription(primaryType.name)}</li>
           </ul>
           <p><strong>生活启示：</strong></p>
           ${getPrimaryTypeImplications(primaryType.name)}`;
    } else if (primaryTypes.length === 0 && subTypes.length === 1) {
      const subType = subTypes[0];
      baseType = `无浪漫谱系 / ${subType.name}`;
      mainInterpretation = `<h3>${subType.name}特征解读</h3>
           <p><strong>谱系定位：</strong></p>
           <p>本站规则选出了以下术语供了解，不能据此判断您的吸引是否频繁或稳定。您的核心浪漫吸引分数${romanticCore.toFixed(1)}分（满分 5 分）仅解释为什么出现本站提示，不能作为身份依据。</p>
           <p><strong>什么是“${subType.name.split(' ')[0]}”？</strong></p>
           <p>${subType.desc}</p>
           <p><strong>您的回答表明：</strong></p>
           <ul>
               <li><strong>关键题目：</strong>第${subType.keyQuestions[0].q}题得分${subType.score}/5 分，达到本站显示该术语提示的自设分界（≥4 分）；此分界未经验证，不是身份识别标准。</li>
               <li><strong>分数依据：</strong>这结合您${romanticCore.toFixed(1)}分的核心浪漫吸引均分，形成了这一参考。</li>
               <li><strong>模式参考：</strong>相关回答触发了本站预设提示；请自行对照术语定义，单题高分不能证明身份。</li>
           </ul>
           <p><strong>与其他维度的关系：</strong></p>
           <p>这种特定模式可能会影响：</p>
           <ul>
               <li><strong>亲密关系：</strong>您建立亲密关系的方式可能需要调整以适应这种特殊模式</li>
               <li><strong>浪漫行为态度：</strong>您对浪漫行为的看法可能与您的吸引模式相互作用</li>
               <li><strong>自我认知：</strong>理解这种模式有助于您建立更坚实的自我认同</li>
               <li><strong>社交互动：</strong>您与他人的互动方式可能反映出这种独特的吸引模式</li>
           </ul>
           <p><strong>生活启示：</strong></p>
           <p>请查看下方的详细维度分析和个性化建议，了解这种特定模式在您整体吸引画像中的位置，以及如何据此提升您的生活质量和关系满意度。</p>`;
    } else {
      baseType = '无浪漫谱系 (具体位置待定)';
      mainInterpretation = `<h3>谱系特征解读</h3>
           <p><strong>您的谱系位置：</strong></p>
           <p>本次分数未触发更具体的术语提示。灰浪漫是社群中用于描述多种经验的标签，没有由本站分数确定的学术分界；是否适合您，需自行结合体验判断。</p>
           <p><strong>可能的情况：</strong></p>
           <ul>
               <li><strong>微弱灰浪漫倾向：</strong>浪漫吸引极其微弱、罕见，但未触发本站为特定术语设置的提示条件。您的体验可能像远处传来的微弱信号，时有时无，难以捕捉。</li>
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
               <li>与吸引相关的认同是一个过程，而非一次性的分类</li>
               <li>有时候，“在谱系上但未确定具体位置”本身就是一个有意义的定位</li>
           </ul>
           <p><strong>建议：</strong></p>
           <p>1. <strong>不必急于给自己贴上特定标签</strong>，可以先观察自己的长期模式，记录什么情境下有什么感受。</p>
           <p>2. <strong>关注您的具体体验而非分类</strong>，什么让您舒适，什么让您不适，什么让您感到连接，什么让您感到疏离。</p>
           <p>3. <strong>探索“无浪漫谱系”这个更宽泛的身份</strong>，它本身就是一个完整、有效的身份认同。</p>
           <p>4. <strong>如果未来模式变得更清晰</strong>，可以重新评估或尝试更具体的标签。</p>
           <p>5. <strong>记住身份是工具而非监狱</strong>，它应该服务于您的自我理解和生活优化，而不是限制您的可能性。</p>`;
    }
  }

  // Detailed Analysis helper
  const calcSectionAvgStrict = (start: number, end: number, reverseQs: number[] = []) => {
    let total = 0;
    let count = 0;
    for (let i = start; i <= end; i += 1) {
      let value = scores[`q${i}`];
      if (reverseQs.includes(i)) {
        value = value === 0 ? 0 : 6 - value;
      }
      total += value;
      count += 1;
    }
    return parseFloat((total / count).toFixed(1));
  };

  const sectionAverages = {
    romantic: calcSectionAvgStrict(1, 15, [5, 6, 7, 12]),
    relationship: calcSectionAvgStrict(16, 20, [20]),
    gender: calcSectionAvgStrict(21, 25, []),
    selfIdentity: calcSectionAvgStrict(26, 30, []),
    advanced: calcSectionAvgStrict(31, 45, []),
  };

  const getIntensityText = (score: number) => {
    if (score >= 4.5) return '非常强烈';
    if (score >= 3.5) return '中等偏强';
    if (score >= 2.5) return '中等';
    if (score >= 1.5) return '中等偏弱';
    return '微弱';
  };

  const getRelationshipLabel = (
    score: number,
    q16: number,
    q37: number,
    q38: number,
    q39: number,
    q44: number,
    q45: number,
  ) => {
    if (score <= 1.5 && q16 === 0 && q37 >= 4) return '浪漫厌恶/排斥 (Romance-Averse/Repulsed)';
    if (score <= 2.5 && q16 >= 1 && q16 <= 3) return '浪漫无感 (Romance-Indifferent)';
    if (score >= 3.5 && q16 >= 4 && q37 <= 1) return '浪漫互动友好 (Romance-Favorable)';
    if (q38 >= 4 || q39 >= 4) {
      if (q38 >= 4 && q39 >= 4) return '矛盾浪漫态度 (Attraction-Behavior Disconnect)';
      if (q38 >= 4) return '浪漫感受与行为分离 (Orchidromantic 倾向)';
      return '无吸引但渴望关系 (Cupioromantic 倾向)';
    }
    if (q44 >= 4 || q45 >= 4) {
      if (q44 >= 4 && q45 >= 4) return '浪漫互动倾向均衡 (Balanced Giving-Receiving)';
      if (q44 >= 4) return '倾向接受浪漫 (Accipioromantic 倾向)';
      return '倾向给予浪漫 (Placioromantic 倾向)';
    }
    if (q37 >= 4) {
      if (q16 <= 2) return '偏浪漫厌恶/排斥 (Romance-Averse/Repulsed 倾向)';
      if (q16 >= 3 && q16 <= 4) return '矛盾浪漫态度 (混合厌恶与接受)';
    }
    if (q16 >= 4) {
      if (q37 <= 2) return '偏浪漫互动友好 (Romance-Favorable 倾向)';
      if (q37 >= 3) return '复杂浪漫态度 (积极与厌恶并存)';
    }
    if ([q38, q39, q44, q45].some((s) => s >= 3 && s < 4)) {
      const patterns: string[] = [];
      if (q38 >= 3) patterns.push('不渴望关系');
      if (q39 >= 3) patterns.push('无吸引但渴望');
      if (q44 >= 3) patterns.push('接受倾向');
      if (q45 >= 3) patterns.push('给予倾向');
      return `混合浪漫态度 (${patterns.join('、')})`;
    }
    if (score <= 2.0) return '偏浪漫无感 (Romance-Indifferent 倾向)';
    if (score >= 3.0) return '偏浪漫友好 (Romance-Favorable 倾向)';
    return '中性浪漫态度 (Neutral)';
  };

  const getOverallAttitudeAnalysis = (q16: number, q17: number) => {
    let analysis = '';
    if (q16 <= 1) {
      analysis += '您的整体态度偏消极，可能源于内在反感、过往负面经历或与自身吸引模式的不匹配。';
      if (q17 <= 2) analysis += ' 您的参与动机也主要来自外部因素，这种内外不一致可能导致关系中的不适感。';
    } else if (q16 <= 3) {
      analysis += '您对浪漫关系持中立或矛盾态度，可能在特定情境下参与，但缺乏内在的强烈驱动。';
      if (q17 <= 2) analysis += ' 您的参与常源于外部因素（如伴侣需求、社会期待），而非内在渴望。';
    } else {
      analysis += '您对浪漫关系持开放或积极态度，即使浪漫吸引体验有限，您仍可能享受关系中的其他方面。';
      if (q17 >= 4) analysis += ' 您的参与主要源于内在驱动，这可能带来更一致、满意的关系体验。';
    }
    return analysis;
  };

  const getAversionAnalysis = (q37: number, q20: number) => {
    let analysis = '';
    if (q37 >= 4) {
      analysis += '您对浪漫关系有强烈厌恶感，这可能影响您建立和维持包含浪漫元素的关系。';
      if (q20 >= 4) analysis += ' 您的事后体验也偏负面，这进一步确认了浪漫关系与您内在需求的冲突。';
      analysis += ' 建议优先尊重个人边界，避免因压力而参与不适的关系。';
    } else if (q37 >= 3) {
      analysis += '您对浪漫关系存在一定程度的厌恶或不适感，但在特定条件下可能参与。';
      if (q20 >= 3) analysis += ' 您的事后体验较为复杂，有时会感到后悔或不适。';
      analysis += ' 建议在关系中保持清晰的沟通，并明确退出机制。';
    } else {
      analysis += '您对浪漫关系基本无厌恶感，这为您在关系中提供了更大的灵活性。';
      if (q20 <= 2) analysis += ' 您的事后体验也偏积极，这有助于长期关系的维持。';
    }
    return analysis;
  };

  const getAttractionBehaviorAnalysis = (q38: number, q39: number) => {
    if (q38 >= 4 && q39 >= 4)
      return '您对第 38、39 题均给出较高符合程度。两题涉及不同的吸引与关系愿望，请结合各自情境理解；这不能证明存在心理矛盾，也不能推断原因。';
    if (q38 >= 4)
      return '您较认同第 38 题关于体验吸引但不希望发展相应关系的表述。吸引与关系意愿可以不同；单题回答不能判断是否害怕承诺或解释形成原因。';
    if (q39 >= 4)
      return '您较认同第 39 题关于较少或没有浪漫吸引、但仍希望拥有浪漫关系的表述。是否符合您的体验及其具体含义，需要由您判断；本题不能解释关系动机。';
    if (q38 >= 3 || q39 >= 3)
      return '您表现出轻微的吸引与行为分离倾向，但未达到本站自设提示分界。不能据此判断您处在过渡阶段，或推断形成原因。';
    return '这两题未触发本站的较高分提示；低分不能证明吸引与关系意愿一致。';
  };

  const getGivingReceivingAnalysis = (q44: number, q45: number) => {
    if (q44 >= 4 && q45 >= 4)
      return '您对第 44、45 题均给出较高符合程度，可结合情境分别理解；它们不能评价给予、接受或维持关系的能力。';
    if (q44 >= 4)
      return '您较认同第 44 题关于希望接受浪漫表达、但较少希望给予的表述。这是本题的回答线索，不能概括您的主动性、情感需求或所有互动方式。';
    if (q45 >= 4)
      return '您较认同第 45 题关于希望给予浪漫表达、但较少希望接受的表述。这不等于不需要关心或回报，也不能概括您在所有关系中的表达方式。';
    if (q44 >= 3 || q45 >= 3) return '您表现出轻微的给予或接受偏向，但模式不极端，可能在关系中具有灵活性。';
    return '您的给予与接受模式相对平衡，无明显偏向。';
  };

  const getRelationshipAdvice = (
    q38: number,
    q39: number,
    q44: number,
    q45: number,
    relationshipLabel: string,
  ) => {
    let advice = '';
    if (relationshipLabel.includes('厌恶') || relationshipLabel.includes('回避')) {
      advice += '① 优先尊重个人边界，明确拒绝不适的浪漫互动；② 寻找理解并尊重您厌恶倾向的伴侣；③ 探索非浪漫的亲密关系形式。';
    } else if (relationshipLabel.includes('无感') || relationshipLabel.includes('中性')) {
      advice += '① 明确沟通您的中立态度，避免期望错位；② 基于实际需求而非社会压力参与关系；③ 保持灵活性，根据具体情境调整参与程度。';
    } else if (relationshipLabel.includes('友好') || relationshipLabel.includes('积极')) {
      advice += '① 利用您的开放态度探索多种关系形式；② 确保参与源于真实意愿而非迎合他人；③ 平衡浪漫关系与其他生活领域。';
    }
    if (q38 >= 4 || q39 >= 4) {
      advice += ' ④ 鉴于您的吸引与行为分离特征，需特别关注：区分抽象渴望与实际意愿，探索符合您真实需求的替代关系形式。';
    }
    if (q44 >= 4 && q45 < 3) {
      advice += ' ⑤ 作为接受倾向者，需主动沟通您的需求，避免被动等待。';
    } else if (q45 >= 4 && q44 < 3) {
      advice += ' ⑤ 作为给予倾向者，需注意平衡付出与接受，避免单向消耗。';
    }
    return advice;
  };

  const getGenderLabel = (q21: number, q22: number, q23: number, q24: number, q25: number) => {
    const vals = [q21, q22, q23, q24, q25];
    if (Math.max(...vals) < 3) return '未明确或无浪漫';
    if (vals.filter((s) => s >= 4).length > 1) {
      return q24 >= 4 ? '泛性浪漫 (Panromantic)' : '双性浪漫 (Biromantic)';
    }
    if (q21 >= 4) return '异性浪漫 (Heteroromantic)';
    if (q22 >= 4) return '同性浪漫 (Homoromantic)';
    if (q23 >= 4) return '双性浪漫 (Biromantic)';
    if (q24 >= 4) return '泛性浪漫 (Panromantic)';
    if (q25 >= 4) return '无浪漫 (Aromantic)';
    return '未明确';
  };

  const relationshipLabel = getRelationshipLabel(
    sectionAverages.relationship,
    scores.q16,
    scores.q37,
    scores.q38,
    scores.q39,
    scores.q44,
    scores.q45,
  );
  const genderLabel = getGenderLabel(scores.q21, scores.q22, scores.q23, scores.q24, scores.q25);

  const detailedAnalysis = `<div>
       <h3 class="result-section-heading">详细维度分析</h3>
       <p class="result-data-note">以下是对您五大维度的深入解析，帮助您理解各维度吸引在您生活中的具体表现和相互作用。</p>
       <div class="insight-card result-dimension-card">
         ${createResultDimensionHeaderHtml({ index: 1, title: '浪漫吸引维度', score: sectionAverages.romantic, level: getIntensityText(sectionAverages.romantic) })}
         <p><strong>关键发现：</strong></p>
         <ul>
           <li><strong>频率特征：</strong>第 4 题得分${scores.q4}/5 - ${scores.q4 === 0 ? '无浪漫吸引体验或从未经历过浪漫吸引' : scores.q4 <= 1 ? '浪漫吸引体验极少，可能一年仅几次或更少' : scores.q4 <= 2 ? '偶尔体验浪漫吸引，每月几次' : '经常体验浪漫吸引，每周或更频繁'}</li>
           <li><strong>对象范围：</strong>第 10 题得分${scores.q10}/5 - ${scores.q10 === 0 ? '无相关体验，无法评估对象范围' : scores.q10 <= 1 ? '范围极窄，仅对极少数特定类型有吸引' : scores.q10 <= 2 ? '范围较窄，对少数类型有吸引' : scores.q10 <= 3 ? '中等范围，对若干类型有吸引' : scores.q10 <= 4 ? '范围较广，对多种类型有吸引' : '范围非常广，对很多人都有吸引'}</li>
           <li><strong>条件特征：</strong>第 5 题得分${scores.q5}/5，第 6 题得分${scores.q6}/5 - ${scores.q5 === 0 && scores.q6 === 0 ? '无任何条件依赖体验，无法评估条件特征' : scores.q5 >= 4 ? '强烈依赖情感联结' : scores.q6 >= 4 ? '高度依赖特定情境' : '条件限制较少'}</li>
           <li><strong>强度特征：</strong>第 7 题得分${scores.q7}/5 - ${scores.q7 === 0 ? '无强度体验，无法评估强度特征' : scores.q7 >= 4 ? '微弱短暂，快速消退' : scores.q7 <= 2 ? '强烈持久，影响显著' : '中等强度，变化多样'}</li>
         </ul>
         <p><strong>作答解读：</strong>${romanticCore > 2.5 ? '综合分数处于本站较高范围；这不证明吸引频繁，也不能排除谱系身份。' : romanticCore <= 0.5 ? '综合分数处于本站较低范围；不适用回答也可能拉低得分，不能据此认定缺少吸引。' : '综合分数处于本站中间范围，不能将频率、强度和发生条件混为一种程度；请分别回看相关题目。'}</p>
       </div>
       <div class="insight-card result-dimension-card">
         ${createResultDimensionHeaderHtml({ index: 2, title: '浪漫关系态度维度', score: sectionAverages.relationship, level: relationshipLabel })}
         <p><strong>关键发现：</strong></p>
         <ul>
           <li><strong>整体态度：</strong>第 16 题得分${scores.q16}/5 - ${scores.q16 === 0 ? '强烈排斥或厌恶' : scores.q16 <= 2 ? '大多不感兴趣' : scores.q16 === 3 ? '中立，无强烈好恶' : scores.q16 === 4 ? '通常开放或积极' : '非常感兴趣或享受'}</li>
           <li><strong>参与动机：</strong>第 17 题得分${scores.q17}/5 - ${scores.q17 === 0 ? '拒绝参与' : scores.q17 <= 2 ? '主要出于外在因素（如伴侣需求、社会压力）' : scores.q17 >= 4 ? '主要源于内在浪漫吸引驱动' : '混合动机，内外因素皆有'}</li>
           <li><strong>厌恶强度：</strong>第 37 题得分${scores.q37}/5 - ${scores.q37 >= 4 ? '对浪漫关系有强烈厌恶或回避，倾向于厌浪漫(Apothiromantic)特征' : scores.q37 >= 3 ? '有时感到厌恶或不适，存在矛盾心理' : scores.q37 <= 1 ? '基本不厌恶，对浪漫关系持开放或积极态度' : '轻微不适或偶尔回避'}</li>
           <li><strong>吸引与行为关系：</strong><ul style="margin-top: 5px;">
             ${scores.q38 >= 3 ? `<li>第 38 题得分${scores.q38}/5 - ${scores.q38 >= 4 ? '体验到浪漫吸引但不愿转化为实际关系，符合不渴望关系浪漫(Orchidromantic)特征' : '有时体验到浪漫吸引但不愿或犹豫转化为实际关系'}</li>` : ''}
             ${scores.q39 >= 3 ? `<li>第 39 题得分${scores.q39}/5 - ${scores.q39 >= 4 ? '缺乏典型浪漫吸引但仍渴望浪漫关系，符合渴望关系浪漫(Cupioromantic)特征' : '有时缺乏浪漫吸引但仍对浪漫关系保持兴趣或渴望'}</li>` : ''}
             ${scores.q38 < 3 && scores.q39 < 3 ? '<li>您的浪漫吸引体验与行为意愿基本一致，无明显分离特征</li>' : ''}
           </ul></li>
           <li><strong>给予与接受模式：</strong><ul style="margin-top: 5px;">
             ${scores.q44 >= 3 ? `<li>第 44 题得分${scores.q44}/5 - ${scores.q44 >= 4 ? '愿意接受他人浪漫表达但缺乏主动追求意愿，符合接受浪漫(Accipioromantic)倾向' : '倾向于接受浪漫表达但有时也愿意主动追求'}</li>` : ''}
             ${scores.q45 >= 3 ? `<li>第 45 题得分${scores.q45}/5 - ${scores.q45 >= 4 ? '愿意给予他人浪漫关怀但不期望接受回报，符合给予浪漫(Placioromantic)倾向' : '倾向于给予浪漫表达但有时也愿意接受回报'}</li>` : ''}
             ${scores.q44 < 3 && scores.q45 < 3 ? '<li>您的浪漫给予与接受模式相对平衡，无明显偏向</li>' : ''}
           </ul></li>
           <li><strong>事后体验：</strong>第 20 题得分${scores.q20}/5 - ${scores.q20 === 0 ? '无浪漫关系参与经验' : scores.q20 >= 4 ? '经常感到后悔或不适，可能存在内在冲突' : scores.q20 <= 2 ? '通常感到满足，体验积极' : '体验复杂，时好时坏'}</li>
         </ul>
         <p><strong>作答解读：</strong></p>
         <p>1. <strong>整体态度与参与动机：</strong>${getOverallAttitudeAnalysis(scores.q16, scores.q17)}</p>
         <p>2. <strong>厌恶与回避模式：</strong>${getAversionAnalysis(scores.q37, scores.q20)}</p>
         <p>3. <strong>吸引与行为分离特征：</strong>${getAttractionBehaviorAnalysis(scores.q38, scores.q39)}</p>
         <p>4. <strong>给予与接受模式：</strong>${getGivingReceivingAnalysis(scores.q44, scores.q45)}</p>
         <p>5. <strong>综合建议：</strong>${getRelationshipAdvice(scores.q38, scores.q39, scores.q44, scores.q45, relationshipLabel)}</p>
         <div style="background-color: #f0f8ff; border-left: 4px solid #0078d4; padding: 12px; margin-top: 15px; border-radius: 4px;">
           <strong>关系态度复杂性说明：</strong>
           <p style="margin: 5px 0 0 0; font-size: 0.9em;">浪漫关系态度是一个多维概念，包含：①整体情感倾向（喜欢/厌恶） ②参与动机（内在驱动/外在压力） ③厌恶强度 ④吸引与行为的协调性 ⑤给予与接受的平衡性。您的得分模式反映了这些维度在您身上的独特组合，这有助于解释为什么简单分类有时难以完全捕捉您的复杂体验。</p>
         </div>
       </div>
       <div class="insight-card result-dimension-card">
         ${createResultDimensionHeaderHtml({ index: 3, title: '性别浪漫倾向维度', score: sectionAverages.gender, level: genderLabel })}
         <p><strong>关键发现：</strong></p>
         <ul>
           <li><strong>异性浪漫倾向：</strong>第 21 题得分${scores.q21}/5 - ${scores.q21 >= 4 ? '明确的异性浪漫倾向' : scores.q21 >= 3 ? '较强的异性浪漫倾向' : scores.q21 >= 2 ? '偶尔有异性浪漫倾向' : '很少有或没有异性浪漫倾向'}</li>
           <li><strong>同性浪漫倾向：</strong>第 22 题得分${scores.q22}/5 - ${scores.q22 >= 4 ? '明确的同性浪漫倾向' : scores.q22 >= 3 ? '较强的同性浪漫倾向' : scores.q22 >= 2 ? '偶尔有同性浪漫倾向' : '很少有或没有同性浪漫倾向'}</li>
           <li><strong>双性浪漫倾向：</strong>第 23 题得分${scores.q23}/5 - ${scores.q23 >= 4 ? '明确的双性浪漫倾向' : scores.q23 >= 3 ? '较强的双性浪漫倾向' : scores.q23 >= 2 ? '偶尔有双性浪漫倾向' : '很少有或没有双性浪漫倾向'}</li>
           <li><strong>泛性浪漫倾向：</strong>第 24 题得分${scores.q24}/5 - ${scores.q24 >= 4 ? '明确的泛性浪漫倾向（不受性别限制）' : scores.q24 >= 3 ? '较强的泛性浪漫倾向' : scores.q24 >= 2 ? '偶尔有泛性浪漫倾向' : '很少有或没有泛性浪漫倾向'}</li>
           <li><strong>无浪漫倾向：</strong>第 25 题得分${scores.q25}/5 - ${scores.q25 >= 4 ? '明确不体验任何性别指向的浪漫吸引' : scores.q25 >= 3 ? '多数时候不体验性别指向的浪漫吸引' : scores.q25 >= 2 ? '有时不体验性别指向的浪漫吸引' : '通常有明确的性别指向'}</li>
         </ul>
         <p><strong>作答解读：</strong>${genderLabel === '未明确或无浪漫' ? '您的性别浪漫倾向不明确或指向无浪漫，这可能是浪漫吸引体验较弱或未充分探索的表现。' : `您的性别浪漫倾向为${genderLabel}，这表明您的浪漫吸引在性别维度上有特定模式。`}</p>
       </div>
       <div class="insight-card result-dimension-card">
         ${createResultDimensionHeaderHtml({ index: 4, title: '自我认同维度', score: sectionAverages.selfIdentity, level: getIntensityText(sectionAverages.selfIdentity) })}
         <p><strong>关键发现：</strong></p>
         <ul>
           <li><strong>觉察清晰度：</strong>第 26 题得分${scores.q26}/5 - ${scores.q26 >= 4 ? '能够清晰识别和描述自己的体验' : scores.q26 >= 3 ? '基本可以识别，但有时不确定' : scores.q26 >= 2 ? '比较困难，只能模糊描述' : '非常困难，几乎不能识别'}</li>
           <li><strong>自我接纳：</strong>第 27 题得分${scores.q27}/5 - ${scores.q27 >= 4 ? '完全接受，视为自我的一部分' : scores.q27 >= 3 ? '基本接受，但仍有疑虑' : scores.q27 >= 2 ? '有时接受，有时怀疑' : scores.q27 >= 1 ? '多数时候不接受' : '完全不接受，感到困扰或羞耻'}</li>
           <li><strong>探索主动性：</strong>第 28 题得分${scores.q28}/5 - ${scores.q28 >= 4 ? '深度、持续地探索' : scores.q28 >= 3 ? '有时探索' : scores.q28 >= 2 ? '偶尔探索' : scores.q28 >= 1 ? '很少探索' : '从未探索，也不感兴趣'}</li>
           <li><strong>标签匹配度：</strong>第 29 题得分${scores.q29}/5 - ${scores.q29 >= 4 ? '大多数能准确描述' : scores.q29 >= 3 ? '基本能，但有细微不符' : scores.q29 >= 2 ? '部分能，部分不能' : scores.q29 >= 1 ? '大多数不能' : '完全不能，所有标签都不合适'}</li>
         </ul>
         <p><strong>作答解读：</strong>${sectionAverages.selfIdentity > 3.5 ? '您在这些自我理解与表达题目上的评分较高。它不能证明成熟度，也不要求您采用标签或向他人公开。' : sectionAverages.selfIdentity < 2.5 ? '这些题目的较低评分不代表缺乏自我认识，也可能与标签不适用或不便公开有关。是否阅读资料、交流或记录由您决定。' : '这些题目得分处于本站中间范围，不能据此划分自我认识的发展阶段；可以继续观察，也可以暂不使用标签。'}</p>
       </div>
     </div>`;

  // Section scores table (note: original uses 5 - value for reverseQs in this table)
  const tableCalcAvg = (start: number, end: number, reverseQs: number[] = []) => {
    let total = 0;
    for (let i = start; i <= end; i += 1) {
      let value = scores[`q${i}`];
      if (reverseQs.includes(i)) value = 5 - value;
      total += value;
    }
    return parseFloat((total / (end - start + 1)).toFixed(1));
  };

  const getTableGenderLabel = (q21: number, q22: number, q23: number, q24: number, q25: number) => {
    const values = [q21, q22, q23, q24, q25];
    if (Math.max(...values) < 3) return '方向暂不明确或整体浪漫吸引较低';
    if (values.filter((s) => s >= 4).length > 1) {
      return q24 >= 4 ? '不限性别／泛浪漫方向线索' : '多向／双浪漫方向线索';
    }
    if (q21 >= 4) return '异性浪漫方向线索';
    if (q22 >= 4) return '同性浪漫方向线索';
    if (q23 >= 4) return '双性浪漫方向线索';
    if (q24 >= 4) return '不限性别／泛浪漫方向线索';
    if (q25 >= 4) return '无浪漫方向线索';
    return '方向线索存在，但尚未形成清楚重心';
  };

  const describeSection = (name: string, avg: number) => {
    if (name === '浪漫吸引核心') {
      if (avg >= 3.5) return '浪漫吸引、成为彼此特别对象或进行浪漫互动的愿望较容易出现，整体更接近有浪漫吸引经验。';
      if (avg >= 2.5) return '浪漫吸引会在部分对象或情境中出现，但频率、持续性或明确度居中。';
      if (avg >= 1.5) return '浪漫吸引较少、较弱或依赖特定条件，可继续观察灰浪漫、半浪漫或低频体验。';
      return '浪漫吸引很少或几乎不出现，无浪漫谱系线索较突出；深厚关系和承诺需求仍可独立存在。';
    }
    if (name === '浪漫关系态度') {
      if (avg <= 1.5) return '对浪漫关系或浪漫仪式较排斥、回避或不适；这是关系态度，不等同于浪漫吸引强度。';
      if (avg <= 2.5) return '对浪漫关系较无感或中立，是否参与更可能取决于具体关系与现实安排。';
      if (avg < 3.5) return '对浪漫关系的态度混合：部分形式可以接受，部分形式可能带来压力或不适。';
      return '对浪漫关系或浪漫表达较友好、积极；即使浪漫吸引较低，也可能愿意参与某些浪漫关系实践。';
    }
    if (name === '性别浪漫倾向') {
      const lbl = getTableGenderLabel(scores.q21, scores.q22, scores.q23, scores.q24, scores.q25);
      return `${lbl}；这一栏只描述浪漫吸引出现时可能指向谁，需要与“浪漫吸引核心”一起阅读。`;
    }
    if (avg >= 3.5) return '您较能识别、接纳并描述自己的浪漫吸引模式，也更有条件把边界与关系需求说清楚。';
    if (avg >= 2.5) return '您已形成部分自我理解，但标签匹配、接纳程度或沟通方式仍在探索中。';
    return '您可能仍难以识别或描述浪漫吸引经验；当前结果更适合当作后续观察的问题，而不是身份结论。';
  };

  const tableSections = [
    { name: '浪漫吸引核心', start: 1, end: 15, reverse: [5, 6, 7, 12] },
    { name: '浪漫关系态度', start: 16, end: 20, reverse: [] },
    { name: '性别浪漫倾向', start: 21, end: 25, reverse: [] },
    { name: '自我认同', start: 26, end: 30, reverse: [] },
  ];

  const sectionRows = tableSections
    .map((sec) => {
      const avg = tableCalcAvg(sec.start, sec.end, sec.reverse);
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

  const romanticPattern =
    romanticCore > 2.5
      ? '核心题组加权均分高于本站的 2.5 分界；题组混合吸引、幻想和关系愿望，不能据此判断吸引的频率或自发性。'
      : romanticCore <= 0.5
        ? '核心题组加权均分不高于本站的 0.5 分界；低分不能确认没有浪漫吸引，也不能排除不适用选项的影响。'
        : '核心题组加权均分处于本站两个分界之间，不能据此确定吸引较弱、较少或需要特定条件。';
  const romanticTypeNote =
    primaryTypes.length + subTypes.length > 0
      ? '部分题目触发了细分术语的阅读提示，具体对应题目可在下方查看。'
      : '当前回答未触发细分术语提示，这不排除相关体验。';
  const romanticOverview =
    '本站预设规则显示“' +
    baseType +
    '”的阅读提示；没有群体常模或身份识别效度。' +
    romanticPattern +
    romanticTypeNote +
    '请结合长期频率与实际舒适度阅读，结果不能替您决定身份标签。';
  const isAlloromantic = baseType.startsWith('有浪漫');

  const { scoreSummaryHtml, typeJudgmentHtml } = renderResultSummaryHtml({
    title: baseType,
    metrics: [
      { label: '核心浪漫吸引', value: `${romanticCore.toFixed(1)} / 5.0` },
      { label: '主类型提示数', value: String(primaryTypes.length) },
      ...(isAlloromantic ? [] : [{ label: '亚型提示数', value: String(subTypes.length) }]),
    ],
    lead: romanticOverview,
  });

  const reflectionActions = [
    {
      title: '区分浪漫吸引与其他亲近感',
      text: '分别记录浪漫吸引、情感亲近、柏拉图式吸引、审美吸引和感官吸引。它们可以同时出现，也可以彼此独立。',
    },
    {
      title: '观察浪漫体验出现的条件',
      text: `本次核心浪漫吸引均分为 ${romanticCore.toFixed(1)} / 5.0。回想最近几次相关体验，留意对象、关系阶段、安全感、频率和持续时间是否存在稳定规律。`,
    },
    {
      title: '保留不用固定标签的空间',
      text: `“${baseType}”只是对本次作答模式的概括。${primaryTypes.length + subTypes.length > 0 ? '细分维度可用来描述条件差异，' : ''}您可以采用、暂缓或放弃任何标签。`,
    },
    {
      title: '沟通关系期待与边界',
      text: '与重要他人讨论关系称谓、亲密方式、联系频率、承诺形式和不希望被默认的内容。没有浪漫吸引也不等于缺少关心、责任或建立关系的能力。',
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
      labels: ['浪漫吸引', '关系态度', '性别方向', '自我认知', '谱系线索'],
      values: [romanticCore, radarAvg(16, 20), radarAvg(21, 25), radarAvg(26, 30), radarAvg(31, 45)],
      datasetLabel: '浪漫吸引谱系维度',
      max: 5,
    },
  };
}
