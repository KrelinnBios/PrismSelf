import { describe, expect, it } from 'vitest';
import { computeScaleResult, type ScaleSlug } from '@/features/scales/engines';
import { getLocalizedScaleBundle } from '@/features/scales/texts';
import { SCALE_REGISTRY } from '@/features/scales/registry';
import { getLocalizedSelfIntroBundle } from '@/features/tools/self-intro-card/presets';
import {
  convertHtmlToTraditional,
  deepLocalize,
  localizeText,
  toSimplified,
  toTraditional,
} from '@/i18n/opencc';
import { localizePath, normalizeSitePath } from '@/i18n/paths';

describe('i18n & OpenCC localization', () => {
  it('converts Simplified Chinese to Traditional while applying manual overrides and protected phrases', () => {
    expect(toTraditional('关系、系统、发现、表达、回复与PrismSelf和LGBTQIA+')).toBe(
      '關係、系統、發現、表達、回覆與PrismSelf和LGBTQIA+',
    );
    expect(toTraditional('酷儿柏拉图式关系与后设反思')).toBe('酷兒柏拉圖式關係與後設反思');
    expect(localizeText('自我探索', 'zh-Hans')).toBe('自我探索');
    expect(localizeText('自我探索', 'zh-Hant')).toBe('自我探索');
    expect(localizeText('关系需求菜单', 'zh-Hant')).toBe('關係需求菜單');
  });

  it('normalizes Traditional Chinese back to Simplified for bilingual search queries', () => {
    expect(toSimplified('關係需求菜單與無性戀指南')).toBe('关系需求菜单与无性恋指南');
  });

  it('deepLocalize translates nested structures without mutating primitives', () => {
    const input = { title: '性别认同', count: 5, items: ['关系', '体验'] };
    const trad = deepLocalize(input, 'zh-Hant');
    expect(trad).toEqual({ title: '性別認同', count: 5, items: ['關係', '體驗'] });
    expect(input.title).toBe('性别认同');
  });

  it('convertHtmlToTraditional rewrites content text, internal links, and respects opt-out/raw tags', () => {
    const html = `
      <html lang="zh-Hans">
        <meta name="description" content="关于无性恋与关系的理解">
        <a href="/Guides/Asexual-Comprehensive-Guide">无性恋指南</a>
        <a href="https://prismself.vip/Analyses/LGBTQ-Comprehensive-Analysis">站内绝对链接</a>
        <a href="https://example.com/Guides/test">外链</a>
        <span data-lang-preserve>保留简体关系</span>
        <code>const rel = "关系";</code>
      </html>
    `;
    const converted = convertHtmlToTraditional(html);
    expect(converted).toContain('lang="zh-Hant"');
    expect(converted).toContain('content="關於無性戀與關係的理解"');
    expect(converted).toContain('href="/zh-hant/Guides/Asexual-Comprehensive-Guide"');
    expect(converted).toContain('href="https://prismself.vip/zh-hant/Analyses/LGBTQ-Comprehensive-Analysis"');
    expect(converted).toContain('href="https://example.com/Guides/test"');
    expect(converted).toContain('<span data-lang-preserve>保留简体关系</span>');
    expect(converted).toContain('<code>const rel = "关系";</code>');
  });

  it('localizes path prefixes cleanly without double-prefixing', () => {
    expect(localizePath('/', 'zh-Hant')).toBe('/zh-hant');
    expect(localizePath('/Scales/Big-Five-Personality-Scale', 'zh-Hant')).toBe(
      '/zh-hant/Scales/Big-Five-Personality-Scale',
    );
    expect(localizePath('/zh-hant/Tools/Self-Intro-Card', 'zh-Hant')).toBe(
      '/zh-hant/Tools/Self-Intro-Card',
    );
    expect(normalizeSitePath('/zh-hant/Tools/Self-Intro-Card')).toBe('/Tools/Self-Intro-Card');
    expect(normalizeSitePath('/zh-hant/')).toBe('/');
  });

  it('keeps real CSS font family identifiers intact in Traditional Self-Intro-Card bundle', () => {
    const tradBundle = getLocalizedSelfIntroBundle('zh-Hant');
    expect(tradBundle.heroTitleEmphasis).toBe('介紹卡');
    expect(tradBundle.webFonts.some((f) => f.family === 'Noto Sans SC')).toBe(true);
    expect(tradBundle.webFonts.some((f) => f.family === 'LXGW WenKai')).toBe(true);
    expect(
      tradBundle.knownFontEntries.some((entry) => entry.aliases.includes('Microsoft YaHei')),
    ).toBe(true);
  });

  it('translates scale result fragments cleanly into Traditional Chinese across all 9 scales', () => {
    for (const meta of SCALE_REGISTRY) {
      const slug = meta.slug as ScaleSlug;
      const bundle = getLocalizedScaleBundle(slug, 'zh-Hant');
      const questions = bundle.definition.sections.flatMap((sec) => sec.questions);
      const firstAnswers = Object.fromEntries(
        questions.map((q) => [q.id, q.options[0]?.value ?? '0']),
      );
      const res = computeScaleResult(slug, firstAnswers, bundle.enginePayload, bundle.phraseMap);
      const combinedHtml = [
        res.scoreSummaryHtml,
        res.typeJudgmentHtml,
        res.currentProfileHtml,
        res.mainInterpretationHtml,
        res.detailedAnalysisHtml,
        res.sectionScoresHtml,
        res.suggestionsHtml,
      ].join('\n');
      expect(combinedHtml.length).toBeGreaterThan(20);
      expect(combinedHtml, slug).toContain('深度反思與行動建議');
      expect(combinedHtml).not.toContain('undefined');
      expect(combinedHtml).not.toContain('NaN');
    }
  });
});
