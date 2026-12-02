import type { Metadata } from 'next';
import { getTranslation, type Locale } from '@/i18n';
import { buildAlternates, buildLocalizedCanonical } from './seo-alternates';

export const usageIndexLocales: readonly Locale[] = ['en', 'zh-CN'];

export function usageMetadata(locale: Locale): Metadata {
  const { usage } = getTranslation(locale);
  const index = usageIndexLocales.includes(locale);
  return {
    title: usage.title,
    description: usage.description,
    alternates: index
      ? buildAlternates('/usage/', locale, usageIndexLocales)
      : { canonical: buildLocalizedCanonical('/usage/', 'en') },
    robots: { index, follow: true },
  };
}
