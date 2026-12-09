import type { Locale } from '@/i18n/types';
import { toTraditional } from '@/i18n/opencc';
import {
  KNOWN_FONT_FAMILIES,
  RAW_WEB_FONTS,
  type AvatarShape,
  type ImageLayoutMode,
  type PaletteId,
  type WebFontPreset,
} from './constants';

export interface LocalizedFontAliasEntry {
  /** 原始别名清单（保留真实系统字体英文名） */
  aliases: string[];
  /** 当前界面语言展示用的中文名称 */
  chineseLabel?: string;
  /** 含简繁别名和英文名的小写搜索串，确保前端无需运行时 OpenCC 即可双向匹配 */
  searchKeys: string;
}

export interface SelfIntroSelectOption {
  value: string;
  label: string;
}

export interface SelfIntroBundle {
  locale: Locale;
  heroTitlePrefix: string;
  heroTitleEmphasis: string;
  heroLead: string;
  heroNotes: { title: string; body: string }[];
  noscrText: string;
  section1Title: string;
  paletteLegend: string;
  palettes: { id: Exclude<PaletteId, 'custom'>; label: string; swatchStyle: string }[];
  customPaletteLabel: string;
  customBackgroundLabel: string;
  customInkLabel: string;
  customAccentLabel: string;
  customContrastHint: string;
  fontCnLabel: string;
  fontEnLabel: string;
  fontCnDefaultLabel: string;
  fontEnDefaultLabel: string;
  fontSearchPlaceholder: string;
  fontSearchClearAria: string;
  fontSearchCnAria: string;
  fontSearchEnAria: string;
  fontHintDefault: string;
  fontHintError: string;
  fontWebGroupLabel: string;
  fontLocalGroupLabel: string;
  fontWebBadge: string;
  fontLoadingText: string;
  fontLoadedCountPrefix: string;
  fontLoadedCountSuffix: string;
  fontAuthDeniedHint: string;
  fontUnsupportedHint: string;
  fontMatchedTemplate: string;
  fontUseCustomTemplate: string;
  fontNotFoundTemplate: string;
  cardRadiusLabel: string;
  cardRadiusZeroLabel: string;
  section2Title: string;
  avatarShapeLabel: string;
  avatarShapeAria: string;
  avatarShapes: { value: AvatarShape; label: string }[];
  avatarSizeLabel: string;
  avatarXLabel: string;
  avatarXAria: string;
  avatarYLabel: string;
  avatarYAria: string;
  avatarUploadAria: string;
  avatarUploadButton: string;
  avatarUnselectedText: string;
  avatarLoadErrorText: string;
  fieldLabels: {
    nickname: string;
    nicknamePlaceholder: string;
    nicknameNote: string;
    nicknameNotePlaceholder: string;
    identity: string;
    identityPlaceholder: string;
    identityNote: string;
    identityNotePlaceholder: string;
    pronounsLegend: string;
    pronounsPlaceholder: string;
    pronounOtherPlaceholder: string;
    pronounOtherAria: string;
    pronounUsageNote: string;
    pronounUsageNotePlaceholder: string;
    avoid: string;
    avoidPlaceholder: string;
    avoidNote: string;
    avoidNotePlaceholder: string;
    orientation: string;
    orientationPlaceholder: string;
    orientationNote: string;
    orientationNotePlaceholder: string;
    expressionLegend: string;
    expressionPlaceholder: string;
    expressionNote: string;
    expressionNotePlaceholder: string;
    disclosureLegend: string;
    disclosurePlaceholder: string;
    disclosureNote: string;
    disclosureNotePlaceholder: string;
    explorationLegend: string;
    explorationPlaceholder: string;
    explorationNote: string;
    explorationNotePlaceholder: string;
  };
  pronounOptions: SelfIntroSelectOption[];
  expressionOptions: SelfIntroSelectOption[];
  disclosureOptions: SelfIntroSelectOption[];
  explorationOptions: SelfIntroSelectOption[];
  section3Title: string;
  notesLabel: string;
  notesPlaceholder: string;
  addImagesLabel: string;
  imageLayoutAria: string;
  imageLayouts: { value: ImageLayoutMode; label: string }[];
  imageHint: string;
  imageUploadButton: string;
  imageEmptyCount: string;
  imageCountTemplate: string;
  imageBoardAria: string;
  imageMenuAriaPrefix: string;
  imageTileAriaTemplate: string;
  boardTileAriaTemplate: string;
  resizeHandleTitle: string;
  menuActions: {
    bringToFront: string;
    bringForward: string;
    sendBackward: string;
    sendToBack: string;
    movePrev: string;
    moveNext: string;
    remove: string;
  };
  statusMessages: {
    readingImages: string;
    limitReached: string;
    invalidSizeOrType: string;
    decodeFailed: string;
    addedSummary: string;
    reordered: string;
    moved: string;
    nudge: string;
    resized: string;
    alreadyTop: string;
    alreadyBottom: string;
    stacked: string;
    removed: string;
    generating: string;
    downloaded: string;
    exportFailed: string;
    resetConfirm: string;
    resetDone: string;
    pickedRankTemplate: string;
    labelBringToFront: string;
    labelBringForward: string;
    labelSendBackward: string;
    labelSendToBack: string;
  };
  resetButtonText: string;
  exportButtonText: string;
  exportFilename: string;
  previewRegionAria: string;
  canvasUnsupportedText: string;
  cardStrings: {
    title: string;
    subtitle: string;
    footer: string;
    psPrefix: string;
    unfilledText: string;
    ariaIntroPrefix: string;
    ariaNotesHeader: string;
    ariaImagesPrefix: string;
    rowLabels: {
      nickname: string;
      identity: string;
      pronouns: string;
      avoid: string;
      orientation: string;
      expression: string;
      disclosure: string;
      exploration: string;
    };
  };
  webFonts: WebFontPreset[];
  knownFontEntries: LocalizedFontAliasEntry[];
}

