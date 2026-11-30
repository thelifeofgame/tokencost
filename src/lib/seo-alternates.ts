import { Locale, SUPPORTED_LOCALES, DEFAULT_LOCALE, isValidLocale } from '@/i18n';
import { LIVE_MODEL_COUNT } from '@/lib/live-copy-helpers';

export const BASE_URL = 'https://tokencostsai.com';
export const DEFAULT_OG_IMAGE_URL = `${BASE_URL}/og-image.png`;

export const HTML_LANG_MAP: Record<Locale, string> = {
  en: 'en',
  'zh-CN': 'zh-Hans',
  'zh-TW': 'zh-Hant',
  ja: 'ja',
  ko: 'ko',
  es: 'es',
};

export function getHtmlLang(locale: Locale = DEFAULT_LOCALE): string {
  return HTML_LANG_MAP[locale] || 'en';
}

export const OG_LOCALE_MAP: Record<Locale, string> = {
  en: 'en_US',
  'zh-CN': 'zh_CN',
  'zh-TW': 'zh_TW',
  ja: 'ja_JP',
  ko: 'ko_KR',
  es: 'es_ES',
};

export function getOgLocale(locale: Locale = DEFAULT_LOCALE): string {
  return OG_LOCALE_MAP[locale] || 'en_US';
}

export function getAlternateOgLocales(currentLocale: Locale = DEFAULT_LOCALE): string[] {
  return SUPPORTED_LOCALES.filter((l) => l.code !== currentLocale).map((l) =>
    getOgLocale(l.code)
  );
}

export const DEFAULT_OG_IMAGES = [
  {
    url: DEFAULT_OG_IMAGE_URL,
    width: 1200,
    height: 630,
    alt: `TokenCosts AI (tokencostsai.com) — ${LIVE_MODEL_COUNT}+ LLM API Pricing, Cache & Smart Router`,
  },
];

export function resolveLocale(locale?: string): Locale {
  if (locale && isValidLocale(locale)) {
    return locale;
  }
  return DEFAULT_LOCALE;
}

/**
 * Normalizes a path without locale prefix so it always ends with `/`
 * (matching `trailingSlash: true` in next.config.mjs).
 */
export function buildLocalizedCanonical(
  pathWithoutLocale: string,
  locale: Locale = DEFAULT_LOCALE
): string {
  const clean = pathWithoutLocale.replace(/^\/+|\/+$/g, '');
  const suffix = clean ? `${clean}/` : '';
  return locale === DEFAULT_LOCALE
    ? `${BASE_URL}/${suffix}`
    : `${BASE_URL}/${locale}/${suffix}`;
}

/**
 * Builds Next.js Metadata `alternates` with self-referencing canonical
 * and hreflang map restricted strictly to indexable locales (plus x-default when default locale is included).
 */
export function buildAlternates(
  pathWithoutLocale: string,
  currentLocale: Locale = DEFAULT_LOCALE,
  locales: readonly Locale[] = SUPPORTED_LOCALES.map(locale => locale.code)
): {
  canonical: string;
  languages: Record<string, string>;
} {
  const languages: Record<string, string> = {};
  if (locales.includes(DEFAULT_LOCALE)) {
    languages['x-default'] = buildLocalizedCanonical(pathWithoutLocale, DEFAULT_LOCALE);
  } else if (locales.length > 0) {
    languages['x-default'] = buildLocalizedCanonical(pathWithoutLocale, locales[0]);
  }

  for (const locale of locales) {
    languages[locale] = buildLocalizedCanonical(pathWithoutLocale, locale);
  }

  return {
    canonical: buildLocalizedCanonical(pathWithoutLocale, currentLocale),
    languages,
  };
}
