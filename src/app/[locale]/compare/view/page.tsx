import { SUPPORTED_LOCALES, getTranslation } from '@/i18n';
import { buildLocalizedCanonical, resolveLocale } from '@/lib/seo-alternates';
import CompareFallbackClient from '@/components/CompareFallbackClient';

export function generateStaticParams() {
  return SUPPORTED_LOCALES.filter(({ code }) => code !== 'en').map(({ code }) => ({ locale: code }));
}

export function generateMetadata({ params }: { params: { locale: string } }) {
  const locale = resolveLocale(params.locale);
  return {
    title: getTranslation(locale).nav.compare,
    robots: { index: false, follow: false },
    alternates: { canonical: buildLocalizedCanonical('/compare/', locale) },
  };
}

export default function LocalizedCompareFallbackPage() {
  return <CompareFallbackClient />;
}
