import * as OpenCCModule from '../assets/opencc.js';

const ROUTE_PREFIX = '/zh-hant';
const SITE_ORIGIN = 'https://prismself.vip';
const HAN = /[\u3400-\u9fff]/;
const RAW_TEXT_TAGS = new Set(['script', 'style', 'pre', 'code', 'textarea']);
const TEXT_ATTRIBUTES = new Set([
  'alt',
  'aria-description',
  'aria-label',
  'data-alt',
  'data-label',
  'data-placeholder',
  'placeholder',
  'title'
]);
const META_TEXT_KEYS = new Set([
  'description',
  'og:description',
  'og:title',
  'twitter:description',
  'twitter:title'
]);
const CONTENT_ROOTS = new Set([
  'analyses',
  'bingos',
  'glossaries',
  'guides',
  'scales',
  'tools',
  'topics'
]);

const OpenCC = OpenCCModule.OpenCC
  || (OpenCCModule.default && OpenCCModule.default.OpenCC)
  || OpenCCModule.default
  || OpenCCModule['module.exports']
  || globalThis.OpenCC;
const converter = OpenCC.Converter({ from: 'cn', to: 't' });

function convertText(value) {
  const text = String(value == null ? '' : value);
  if (!HAN.test(text)) return text;
  return converter(text);
}

function attr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

