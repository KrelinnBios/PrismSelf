import {
  DEFAULT_THEME_COLOR,
  GITHUB_REPO_URL,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_URL,
  OG_IMAGE_WIDTH,
  SITE_ALT_NAME,
  SITE_NAME,
  SITE_ORG_DESCRIPTION,
  SITE_URL,
} from '@/config/site';
import { localizeText } from '@/i18n/opencc';
import { canonicalUrl, getAlternateUrls } from '@/i18n/paths';
import type { Locale } from '@/i18n/types';

export type StructuredDataType =
  | 'Home'
  | 'Article'
  | 'DefinedTermSet'
  | 'WebApplication'
  | 'WebPage';

export interface PageSeoInput {
  path: string;
  title: string;
  isHome?: boolean;
  description: string;
  locale: Locale;
  themeColor?: string;
  noindex?: boolean;
  structuredDataType?: StructuredDataType;
  headline?: string;
}

export interface ResolvedSeo {
  fullTitle: string;
  rawName: string;
  description: string;
  canonical: string;
  ogLocale: string;
  ogImage: string;
  ogImageWidth: number;
  ogImageHeight: number;
  themeColor: string;
  robots: string | null;
  alternates: {
    zhHans: string;
    zhHant: string;
    xDefault: string;
  } | null;
  jsonLd: string | null;
}

export function resolvePageSeo(input: PageSeoInput): ResolvedSeo {
  const locale = input.locale;
  const localizedName = localizeText(input.title, locale);
  const localizedDesc = localizeText(input.description, locale);
  const fullTitle = input.isHome
    ? localizeText('PrismSelf - 性别·心理·人际', locale)
    : localizedName.startsWith('PrismSelf - ')
      ? localizedName
      : `PrismSelf - ${localizedName}`;
  const canonical = canonicalUrl(input.path, locale);
  const alternates = input.noindex ? null : getAlternateUrls(input.path);
  const ogLocale = locale === 'zh-Hant' ? 'zh_TW' : 'zh_CN';

  let jsonLdObj: Record<string, unknown> | null = null;
  const orgDesc = localizeText(SITE_ORG_DESCRIPTION, locale);
  const altCn = localizeText('PrismSelf 中文知识库', locale);
  const headline = localizeText(input.headline || input.title, locale);

  if (input.structuredDataType === 'Home') {
    jsonLdObj = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': `${SITE_URL}/#organization`,
          name: SITE_NAME,
          alternateName: [SITE_ALT_NAME, altCn],
          url: `${SITE_URL}/`,
          description: orgDesc,
          logo: {
            '@type': 'ImageObject',
            '@id': `${SITE_URL}/#logo`,
            url: `${SITE_URL}/icon/logo.svg`,
            contentUrl: `${SITE_URL}/icon/logo.svg`,
            width: 512,
            height: 512,
            caption: SITE_NAME,
          },
          sameAs: [GITHUB_REPO_URL],
        },
        {
          '@type': 'WebSite',
          '@id': `${SITE_URL}/#website`,
          url: `${SITE_URL}/`,
          name: SITE_NAME,
          alternateName: [SITE_ALT_NAME, altCn],
          description: localizedDesc,
          inLanguage: locale,
          publisher: { '@id': `${SITE_URL}/#organization` },
        },
      ],
    };
  } else if (input.structuredDataType === 'Article') {
    jsonLdObj = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      url: canonical,
      name: headline,
      description: localizedDesc,
      inLanguage: locale,
      publisher: { '@id': `${SITE_URL}/#organization` },
      headline,
      author: { '@id': `${SITE_URL}/#organization` },
    };
  } else if (input.structuredDataType === 'DefinedTermSet') {
    jsonLdObj = {
      '@context': 'https://schema.org',
      '@type': 'DefinedTermSet',
      url: canonical,
      name: headline,
      description: localizedDesc,
      inLanguage: locale,
      publisher: { '@id': `${SITE_URL}/#organization` },
    };
  } else if (input.structuredDataType === 'WebApplication') {
    jsonLdObj = {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      url: canonical,
      name: headline,
      description: localizedDesc,
      inLanguage: locale,
      publisher: { '@id': `${SITE_URL}/#organization` },
      applicationCategory: 'WebApplication',
      browserRequirements: 'Requires JavaScript. Requires HTML5.',
      operatingSystem: 'Any',
    };
  }

  return {
    fullTitle,
    rawName: headline,
    description: localizedDesc,
    canonical,
    ogLocale,
    ogImage: OG_IMAGE_URL,
    ogImageWidth: OG_IMAGE_WIDTH,
    ogImageHeight: OG_IMAGE_HEIGHT,
    themeColor: input.themeColor || DEFAULT_THEME_COLOR,
    robots: input.noindex ? 'noindex, follow' : null,
    alternates,
    jsonLd: jsonLdObj ? JSON.stringify(jsonLdObj) : null,
  };
}
