export type PaletteId = 'prism' | 'lilac' | 'night' | 'custom';

export interface PaletteColors {
  background: string;
  ink: string;
  accent: string;
  line: string;
  soft: string;
}

export type AvatarShape =
  | 'original'
  | 'round'
  | 'square'
  | 'rounded'
  | 'rect-l'
  | 'rounded-l'
  | 'rect-p'
  | 'rounded-p'
  | 'diamond'
  | 'diamond-l'
  | 'diamond-p';

export type ImageLayoutMode = '2col' | '3col' | 'manual';

export interface WebFontPreset {
  family: string;
  label: string;
  css: string;
  shared?: boolean;
}

export const SELF_INTRO_DRAFT_KEY = 'prismself-self-intro-card';

export const PRESET_PALETTES: Record<Exclude<PaletteId, 'custom'>, PaletteColors> = {
  night: {
    background: '#171717',
    ink: '#f6f0e7',
    accent: '#ff935e',
    line: '#44403c',
    soft: '#282421',
  },
  lilac: {
    background: '#f3edfa',
    ink: '#463b55',
    accent: '#79528d',
    line: '#d8cbe4',
    soft: '#eadff3',
  },
  prism: {
    background: '#f3f7f6',
    ink: '#20303d',
    accent: '#2f6f73',
    line: '#dfe9e8',
    soft: '#e8f4f1',
  },
};

export const DEFAULT_CUSTOM_COLORS = {
  background: '#f8f5ee',
  ink: '#2c3935',
  accent: '#346c66',
} as const;

export function mixColor(foreground: string, background: string, ratio: number): string {
  const toRgb = (hex: string) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
  const fg = toRgb(foreground);
  const bg = toRgb(background);
  const mix = (index: number) => Math.round(fg[index] * ratio + bg[index] * (1 - ratio));
  return `rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`;
}

export function getCustomPalette(background: string, ink: string, accent: string): PaletteColors {
  return {
    background,
    ink,
    accent,
    line: mixColor(ink, background, 0.16),
    soft: mixColor(accent, background, 0.08),
  };
}

export const KNOWN_FONT_FAMILIES: readonly (readonly string[])[] = [
  ['微软雅黑', 'Microsoft YaHei'],
  ['黑体', 'SimHei'],
  ['等线', 'DengXian'],
  ['苹方', 'PingFang SC'],
  ['冬青黑体', 'Hiragino Sans GB'],
  ['华文黑体', 'STHeiti', 'Heiti SC'],
  ['兰亭黑', 'Lantinghei SC'],
  ['圆体', 'Yuanti SC'],
  ['翩翩体', 'HanziPen SC'],
  ['手札体', 'Hannotate SC'],
  ['隶变', 'Libian SC'],
  ['魏碑', 'Weibei SC'],
  ['行楷', 'Xingkai SC'],
  ['娃娃体', 'Wawati SC'],
  ['鸿蒙黑体', 'HarmonyOS Sans SC', 'HarmonyOS Sans'],
  ['MiSans'],
  ['OPPO Sans', 'OPPOSans'],
  ['vivo Sans', 'vivoSans'],
  ['思源宋体', 'Noto Serif CJK SC', 'Noto Serif SC', 'Source Han Serif SC', 'Source Han Serif CN'],
  ['Roboto'],
  ['安卓回退字体', 'Droid Sans Fallback'],
  ['思源黑体', 'Source Han Sans SC', 'Source Han Sans CN', 'Noto Sans SC', 'Noto Sans CJK SC'],
  ['华文细黑', 'STXihei'],
  ['汉仪文黑-85W', 'HYWenHei-85W', 'HYWenHei 85W'],
  ['幼圆', 'YouYuan'],
  ['宋体', 'SimSun', 'Songti SC'],
  ['华文宋体', 'STSong'],
  ['华文中宋', 'STZhongsong'],
  ['仿宋', 'FangSong', 'STFangsong'],
  ['楷体', 'KaiTi', 'Kaiti SC'],
  ['华文楷体', 'STKaiti'],
  ['霞鹜文楷', 'LXGW WenKai'],
  ['华文行楷', 'STXingkai'],
  ['隶书', 'LiSu', 'STLiti'],
  ['华文新魏', 'STXinwei'],
  ['方正舒体', 'FZShuTi'],
  ['方正姚体', 'FZYaoTi'],
  ['华文琥珀', 'STHupo'],
  ['华文彩云', 'STCaiyun'],
  ['Segoe UI'],
  ['Arial', 'Helvetica'],
  ['Verdana'],
  ['Georgia'],
  ['Times New Roman'],
  ['Palatino Linotype', 'Palatino'],
  ['Garamond'],
  ['Cascadia Mono'],
  ['Consolas'],
];

export const WEB_FONT_CDN = 'https://cdn.jsdelivr.net/npm/';
export const WEB_FONT_PREFIX = 'web:';

export const RAW_WEB_FONTS: readonly WebFontPreset[] = [
  { family: 'Noto Sans SC', label: 'Noto 黑体 SC', shared: true, css: '@fontsource/noto-sans-sc@5.3.1/index.css' },
  { family: 'Noto Serif SC', label: 'Noto 宋体 SC', shared: true, css: '@fontsource/noto-serif-sc@5.3.1/index.css' },
  { family: 'LXGW WenKai', label: '霞鹜文楷', css: 'lxgw-wenkai-webfont@1.7.0/lxgwwenkai-regular.css' },
  { family: 'Ma Shan Zheng', label: '马善政毛笔楷书', css: '@fontsource/ma-shan-zheng@5.3.1/index.css' },
  { family: 'ZCOOL KuaiLe', label: '站酷快乐体', css: '@fontsource/zcool-kuaile@5.3.0/index.css' },
  { family: 'ZCOOL XiaoWei', label: '站酷小薇', css: '@fontsource/zcool-xiaowei@5.3.0/index.css' },
  { family: 'ZCOOL QingKe HuangYou', label: '站酷庆科黄油体', css: '@fontsource/zcool-qingke-huangyou@5.3.0/index.css' },
  { family: 'Long Cang', label: '龙藏体', css: '@fontsource/long-cang@5.3.0/index.css' },
  { family: 'Zhi Mang Xing', label: '志莽行书', css: '@fontsource/zhi-mang-xing@5.3.0/index.css' },
  { family: 'Liu Jian Mao Cao', label: '刘建毛草', css: '@fontsource/liu-jian-mao-cao@5.3.0/index.css' },
];

export const CARD_WIDTH = 1080;
export const CARD_SIDE = 64;
export const IMAGE_AREA_WIDTH = CARD_WIDTH - CARD_SIDE * 2;
export const MAX_IMAGE_COUNT = 9;
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
export const RATIO_OF = { s: 0.55, m: 0.75, l: 1 } as const;