function findTagEnd(html, start) {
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

function findClosingTag(html, from, name) {
  const pattern = new RegExp(`<\\s*(\\/?)\\s*${name}\\b[^>]*>`, 'gi');
  pattern.lastIndex = from;
  let depth = 1;
  let match;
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

function getAttribute(tag, name) {
  const pattern = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const match = tag.match(pattern);
  if (!match) return '';
  if (match[2] !== undefined) return match[2];
  if (match[3] !== undefined) return match[3];
  return match[4] || '';
}

function serializeAttribute(rawName, equals, quoted, value) {
  const quote = quoted.charAt(0);
  if (quote === '"') return `${rawName}${equals}"${String(value).replace(/"/g, '&quot;')}"`;
  if (quote === "'") return `${rawName}${equals}'${String(value).replace(/'/g, '&#39;')}'`;
  return `${rawName}${equals}${value}`;
}

function displayPath(sourcePath) {
  const path = String(sourcePath || '/');
  if (path === '/' || path === '/index.html') return '/';
  return path.replace(/\.html$/i, '');
}

function traditionalUrl(sourcePath) {
  const path = displayPath(sourcePath);
  return `${SITE_ORIGIN}${ROUTE_PREFIX}${path === '/' ? '/' : path}`;
}

function simplifiedUrl(sourcePath) {
  const path = displayPath(sourcePath);
  return `${SITE_ORIGIN}${path}`;
}

function isContentUrl(value) {
  const path = String(value || '').split(/[?#]/)[0].toLowerCase();
  if (!path.startsWith('/') || path.startsWith('//')) return false;
  if (path === ROUTE_PREFIX || path.startsWith(`${ROUTE_PREFIX}/`)) return false;
  const first = path.split('/').filter(Boolean)[0] || '';
  if (!first) return true;
  if (CONTENT_ROOTS.has(first)) return true;
  return /^[a-z0-9-]+\.html$/.test(first);
}

function localizeUrl(value) {
  const text = String(value || '');
  if (isContentUrl(text)) return `${ROUTE_PREFIX}${text}`;

  const match = text.match(/^(https?:\/\/)?(?:www\.)?prismself\.vip(\/.*)$/i);
  if (!match) return text;
  try {
    const url = new URL(text);
    if (!isContentUrl(url.pathname + url.search)) return text;
    url.pathname = `${ROUTE_PREFIX}${url.pathname}`;
    return url.toString();
  } catch (error) {
    return text;
  }
}

function isCanonicalLink(tag) {
  return /(?:^|[\s"'])canonical(?:$|[\s"'])/i.test(getAttribute(tag, 'rel'));
}

function isUrlMeta(tag) {
  const name = getAttribute(tag, 'name').toLowerCase();
  const property = getAttribute(tag, 'property').toLowerCase();
  return name === 'og:url' || property === 'og:url' || name === 'twitter:url' || property === 'twitter:url';
}

function transformTag(tag, sourcePath) {
  const lower = tag.toLowerCase();
  if (lower.startsWith('<!--') || lower.startsWith('<!') || lower.startsWith('</')) return tag;

  return tag.replace(
    /\b([a-zA-Z_:][\w:.-]*)(\s*=\s*)("([^"]*)"|'([^']*)'|([^\s>]+))/g,
    (match, rawName, equals, quoted, doubleValue, singleValue, bareValue) => {
      const name = rawName.toLowerCase();
      const value = doubleValue !== undefined
        ? doubleValue
        : singleValue !== undefined
          ? singleValue
          : (bareValue || '');
      let next = value;

      if (name === 'lang' && /^zh(?:-|_|$)/i.test(value)) {
        next = 'zh-Hant';
      } else if (name === 'content') {
        const metaName = getAttribute(tag, 'name').toLowerCase();
        const metaProperty = getAttribute(tag, 'property').toLowerCase();
        if (metaName === 'og:locale' || metaProperty === 'og:locale') {
          next = 'zh_TW';
        } else if (isUrlMeta(tag)) {
          next = localizeUrl(value) === value ? traditionalUrl(sourcePath) : localizeUrl(value);
        } else if (META_TEXT_KEYS.has(metaName) || META_TEXT_KEYS.has(metaProperty)) {
          next = convertText(value);
        }
      } else if (name === 'href' && isCanonicalLink(tag)) {
        next = localizeUrl(value) === value ? traditionalUrl(sourcePath) : localizeUrl(value);
      } else if (TEXT_ATTRIBUTES.has(name)) {
        next = convertText(value);
      } else if (name === 'href' || name === 'src') {
        next = localizeUrl(value);
      }

      return serializeAttribute(rawName, equals, quoted, next);
    }
  );
}

function rewriteHomeLanguageLink(open, inner, close) {
  const nextOpen = open
    .replace(/\shref\s*=\s*(["'])[^"']*\1/i, ' href="/"')
    .replace(/\saria-label\s*=\s*(["'])[^"']*\1/i, ' aria-label="當前為繁體中文，切換到簡體中文"')
    .replace(/\stitle\s*=\s*(["'])[^"']*\1/i, ' title="當前為繁體中文，切換到簡體中文"');
  return `${nextOpen}<span class="header-link-mark" aria-hidden="true">🌐</span>繁體${close}`;
}

function finalize(html, sourcePath, isTraditional, includeAlternates) {
  let result = html;

  result = result.replace(
    /(<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/gi,
    (match, open, body, close) => {
      const converted = convertText(body)
        .replace(/"inLanguage"\s*:\s*"zh-Hans"/g, '"inLanguage":"zh-Hant"');
      return `${open}${converted}${close}`;
    }
  );

  if (isTraditional) {
    result = result.replace(
      /(<a\b[^>]*\bid=["']languageToggle["'][^>]*>)([\s\S]*?)(<\/a>)/i,
      (match, open, inner, close) => rewriteHomeLanguageLink(open, inner, close)
    );
  }

  if (includeAlternates && !/hreflang=["']zh-Hant["']/i.test(result)) {
    const alternates = [
      `  <link rel="alternate" hreflang="zh-Hans" href="${attr(simplifiedUrl(sourcePath))}">`,
      `  <link rel="alternate" hreflang="zh-Hant" href="${attr(traditionalUrl(sourcePath))}">`,
      `  <link rel="alternate" hreflang="x-default" href="${attr(simplifiedUrl(sourcePath))}">`
    ].join('\n');
    if (/<\/head>/i.test(result)) result = result.replace(/<\/head>/i, `${alternates}\n</head>`);
  }

  return result;
}

export function convertHtml(html, sourcePath, isTraditional, includeAlternates = true) {
  let result = '';
  let index = 0;

  while (index < html.length) {
    const nextTag = html.indexOf('<', index);
    if (nextTag === -1) {
      result += convertText(html.slice(index));
      break;
    }
    if (nextTag > index) result += convertText(html.slice(index, nextTag));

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

    result += transformTag(token, sourcePath);
    if (RAW_TEXT_TAGS.has(name) && !token.startsWith('</')) {
      const closing = findClosingTag(html, tagEnd + 1, name);
      if (closing) {
        result += html.slice(tagEnd + 1, closing.end);
        index = closing.end;
      } else {
        index = tagEnd + 1;
      }
    } else {
      index = tagEnd + 1;
    }
  }

  return finalize(result, sourcePath, isTraditional, includeAlternates);
}
