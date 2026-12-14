import { localizeText } from './opencc';
import type { Locale } from './types';

export interface UiCopy {
  brandName: string;
  homeTitle: string;
  homeTagline: string;
  homeDescription: string;
  backHome: string;
  themeLightLabel: string;
  themeDarkLabel: string;
  themeLightAria: string;
  themeDarkAria: string;
  languageLabel: string;
  languageToggleAria: string;
  supportTitle: string;
  supportSummary: string;
  supportButton: string;
  supportDialogDesc: string;
  supportCloseAria: string;
  supportQrAria: string;
  supportQrAlt: string;
  supportInstruction: string;
  supportAfdian: string;
  supportAfdianSummary: string;
  supportWeChat: string;
  supportWeChatSummary: string;
  supportNote: string;
  deviceTipTitle: string;
  deviceTipText: string;
  deviceTipConfirm: string;
  footerDisclaimer: string;
  footerUpdatesLabel: string;
  footerHostingPrefix: string;
  notFoundTitle: string;
  notFoundHeading: string;
  notFoundMessage: string;
}

const BASE_UI: UiCopy = {
  brandName: 'PrismSelf',
  homeTitle: 'PrismSelf - 性别·心理·人际',
  homeTagline: '性别 · 心理 · 人际',
  homeDescription:
    'PrismSelf 是围绕性别理论、心理概念与人际关系的中文知识库，提供概念分析、专题指南、术语索引、社群记录、共鸣刻度、自评量表和关系沟通工具。',
  backHome: '返回主页',
  themeLightLabel: '浅色',
  themeDarkLabel: '深色',
  themeLightAria: '浅色模式，点击切换到深色',
  themeDarkAria: '深色模式，点击切换到浅色',
  languageLabel: '简体',
  languageToggleAria: '当前为简体中文，切换到繁体中文',
  supportTitle: '支持本站',
  supportSummary: 'PrismSelf 免费开放，由个人持续维护。如果这里对你有帮助，可以自愿支持项目。',
  supportButton: '支持项目',
  supportDialogDesc: 'PrismSelf 免费开放，由个人维护。你的支持将用于分担域名、服务与持续维护成本。',
  supportCloseAria: '关闭支持项目弹窗',
  supportQrAria: '打开微信赞赏码大图',
  supportQrAlt: 'PrismSelf 微信赞赏码',
  supportInstruction:
    '点击图片可查看大图。电脑访问时可直接用微信扫码；手机访问时可先保存大图，再在微信扫一扫中识别。',
  supportAfdian: '爱发电',
  supportAfdianSummary: '金额自选',
  supportWeChat: '微信赞赏',
  supportWeChatSummary: '展开二维码，用微信扫一扫',
  supportNote: '自愿支持，无任何内容或功能以赞赏为前提。',
  deviceTipTitle: '电脑端体验更佳',
  deviceTipText: 'PrismSelf 在电脑端阅读与操作体验更佳，手机端也可正常使用，但部分页面的显示与交互可能受限。',
  deviceTipConfirm: '我知道了',
  footerDisclaimer: '本站内容用于学习与自我探索，不替代医疗、心理或法律等专业意见',
  footerUpdatesLabel: '更新记录：',
  footerHostingPrefix: 'Hosted on',
  notFoundTitle: '页面未找到',
  notFoundHeading: '页面未找到',
  notFoundMessage: '这个网址可能已失效，或页面已经移动。',
};

export function getUiCopy(locale: Locale): UiCopy {
  if (locale === 'zh-Hans') return BASE_UI;
  return {
    brandName: BASE_UI.brandName,
    homeTitle: localizeText(BASE_UI.homeTitle, locale),
    homeTagline: localizeText(BASE_UI.homeTagline, locale),
    homeDescription: localizeText(BASE_UI.homeDescription, locale),
    backHome: localizeText(BASE_UI.backHome, locale),
    themeLightLabel: localizeText(BASE_UI.themeLightLabel, locale),
    themeDarkLabel: localizeText(BASE_UI.themeDarkLabel, locale),
    themeLightAria: localizeText(BASE_UI.themeLightAria, locale),
    themeDarkAria: localizeText(BASE_UI.themeDarkAria, locale),
    languageLabel: '繁體',
    languageToggleAria: '當前為繁體中文，切換到簡體中文',
    supportTitle: localizeText(BASE_UI.supportTitle, locale),
    supportSummary: localizeText(BASE_UI.supportSummary, locale),
    supportButton: localizeText(BASE_UI.supportButton, locale),
    supportDialogDesc: localizeText(BASE_UI.supportDialogDesc, locale),
    supportCloseAria: localizeText(BASE_UI.supportCloseAria, locale),
    supportQrAria: localizeText(BASE_UI.supportQrAria, locale),
    supportQrAlt: localizeText(BASE_UI.supportQrAlt, locale),
    supportInstruction: localizeText(BASE_UI.supportInstruction, locale),
    supportAfdian: localizeText(BASE_UI.supportAfdian, locale),
    supportAfdianSummary: localizeText(BASE_UI.supportAfdianSummary, locale),
    supportWeChat: localizeText(BASE_UI.supportWeChat, locale),
    supportWeChatSummary: localizeText(BASE_UI.supportWeChatSummary, locale),
    supportNote: localizeText(BASE_UI.supportNote, locale),
    deviceTipTitle: localizeText(BASE_UI.deviceTipTitle, locale),
    deviceTipText: localizeText(BASE_UI.deviceTipText, locale),
    deviceTipConfirm: localizeText(BASE_UI.deviceTipConfirm, locale),
    footerDisclaimer: localizeText(BASE_UI.footerDisclaimer, locale),
    footerUpdatesLabel: localizeText(BASE_UI.footerUpdatesLabel, locale),
    footerHostingPrefix: BASE_UI.footerHostingPrefix,
    notFoundTitle: localizeText(BASE_UI.notFoundTitle, locale),
    notFoundHeading: localizeText(BASE_UI.notFoundHeading, locale),
    notFoundMessage: localizeText(BASE_UI.notFoundMessage, locale),
  };
}
