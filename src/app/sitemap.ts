import type { MetadataRoute } from 'next';
import {
  subscriptionAlternates, subscriptionComparisons, subscriptionHref, subscriptionLocales, subscriptionProducts,
} from '@/lib/ai-subscriptions';
import { MODELS_DATA, PRICING_TOPICS, getAllCompareStaticSlugs, getComparisonData } from '@/lib/models-data';
import { getAllHarnessSlugs } from '@/lib/harness-data';
import { Locale, SUPPORTED_LOCALES } from '@/i18n';
import { BASE_URL, buildAlternates, buildLocalizedCanonical } from '@/lib/seo-alternates';
import {
  getComparisonIndexableLocales,
  getModelIndexableLocales,
  catalogUpdatedAt,
  comparisonUpdatedAt,
  normalizedDataDate,
  priceUpdatedAt,
} from '@/lib/pricing-detail-seo';
import { TOKENBAR_LOCALES } from '@/lib/tokenbar-routes';
import { usageIndexLocales } from '@/lib/usage-seo';
import deals from '@/data/official_deals.json';
import harness from '@/data/harness_tools.json';

const core = [
  { path: '/', lastModified: catalogUpdatedAt },
  { path: '/deals/', lastModified: normalizedDataDate(deals.lastVerifiedDate) },
  { path: '/calculator/', lastModified: catalogUpdatedAt },
  { path: '/compare/', lastModified: comparisonUpdatedAt },
  { path: '/harness/', lastModified: normalizedDataDate(harness.lastUpdated) },
  { path: '/models/', lastModified: catalogUpdatedAt },
  { path: '/pricing/' },
  { path: '/developers/' },
  { path: '/contact/' },
];

function detailRoutes(
  path: string,
  locales: readonly Locale[],
  lastModified?: string
): MetadataRoute.Sitemap {
  if (locales.length === 0) return [];
  return locales.map(locale => ({
    url: buildLocalizedCanonical(path, locale),
    lastModified,
    alternates: { languages: buildAlternates(path, locale, locales).languages },
  }));
}

export default function sitemap(): MetadataRoute.Sitemap {
  const coreRoutes = SUPPORTED_LOCALES.flatMap(({ code }) => [
    ...core.map(entry => ({
      url: buildLocalizedCanonical(entry.path, code),
      lastModified: entry.lastModified,
    })),
    ...getAllHarnessSlugs().map(slug => ({
      url: buildLocalizedCanonical(`/harness/${slug}/`, code),
      lastModified: normalizedDataDate(harness.lastUpdated),
    })),
    ...PRICING_TOPICS.map(topic => ({
      url: buildLocalizedCanonical(`/pricing/${topic.slug}/`, code),
    })),
  ]);

  const comparisons = getAllCompareStaticSlugs().flatMap(slug => {
    const data = getComparisonData(slug);
    if (!data || slug !== data.canonicalSlug) return [];
    const locales = getComparisonIndexableLocales(slug);
    if (locales.length === 0) return [];
    return detailRoutes(
      `/compare/${slug}/`,
      locales,
      [priceUpdatedAt(data.modelA.modelId), priceUpdatedAt(data.modelB.modelId)].filter(Boolean).sort().at(-1)
    );
  });

  // /models/[model]/ strictly limited to allowlisted EN (140) & zh-CN (70).
  // /calculator/[model]/ pages are all noindex, follow and intentionally omitted from sitemap.
  const models = MODELS_DATA.flatMap(({ modelId }) => {
    const locales = getModelIndexableLocales(modelId);
    if (locales.length === 0) return [];
    return detailRoutes(`/models/${modelId}/`, locales, priceUpdatedAt(modelId));
  });

  const subscriptionPaths = [
    { path: '', date: latestSubscriptionDate(subscriptionProducts.map(product => product.id)) },
    ...subscriptionProducts.map(product => ({ path: `${product.id}/`, date: latestSubscriptionDate([product.id]) })),
    ...subscriptionComparisons.map(comparison => ({
      path: `compare/${comparison.slug}/`,
      date: latestSubscriptionDate(comparison.products),
    })),
  ];
  const subscriptionRoutes: MetadataRoute.Sitemap = subscriptionLocales.flatMap(locale =>
    subscriptionPaths.map(({ path, date }) => ({
      url: `${BASE_URL}${subscriptionHref(locale, path)}`,
      lastModified: date,
      alternates: { languages: subscriptionAlternates(path, locale).languages },
    }))
  );

  return [
    ...coreRoutes, ...comparisons, ...models, ...subscriptionRoutes,
    ...detailRoutes('/usage/', usageIndexLocales),
    ...detailRoutes('/tokenbar/', TOKENBAR_LOCALES),
    { url: buildLocalizedCanonical('/domestic-models/', 'zh-CN') },
  ];
}

function latestSubscriptionDate(ids: string[]) {
  return subscriptionProducts.filter(product => ids.includes(product.id))
    .flatMap(product => product.plans.flatMap(plan => normalizedDataDate(plan.verifiedAt) ?? []))
    .sort().at(-1);
}