const isAscii = (name: string) => /^[\x20-\x7e]+$/.test(name);

export function getLocalizedSelfIntroBundle(locale: Locale): SelfIntroBundle {
  const t = (text: string) => (locale === 'zh-Hant' ? toTraditional(text) : text);

  const webFonts: WebFontPreset[] = RAW_WEB_FONTS.map((item) => ({
    ...item,
    label: t(item.label),
  }));

  const knownFontEntries: LocalizedFontAliasEntry[] = KNOWN_FONT_FAMILIES.map((group) => {
    const rawList = [...group];
    const tradAliases = rawList.filter((name) => !isAscii(name)).map((name) => toTraditional(name));
    const chineseRaw = rawList.find((name) => !isAscii(name));
    return {
      aliases: rawList,
      chineseLabel: chineseRaw ? t(chineseRaw) : undefined,
      searchKeys: Array.from(new Set([...rawList, ...tradAliases])).join(' ').toLowerCase(),
    };
  });

  return {
    locale,
    heroTitlePrefix: t('自我'),
    heroTitleEmphasis: t('介绍卡'),
    heroLead: t(
      '把称呼、代词、性别认同与取向整理成自己的介绍卡，方便别人了解你希望如何被称呼、如何介绍自己。每一项都可以填写或留白。',
    ),
    heroNotes: [
      {
        title: t('建议浏览器打开'),
        body: t('建议在手机或电脑的浏览器中打开；部分应用内置浏览器可能无法保存图片。'),
      },
      {
        title: t('离开页面即清除'),
        body: t('内容与图片不上传服务器。刷新后文字和选项仍在，图片需重新选择；返回主页或关闭页面后清除。'),
      },
      {
        title: t('先预览再分享'),
        body: t('导出前检查预览，确认只包含你愿意分享的信息。'),
      },
    ],
    noscrText: t('请启用 JavaScript，以使用卡片预览与图片导出。'),
    section1Title: t('选择样式'),
    paletteLegend: t('配色模板'),
    palettes: [
      { id: 'prism', label: t('棱镜青绿'), swatchStyle: 'background:#f3f7f6;color:#2f6f73' },
      { id: 'lilac', label: t('柔雾紫粉'), swatchStyle: 'background:#f3edfa;color:#79528d' },
      { id: 'night', label: t('夜幕暖橙'), swatchStyle: 'background:#171717;color:#ff935e' },
    ],
    customPaletteLabel: t('自定义配色'),
    customBackgroundLabel: t('背景色'),
    customInkLabel: t('文字色'),
    customAccentLabel: t('强调色'),
    customContrastHint: t('建议背景色与文字色保持足够的对比度，预览会实时更新。'),
    fontCnLabel: t('中文字体'),
    fontEnLabel: t('英文字体'),
    fontCnDefaultLabel: t('系统默认'),
    fontEnDefaultLabel: t('跟随中文字体'),
    fontSearchPlaceholder: t('搜索字体名称（中文或英文）'),
    fontSearchClearAria: t('清空字体搜索'),
    fontSearchCnAria: t('搜索中文字体'),
    fontSearchEnAria: t('搜索英文字体'),
    fontHintDefault: t(
      '默认使用系统字体。展开后可以选择在线字体，也可以搜索本机字体：在线字体优先复用本站字体，其余仅在选中时从 jsDelivr 加载，不安装到设备；本机字体首次读取需要授权，字体列表只在本地使用。两种方式都不会上传内容；英文字体只影响字母和数字。',
    ),
    fontHintError: t('在线字体下载失败，请检查网络后重试；当前已改用系统字体。'),
    fontWebGroupLabel: t('在线字体（选中时下载）'),
    fontLocalGroupLabel: t('本机字体'),
    fontWebBadge: t('在线'),
    fontLoadingText: t('正在读取本机字体…'),
    fontLoadedCountPrefix: t('已读取本机 '),
    fontLoadedCountSuffix: t(' 款字体'),
    fontAuthDeniedHint: t('未获得读取字体列表的授权，下面列出本机检测到的常见字体，也可直接输入字体名称'),
    fontUnsupportedHint: t('当前浏览器不支持读取字体列表，下面列出本机检测到的常见字体，也可直接输入字体名称'),
    fontMatchedTemplate: t('；匹配 {count} 款'),
    fontUseCustomTemplate: t('使用“{query}”'),
    fontNotFoundTemplate: t('未检测到“{query}”'),
    cardRadiusLabel: t('卡片圆角'),
    cardRadiusZeroLabel: t('直角'),
    section2Title: t('关于我'),
    avatarShapeLabel: t('形状：'),
    avatarShapeAria: t('头像形状'),
    avatarShapes: [
      { value: 'original', label: t('原图（不裁剪）') },
      { value: 'round', label: t('圆形') },
      { value: 'square', label: t('正方形') },
      { value: 'rounded', label: t('圆角正方形') },
      { value: 'rect-l', label: t('长方形（横向）') },
      { value: 'rounded-l', label: t('圆角长方形（横向）') },
      { value: 'rect-p', label: t('长方形（纵向）') },
      { value: 'rounded-p', label: t('圆角长方形（纵向）') },
      { value: 'diamond', label: t('菱形') },
      { value: 'diamond-l', label: t('菱形（横向）') },
      { value: 'diamond-p', label: t('菱形（纵向）') },
    ],
    avatarSizeLabel: t('大小：'),
    avatarXLabel: t('水平：'),
    avatarXAria: t('头像水平位置'),
    avatarYLabel: t('垂直：'),
    avatarYAria: t('头像垂直位置'),
    avatarUploadAria: t('选择头像图片'),
    avatarUploadButton: t('选择头像'),
    avatarUnselectedText: t('未选择头像'),
    avatarLoadErrorText: t('头像读取失败，请换一张图片'),
    fieldLabels: {
      nickname: t('显示名称 / 昵称'),
      nicknamePlaceholder: t('希望别人如何称呼你'),
      nicknameNote: t('昵称补充'),
      nicknameNotePlaceholder: t('例如：昵称的读音或由来'),
      identity: t('我的性别认同'),
      identityPlaceholder: t('用你自己的语言描述，也可以留白'),
      identityNote: t('性别认同补充'),
      identityNotePlaceholder: t('例如：认同的变化或想补充的说明'),
      pronounsLegend: t('代词使用（可多选）'),
      pronounsPlaceholder: t('选择代词'),
      pronounOtherPlaceholder: t('输入其他代词'),
      pronounOtherAria: t('其他代词'),
      pronounUsageNote: t('代词使用补充'),
      pronounUsageNotePlaceholder: t('例如：不同场合希望使用不同代词'),
      avoid: t('不希望使用的代词 / 称呼'),
      avoidPlaceholder: t('不希望别人使用的称呼'),
      avoidNote: t('称呼边界补充'),
      avoidNotePlaceholder: t('例如：可以接受的替代称呼'),
      orientation: t('我的取向 / 吸引认同'),
      orientationPlaceholder: t('按自己的理解填写'),
      orientationNote: t('取向认同补充'),
      orientationNotePlaceholder: t('例如：浪漫取向与性取向可以分开描述'),
      expressionLegend: t('我偏好的气质表达（可多选）'),
      expressionPlaceholder: t('选择气质表达'),
      expressionNote: t('气质表达补充'),
      expressionNotePlaceholder: t('也可以直接用自己的语言描述'),
      disclosureLegend: t('我表明身份或认同的方式（可多选）'),
      disclosurePlaceholder: t('选择公开倾向'),
      disclosureNote: t('公开倾向补充'),
      disclosureNotePlaceholder: t('例如：哪些信息只希望在特定场合公开'),
      explorationLegend: t('我目前的认同探索状态（可多选）'),
      explorationPlaceholder: t('选择探索状态'),
      explorationNote: t('探索状态补充'),
      explorationNotePlaceholder: t('不同方面可以有不同状态'),
    },
    pronounOptions: [
      '他',
      '她',
      'TA',
      '祂',
      '它',
      'he / him',
      'she / her',
      'they / them（单数）',
      'xe / xem',
      'ze / zir',
      'it / its',
      '任意代词',
      '不使用代词',
      '用名字代替代词',
    ].map((value) => ({ value, label: t(value) })),
    expressionOptions: ['男性化', '女性化', '中性化', '不喜欢性别气质论'].map((value) => ({
      value,
      label: t(value),
    })),
    disclosureOptions: [
      '现实公开表明',
      '网络公开表明',
      '熟络后私下表明',
      '不倾向公开表明',
      '看具体情况',
    ].map((value) => ({ value, label: t(value) })),
    explorationOptions: ['萌芽中', '探索中', '基本确定', '已稳定'].map((value) => ({
      value,
      label: t(value),
    })),
    section3Title: t('我的小角落'),
    notesLabel: t('补充文字'),
    notesPlaceholder: t('写下任何你愿意分享的补充内容'),
    addImagesLabel: t('添加本地图片'),
    imageLayoutAria: t('图片排列'),
    imageLayouts: [
      { value: '2col', label: t('两列错落') },
      { value: '3col', label: t('三列错落') },
      { value: 'manual', label: t('自由摆放') },
    ],
    imageHint: t(
      '最多 9 张，每张不超过 20 MB，可直接从手机相册选择。两列 / 三列错落按原图比例排布，缩略图可拖动排序；自由摆放时在画布内拖动图片调整位置，点击图片后拖动右下角手柄调整大小，右键或长按图片可调整层级或移除。',
    ),
    imageUploadButton: t('选择图片'),
    imageEmptyCount: t('未添加图片'),
    imageCountTemplate: t('已添加 {count} 张图片'),
    imageBoardAria: t('自由摆放画布，可拖动图片调整位置，右键或长按图片打开菜单'),
    imageMenuAriaPrefix: t('图片菜单：'),
    imageTileAriaTemplate: t('第 {index} 张图片：{name}，可拖动调整顺序，右键或 Shift+F10 打开菜单'),
    boardTileAriaTemplate: t('图片：{name}，按方向键微调位置，回车或 Shift+F10 打开菜单'),
    resizeHandleTitle: t('按住拖动调整大小'),
    menuActions: {
      bringToFront: t('置顶'),
      bringForward: t('上移一层'),
      sendBackward: t('下移一层'),
      sendToBack: t('置底'),
      movePrev: t('前移一位'),
      moveNext: t('后移一位'),
      remove: t('移除图片'),
    },
    statusMessages: {
      readingImages: t('正在读取本地图片…'),
      limitReached: t('已达 9 张上限，其余图片未添加'),
      invalidSizeOrType: t('{name}：请选择不超过 20 MB 的图片'),
      decodeFailed: t('{name}：图片无法读取，可换用 JPEG 或 PNG'),
      addedSummary: t('已添加 {count} 张图片。'),
      reordered: t('图片顺序已调整：{name} 现在排在第 {index} 位。'),
      moved: t('已移动图片：{name}。'),
      nudge: t('位置已微调：{name}。'),
      resized: t('已调整大小：{name}。'),
      alreadyTop: t('{name} 已在最上层。'),
      alreadyBottom: t('{name} 已在最下层。'),
      stacked: t('已将 {name} {label}。'),
      removed: t('图片已移除。'),
      generating: t('正在生成…'),
      downloaded: t('图片已生成，开始下载。'),
      exportFailed: t('图片生成失败，请重试；也可以直接截取右侧预览保存。'),
      resetConfirm: t('确定清空填写的文字、选项和图片吗？配色与字体会保留。'),
      resetDone: t('填写内容已清空，配色与字体会保留。'),
      pickedRankTemplate: t('第 {rank} 位'),
      labelBringToFront: t('置顶'),
      labelBringForward: t('上移一层'),
      labelSendBackward: t('下移一层'),
      labelSendToBack: t('置底'),
    },
    resetButtonText: t('清空填写内容'),
    exportButtonText: t('下载 PNG 图片'),
    exportFilename: t('PrismSelf-自我介绍卡.png'),
    previewRegionAria: t('卡片预览'),
    canvasUnsupportedText: t('请使用支持 Canvas 的浏览器查看卡片。'),
    cardStrings: {
      title: t('关于我'),
      subtitle: t('我的认同 · 我的称呼 · 我的表达'),
      footer: t('PrismSelf · 自我介绍卡'),
      psPrefix: t('PS：'),
      unfilledText: t('未填写'),
      ariaIntroPrefix: t('关于我。'),
      ariaNotesHeader: t('我的小角落：'),
      ariaImagesPrefix: t('附图（{count} 张）：'),
      rowLabels: {
        nickname: t('显示名称 / 昵称'),
        identity: t('我的性别认同'),
        pronouns: t('代词使用'),
        avoid: t('不希望使用的代词 / 称呼'),
        orientation: t('我的取向 / 吸引认同'),
        expression: t('我偏好的气质表达'),
        disclosure: t('表明身份 / 认同的倾向'),
        exploration: t('我目前的认同探索状态'),
      },
    },
    webFonts,
    knownFontEntries,
  };
}
