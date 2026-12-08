import { WEB_FONT_CDN, WEB_FONT_PREFIX } from './constants';
import type { LocalizedFontAliasEntry, SelfIntroBundle } from './presets';

export interface FontProbe {
  isFontInstalled: (name: string) => boolean;
}

export const isAsciiName = (name: string): boolean => /^[\x20-\x7e]+$/.test(name);

export const quoteFont = (name: string): string => `"${name.replace(/["\\]/g, '')}"`;

export const familyOf = (fontValue: string): string =>
  fontValue.startsWith(WEB_FONT_PREFIX) ? fontValue.slice(WEB_FONT_PREFIX.length) : fontValue;

export const webFontOf = (fontValue: string, bundle: SelfIntroBundle) =>
  fontValue.startsWith(WEB_FONT_PREFIX)
    ? bundle.webFonts.find((font) => font.family === fontValue.slice(WEB_FONT_PREFIX.length)) ?? null
    : null;

export function buildAliasLookup(entries: LocalizedFontAliasEntry[]): Map<string, LocalizedFontAliasEntry> {
  const map = new Map<string, LocalizedFontAliasEntry>();
  for (const entry of entries) {
    for (const alias of entry.aliases) {
      map.set(alias.toLowerCase(), entry);
    }
  }
  return map;
}

export function fontLabel(
  fontValue: string,
  bundle: SelfIntroBundle,
  aliasLookup: Map<string, LocalizedFontAliasEntry>,
): string {
  const web = webFontOf(fontValue, bundle);
  if (web) return `${web.label} · ${bundle.fontWebBadge}`;
  const entry = aliasLookup.get(fontValue.toLowerCase());
  const chinese = entry?.chineseLabel;
  return chinese && chinese !== fontValue ? `${chinese} · ${fontValue}` : fontValue;
}

export function fontSearchKey(
  family: string,
  aliasLookup: Map<string, LocalizedFontAliasEntry>,
): string {
  const entry = aliasLookup.get(family.toLowerCase());
  return entry ? `${family.toLowerCase()} ${entry.searchKeys}` : family.toLowerCase();
}

export function previewFamily(
  fontValue: string,
  bundle: SelfIntroBundle,
  loadedWebFonts: Set<string>,
): string {
  if (!fontValue || (webFontOf(fontValue, bundle) && !loadedWebFonts.has(fontValue))) return '';
  return `${quoteFont(familyOf(fontValue))}, sans-serif`;
}

export function buildCardFontFamily(cardFontEn: string, cardFont: string): string {
  return [cardFontEn, cardFont]
    .filter(Boolean)
    .map((fontValue) => quoteFont(familyOf(fontValue)))
    .concat('sans-serif')
    .join(', ');
}

const PROBE_TEXT = '永和九年岁在癸丑 AaBbWwMm 0123';
const PROBE_BASES = ['sans-serif', 'serif', 'monospace'] as const;

export function createFontProbe(): FontProbe {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { isFontInstalled: () => false };
  }
  const measure = (family: string): string => {
    ctx.font = `72px ${family}`;
    const box = ctx.measureText(PROBE_TEXT);
    return [box.width, box.actualBoundingBoxAscent, box.actualBoundingBoxDescent]
      .map((n) => Math.round(n * 10))
      .join('|');
  };
  const baseline = Object.fromEntries(PROBE_BASES.map((base) => [base, measure(base)])) as Record<
    string,
    string
  >;
  return {
    isFontInstalled: (name: string) =>
      PROBE_BASES.some((base) => measure(`${quoteFont(name)}, ${base}`) !== baseline[base]),
  };
}

const webFontSheets = new Map<string, Promise<void>>();

export function loadWebFontSheet(family: string, cssPath: string): Promise<void> {
  const existing = webFontSheets.get(family);
  if (existing) return existing;
  const promise = new Promise<void>((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = WEB_FONT_CDN + cssPath;
    link.crossOrigin = 'anonymous';
    link.onload = () => resolve();
    link.onerror = () => {
      webFontSheets.delete(family);
      link.remove();
      reject(new Error('web font failed'));
    };
    document.head.appendChild(link);
  });
  webFontSheets.set(family, promise);
  return promise;
}

export async function prepareWebFonts(options: {
  usedValues: string[];
  bundle: SelfIntroBundle;
  sampleText: string;
  titleText: string;
  loadedWebFonts: Set<string>;
}): Promise<{ ok: boolean; newlyLoaded: string[] }> {
  const { usedValues, bundle, sampleText, titleText, loadedWebFonts } = options;
  const uniqueWeb = [...new Set(usedValues.filter((val) => webFontOf(val, bundle) !== null))];
  if (!uniqueWeb.length || typeof document === 'undefined' || !document.fonts) {
    return { ok: true, newlyLoaded: [] };
  }
  const newlyLoaded: string[] = [];
  try {
    await Promise.all(
      uniqueWeb.map(async (fontValue) => {
        const font = webFontOf(fontValue, bundle);
        if (!font) return;
        const family = quoteFont(font.family);
        const loadFaces = () =>
          Promise.all([
            document.fonts.load(`400 34px ${family}`, sampleText),
            document.fonts.load(`600 60px ${family}`, titleText),
          ]);
        let faces = font.shared ? await loadFaces().catch(() => null) : null;
        if (!faces || faces.some((group) => !group.length)) {
          await loadWebFontSheet(font.family, font.css);
          faces = await loadFaces();
        }
        if (faces.some((group) => !group.length)) {
          throw new Error('web font unavailable');
        }
        loadedWebFonts.add(fontValue);
        newlyLoaded.push(fontValue);
      }),
    );
    return { ok: true, newlyLoaded };
  } catch {
    return { ok: false, newlyLoaded };
  }
}

export async function detectLocalFonts(options: {
  bundle: SelfIntroBundle;
  aliasLookup: Map<string, LocalizedFontAliasEntry>;
  probe: FontProbe;
}): Promise<{ families: string[]; note: string }> {
  const { bundle, aliasLookup, probe } = options;
  const qf = (window as unknown as { queryLocalFonts?: () => Promise<Array<{ family: string }>> }).queryLocalFonts;
  if (typeof qf === 'function') {
    try {
      const fonts = await qf();
      const families = [...new Set(fonts.map((font) => font.family).filter(Boolean))];
      if (families.length) {
        const sortLocale = bundle.locale === 'zh-Hant' ? 'zh-Hant' : 'zh-Hans';
        const sorted = families.sort((a, b) =>
          fontLabel(a, bundle, aliasLookup).localeCompare(fontLabel(b, bundle, aliasLookup), sortLocale),
        );
        return {
          families: sorted,
          note: `${bundle.fontLoadedCountPrefix}${families.length}${bundle.fontLoadedCountSuffix}`,
        };
      }
      return {
        families: getInstalledKnownFonts(bundle, probe),
        note: bundle.fontAuthDeniedHint,
      };
    } catch {
      return {
        families: getInstalledKnownFonts(bundle, probe),
        note: bundle.fontAuthDeniedHint,
      };
    }
  }
  return {
    families: getInstalledKnownFonts(bundle, probe),
    note: bundle.fontUnsupportedHint,
  };
}

function getInstalledKnownFonts(bundle: SelfIntroBundle, probe: FontProbe): string[] {
  return bundle.knownFontEntries
    .map((entry) =>
      entry.aliases
        .filter((name) => probe.isFontInstalled(name))
        .sort((a, b) => Number(isAsciiName(b)) - Number(isAsciiName(a)))[0],
    )
    .filter((item): item is string => Boolean(item));
}
