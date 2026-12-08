import { SITE_URL } from '@/config/site';
import type { Locale } from './types';

const TRADITIONAL_PREFIX = '/zh-hant';

/**
 * 规范化站内路径（去除尾部多余 .html 与冗余斜杠，首页保持 /）。
 */
export function normalizeSitePath(rawPath: string): string {
  let path = String(rawPath || '/').trim();
  if (!path.startsWith('/')) path = `/${path}`;
  path = path.replace(/^\.?\//, '/');
  if (path === '/index.html' || path === '/') return '/';
  path = path.replace(/\.html$/i, '');
  if (path.startsWith(`${TRADITIONAL_PREFIX}/`)) {
    const inner = path.slice(TRADITIONAL_PREFIX.length);
    return inner === '/' ? '/' : inner;
  }
  if (path === TRADITIONAL_PREFIX) return '/';
  return path;
}

/**
 * 根据语言生成站内相对路径。
 */
export function localizePath(rawPath: string, locale: Locale): string {
  const clean = normalizeSitePath(rawPath);
  if (locale === 'zh-Hans') return clean;
  return clean === '/' ? `${TRADITIONAL_PREFIX}/` : `${TRADITIONAL_PREFIX}${clean}`;
}

/**
 * 返回规范 URL（含协议与域名）。
 */
export function canonicalUrl(rawPath: string, locale: Locale): string {
  return `${SITE_URL}${localizePath(rawPath, locale)}`;
}

/**
 * 返回 hreflang 所需的简繁与 x-default URL。
 */
export function getAlternateUrls(rawPath: string): {
  zhHans: string;
  zhHant: string;
  xDefault: string;
} {
  const zhHans = canonicalUrl(rawPath, 'zh-Hans');
  const zhHant = canonicalUrl(rawPath, 'zh-Hant');
  return {
    zhHans,
    zhHant,
    xDefault: zhHans,
  };
}
