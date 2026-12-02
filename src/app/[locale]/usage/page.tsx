import type { Metadata } from 'next';
import UsageBill from '@/components/UsageBill';
import { usageMetadata } from '@/lib/usage-seo';
import { SUPPORTED_LOCALES } from '@/i18n';
import { resolveLocale } from '@/lib/seo-alternates';

export function generateStaticParams() {
  return SUPPORTED_LOCALES.filter(({ code }) => code !== 'en').map(({ code }) => ({ locale: code }));
}

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  return usageMetadata(resolveLocale(params.locale));
}

export default function LocalizedUsagePage() {
  return <UsageBill />;
}
