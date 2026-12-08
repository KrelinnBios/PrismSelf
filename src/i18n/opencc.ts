import { Converter } from 'opencc-js';
import { PROTECTED_PHRASES, TRADITIONAL_OVERRIDES } from './overrides';
import type { Locale } from './types';

const HAN_PATTERN = /[\u3400-\u9fff]/;

const CONTENT_ROOTS = new Set([
  'analyses',
  'bingos',
  'glossaries',
  'guides',
  'scales',
  'tools',
  'topics',
]);

const RAW_TEXT_TAGS = new Set(['script', 'style', 'pre', 'code', 'textarea']);
const TEXT_ATTRIBUTES = new Set([
  'alt',
  'aria-description',
  'aria-label',
  'data-alt',
  'data-label',
  'data-placeholder',
  'placeholder',
  'title',
]);
const META_TEXT_KEYS = new Set([
  'description',
  'og:description',
  'og:title',
  'twitter:description',
  'twitter:title',
]);

let cn2tConverter: ((text: string) => string) | undefined;
let t2cnConverter: ((text: string) => string) | undefined;

const traditionalCache = new Map<string, string>();
const simplifiedCache = new Map<string, string>();
const objectCache = new WeakMap<object, unknown>();

const sortedOverrides = [...TRADITIONAL_OVERRIDES].sort(
  (a, b) => b[0].length - a[0].length,
);

function getCn2t(): (text: string) => string {
  if (!cn2tConverter) {
    cn2tConverter = Converter({ from: 'cn', to: 't' });
  }
  return cn2tConverter;
}

function getT2cn(): (text: string) => string {
  if (!t2cnConverter) {
    t2cnConverter = Converter({ from: 't', to: 'cn' });
  }
  return t2cnConverter;
}

function applyOverrides(text: string): string {
  let result = text;
  for (const [from, to] of sortedOverrides) {
    if (from !== to && result.includes(from)) {
      result = result.split(from).join(to);
    }
  }
  return result;
}

/**
 * 将简体中文转换为繁体中文（OpenCC cn->t + 人工术语保护与覆盖），带字符串缓存。
 */
export function toTraditional(text: string): string {
  const input = String(text ?? '');
  if (!input || !HAN_PATTERN.test(input)) return input;

  const cached = traditionalCache.get(input);
  if (cached !== undefined) return cached;

  const tokens: string[] = [];
  let masked = input;
  for (const phrase of PROTECTED_PHRASES) {
    if (masked.includes(phrase)) {
      const token = `\uE000PS${tokens.length}\uE001`;
      tokens.push(phrase);
      masked = masked.split(phrase).join(token);
    }
  }

  let converted = getCn2t()(masked);
  converted = applyOverrides(converted);

  for (let i = 0; i < tokens.length; i += 1) {
    converted = converted.split(`\uE000PS${i}\uE001`).join(tokens[i]);
  }

  traditionalCache.set(input, converted);
  return converted;
}

/**
 * 将繁体中文归一化为简体中文（用于双向检索索引与测试）。
 */
export function toSimplified(text: string): string {
  const input = String(text ?? '');
  if (!input || !HAN_PATTERN.test(input)) return input;

  const cached = simplifiedCache.get(input);
  if (cached !== undefined) return cached;

  const converted = getT2cn()(input);
  simplifiedCache.set(input, converted);
  return converted;
}

/**
 * 根据目标语言返回文本。
 */
export function localizeText(text: string, locale: Locale): string {
  return locale === 'zh-Hant' ? toTraditional(text) : text;
}

/**
 * 递归将对象或数组中的全部字符串转换为目标语言（带 WeakMap 缓存）。
 */
export function deepLocalize<T>(value: T, locale: Locale): T {
  if (locale !== 'zh-Hant') return value;
  if (typeof value === 'string') return toTraditional(value) as T;
  if (Array.isArray(value)) {
    const cached = objectCache.get(value);
    if (cached) return cached as T;
    const next = value.map((item) => deepLocalize(item, locale));
    objectCache.set(value, next);
    return next as T;
  }
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const cached = objectCache.get(obj);
    if (cached) return cached as T;
    const next = Object.fromEntries(
      Object.entries(obj).map(([k, v]) => [k, deepLocalize(v, locale)]),
    );
    objectCache.set(obj, next);
    return next as T;
  }
  return value;
}

/**
 * 为构建期生成兼顾简繁双拼匹配的检索字符串。
 */
export function buildBilingualSearchText(...parts: Array<string | undefined | null>): string {
  const joined = parts
    .map((p) => String(p ?? '').trim())
    .filter(Boolean)
    .join(' ');
  if (!joined) return '';
  const trad = toTraditional(joined);
  return trad === joined ? joined.toLowerCase() : `${joined} ${trad}`.toLowerCase();
}

function findTagEnd(html: string, start: number): number {
  let quote = '';
  for (let i = start + 1; i < html.length; i += 1) {
    const char = html[i];
    if (quote) {
      if (char === quote) quote = '';
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '>') {
      return i;
    }
  }
  return -1;
}

