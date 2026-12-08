export type Locale = 'zh-Hans' | 'zh-Hant';

export const DEFAULT_LOCALE: Locale = 'zh-Hans';
export const TRADITIONAL_LOCALE: Locale = 'zh-Hant';

export const LOCALES: readonly Locale[] = ['zh-Hans', 'zh-Hant'] as const;
