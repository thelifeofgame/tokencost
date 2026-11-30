import { Locale, LocaleConfig, TranslationDictionary } from './types';
import { en } from './locales/en';
import { zhCN } from './locales/zh-CN';
import { zhTW } from './locales/zh-TW';
import { ja } from './locales/ja';
import { ko } from './locales/ko';
import { es } from './locales/es';
import {
  buildNormalizedLocalizedPath,
  extractLocaleFromNormalizedPath,
  splitPathAndSuffix,
} from '@/lib/path-normalization';

export * from './types';

export const DEFAULT_LOCALE: Locale = 'en';

export const SUPPORTED_LOCALES: LocaleConfig[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    flag: '🇺🇸',
    shortLabel: 'EN',
    dateFormat: 'en-US',
    numberFormatLocale: 'en-US',
  },
  {
    code: 'zh-CN',
    name: 'Simplified Chinese',
    nativeName: '简体中文',
    flag: '🇨🇳',
    shortLabel: '简中',
    dateFormat: 'zh-CN',
    numberFormatLocale: 'zh-CN',
  },
  {
    code: 'zh-TW',
    name: 'Traditional Chinese',
    nativeName: '繁體中文',
    flag: '🇹🇼',
    shortLabel: '繁中',
    dateFormat: 'zh-TW',
    numberFormatLocale: 'zh-TW',
  },
  {
    code: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    flag: '🇯🇵',
    shortLabel: '日',
    dateFormat: 'ja-JP',
    numberFormatLocale: 'ja-JP',
  },
  {
    code: 'ko',
    name: 'Korean',
    nativeName: '한국어',
    flag: '🇰🇷',
    shortLabel: '한',
    dateFormat: 'ko-KR',
    numberFormatLocale: 'ko-KR',
  },
  {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    flag: '🇪🇸',
    shortLabel: 'ES',
    dateFormat: 'es-ES',
    numberFormatLocale: 'es-ES',
  },
];

export const translations: Record<Locale, TranslationDictionary> = {
  en,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  ja,
  ko,
  es,
};

export function getTranslation(locale: Locale): TranslationDictionary {
  return translations[locale] || translations[DEFAULT_LOCALE];
}

export function formatModelCount(template: string, count: number): string {
  return template.replace(/\{count\}/g, String(count));
}

export function isValidLocale(locale: string): locale is Locale {
  return SUPPORTED_LOCALES.some((l) => l.code === locale);
}

/**
 * Extracts the locale from a given pathname or URL, e.g.:
 * 'https://tokencostsai.com/zh-CN/compare/' => { locale: 'zh-CN', pathnameWithoutLocale: '/compare/' }
 * '/zh-CN/models/glm-4.7' => { locale: 'zh-CN', pathnameWithoutLocale: '/models/glm-4.7/' }
 * '/compare/' => { locale: 'en', pathnameWithoutLocale: '/compare/' }
 */
export function extractLocaleFromPath(pathname: string): {
  locale: Locale;
  pathnameWithoutLocale: string;
} {
  return extractLocaleFromNormalizedPath(pathname);
}

/**
 * Builds a localized path, guaranteeing trailing slash for all page routes
 * (even dotted/colon slugs like /models/glm-4.7/ or /models/gemma-4-26b-a4b-it:free/)
 * before ?query or #hash, while preserving static asset filenames cleanly.
 */
export function getLocalizedPath(path: string, locale: Locale): string {
  return buildNormalizedLocalizedPath(path, locale);
}

/**
 * Generates canonical and alternate hreflang URLs for SEO.
 */
export function generateHreflangTags(canonicalPath: string) {
  const baseUrl = 'https://tokencostsai.com';
  const { pathnameWithoutLocale } = extractLocaleFromPath(canonicalPath);
  const { rawPath } = splitPathAndSuffix(pathnameWithoutLocale);
  const cleanPath = rawPath.replace(/^\/+|\/+$/g, '');
  const suffix = cleanPath ? `${cleanPath}/` : '';

  const alternates: { hrefLang: string; href: string }[] = [];

  alternates.push({
    hrefLang: 'x-default',
    href: `${baseUrl}/${suffix}`,
  });

  for (const loc of SUPPORTED_LOCALES) {
    if (loc.code === DEFAULT_LOCALE) {
      alternates.push({
        hrefLang: loc.code,
        href: `${baseUrl}/${suffix}`,
      });
    } else {
      alternates.push({
        hrefLang: loc.code,
        href: `${baseUrl}/${loc.code}/${suffix}`,
      });
    }
  }

  return alternates;
}