function findClosingTag(
  html: string,
  from: number,
  name: string,
): { start: number; end: number } | null {
  const pattern = new RegExp(`<\\s*(\\/?)\\s*${name}\\b[^>]*>`, 'gi');
  pattern.lastIndex = from;
  let depth = 1;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html))) {
    if (match[1]) {
      depth -= 1;
      if (depth === 0) return { start: match.index, end: pattern.lastIndex };
    } else if (!/\/>\s*$/.test(match[0])) {
      depth += 1;
    }
  }
  return null;
}

function getAttribute(tag: string, name: string): string {
  const pattern = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const match = tag.match(pattern);
  if (!match) return '';
  if (match[2] !== undefined) return match[2];
  if (match[3] !== undefined) return match[3];
  return match[4] || '';
}

function isContentPath(value: string): boolean {
  const pathPart = String(value || '').split(/[?#]/)[0].toLowerCase();
  if (!pathPart.startsWith('/') || pathPart.startsWith('//')) return false;
  if (pathPart === '/zh-hant' || pathPart.startsWith('/zh-hant/')) return false;
  const first = pathPart.split('/').filter(Boolean)[0] || '';
  if (!first) return true;
  if (CONTENT_ROOTS.has(first)) return true;
  return /^[a-z0-9-]+(?:\.html)?$/.test(first) && !first.endsWith('.css') && !first.endsWith('.js');
}

function localizeHtmlHref(value: string): string {
  const text = String(value || '');
  if (isContentPath(text)) return `/zh-hant${text}`;
  const match = text.match(/^https?:\/\/(?:www\.)?prismself\.vip(\/.*)$/i);
  if (!match) return text;
  try {
    const url = new URL(text);
    if (!isContentPath(url.pathname)) return text;
    url.pathname = `/zh-hant${url.pathname}`;
    return url.toString();
  } catch {
    return text;
  }
}

function transformTagForTraditional(tag: string): string {
  const lower = tag.toLowerCase();
  if (lower.startsWith('<!--') || lower.startsWith('<!') || lower.startsWith('</')) return tag;

  return tag.replace(
    /\b([a-zA-Z_:][\w:.-]*)(\s*=\s*)("([^"]*)"|'([^']*)'|([^\s>]+))/g,
    (_m, rawName: string, equals: string, quoted: string, dVal?: string, sVal?: string, bVal?: string) => {
      const name = rawName.toLowerCase();
      const value = dVal !== undefined ? dVal : sVal !== undefined ? sVal : bVal || '';
      let next = value;

      if (name === 'lang' && /^zh(?:-|_|$)/i.test(value)) {
        next = 'zh-Hant';
      } else if (name === 'content') {
        const metaName = getAttribute(tag, 'name').toLowerCase();
        const metaProp = getAttribute(tag, 'property').toLowerCase();
        if (metaName === 'og:locale' || metaProp === 'og:locale') {
          next = 'zh_TW';
        } else if (META_TEXT_KEYS.has(metaName) || META_TEXT_KEYS.has(metaProp)) {
          next = toTraditional(value);
        }
      } else if (TEXT_ATTRIBUTES.has(name)) {
        next = toTraditional(value);
      } else if (name === 'href') {
        next = localizeHtmlHref(value);
      }

      const quote = quoted.charAt(0);
      if (quote === '"') return `${rawName}${equals}"${next.replace(/"/g, '&quot;')}"`;
      if (quote === "'") return `${rawName}${equals}'${next.replace(/'/g, '&#39;')}'`;
      return `${rawName}${equals}${next}`;
    },
  );
}

/**
 * 构建期将已渲染的 HTML 片段转换为繁体中文：
 * - 跳过 script/style/pre/code/textarea 及含 data-lang-preserve 的元素
 * - 转换 TEXT_ATTRIBUTES 与文本节点
 * - 将站内内容页相对链接重写为 /zh-hant/... 前缀
 */
export function convertHtmlToTraditional(html: string): string {
  let result = '';
  let index = 0;

  while (index < html.length) {
    const nextTag = html.indexOf('<', index);
    if (nextTag === -1) {
      result += toTraditional(html.slice(index));
      break;
    }
    if (nextTag > index) {
      result += toTraditional(html.slice(index, nextTag));
    }

    const tagEnd = findTagEnd(html, nextTag);
    if (tagEnd === -1) {
      result += html.slice(nextTag);
      break;
    }

    const token = html.slice(nextTag, tagEnd + 1);
    const nameMatch = token.match(/^<\s*\/?\s*([a-zA-Z][\w:-]*)/);
    const name = nameMatch ? nameMatch[1].toLowerCase() : '';

    if (!name || token.toLowerCase().startsWith('<!')) {
      result += token;
      index = tagEnd + 1;
      continue;
    }

    const isSelfClosing = /\/>\s*$/.test(token);
    const hasPreserve = /\bdata-lang-preserve\b/i.test(token);

    if ((RAW_TEXT_TAGS.has(name) || hasPreserve) && !token.startsWith('</') && !isSelfClosing) {
      result += token;
      const closing = findClosingTag(html, tagEnd + 1, name);
      if (closing) {
        result += html.slice(tagEnd + 1, closing.end);
        index = closing.end;
      } else {
        index = tagEnd + 1;
      }
      continue;
    }

    result += transformTagForTraditional(token);
    index = tagEnd + 1;
  }

  return result;
}
