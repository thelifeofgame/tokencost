import { pricingDetailSeo, priceVerifiedAt, decodePricingModelId } from '@/lib/pricing-detail-seo';
import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { MODELS_DATA } from '@/lib/models-data';
import ModelCachingCalculatorClient from '@/components/ModelCachingCalculatorClient';
import SchemaOrg from '@/components/seo/SchemaOrg';
import {
  buildLocalizedCanonical,
  getOgLocale,
  DEFAULT_OG_IMAGES,
  DEFAULT_OG_IMAGE_URL,
} from '@/lib/seo-alternates';
import { BREADCRUMB_LABELS, getLocalizedCalculatorMeta } from '@/lib/detail-seo';
import { Locale } from '@/i18n/types';

export function buildCalculatorMetadata(modelId: string, locale: Locale = 'en'): Metadata {
  const model = MODELS_DATA.find((m) => m.modelId === decodePricingModelId(modelId));
  if (!model) {
    return {
      title: 'Calculator Not Found | TokenCosts AI',
      description: 'The requested model prompt caching calculator does not exist.',
    };
  }

  const { title, description, keywords } = getLocalizedCalculatorMeta(model, locale);
  // All /calculator/[model]/ pages are non-indexed utility pages (noindex, follow, 0 hreflang).
  const { alternates, robots, alternateLocale } = pricingDetailSeo(`/calculator/${model.modelId}/`, locale, false);

  return {
    title,
    description,
    keywords,
    alternates,
    robots,
    openGraph: {
      title,
      description,
      type: 'article',
      locale: getOgLocale(locale),
      alternateLocale,
      url: alternates.canonical,
      siteName: 'TokenCosts AI',
      images: DEFAULT_OG_IMAGES,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [DEFAULT_OG_IMAGE_URL],
    },
  };
}

export default function ModelCachingCalculatorPage({
  params,
  locale = 'en',
}: {
  params: { model: string };
  locale?: Locale;
}) {
  const model = MODELS_DATA.find((m) => m.modelId === decodePricingModelId(params.model));

  if (!model) {
    return notFound();
  }

  const canonicalUrl = buildLocalizedCanonical(`/calculator/${model.modelId}/`, locale);
  const { title: localizedTitle, description: localizedDescription } = getLocalizedCalculatorMeta(
    model,
    locale
  );
  const bc = BREADCRUMB_LABELS[locale];
  const breadcrumbs = [
    { name: bc.home, url: buildLocalizedCanonical('/', locale) },
    { name: bc.calculators, url: buildLocalizedCanonical('/calculator/', locale) },
    { name: model.modelName, url: canonicalUrl },
  ];

  return (
    <>
      <SchemaOrg
        type="software"
        name={localizedTitle}
        description={localizedDescription}
        url={canonicalUrl}
        inLanguage={locale}
        breadcrumbs={breadcrumbs}
      />
      <ModelCachingCalculatorClient model={model} verifiedAt={priceVerifiedAt(model.modelId)} />
    </>
  );
}
