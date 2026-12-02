import type { Locale } from '@/i18n/types';
import { activePriceChange } from './effective-pricing.mjs';
import raw from '@/data/model_pricing_schema.json';
import compareAllowlist from '@/data/compare_index_allowlist.json';
import modelAllowlist from '@/data/model_index_allowlist.json';
import verdicts from '@/data/compare_verdicts.json';
import trending from '@/data/trending_comparisons.json';
import { buildAlternates, buildLocalizedCanonical, getOgLocale } from '@/lib/seo-alternates';

export const pricingDetailLocales = ['en', 'zh-CN'] as const;

const indexedPairsEn = new Set([
  ...(compareAllowlist.seed ?? []),
  ...(compareAllowlist.searchConsole ?? []),
]);
const indexedPairsZhCn = new Set(compareAllowlist.zhCN ?? []);
const indexedModelsEn = new Set(modelAllowlist.en ?? []);
const indexedModelsZhCn = new Set(modelAllowlist.zhCN ?? []);
const verdictPairs = new Set(verdicts.pairs);

export function allowComparison(canonicalSlug: string, locale: Locale = 'en'): boolean {
  if (locale === 'en') return indexedPairsEn.has(canonicalSlug);
  if (locale === 'zh-CN') return indexedPairsZhCn.has(canonicalSlug);
  return false;
}

export function getComparisonIndexableLocales(canonicalSlug: string): Locale[] {
  return pricingDetailLocales.filter((locale) => allowComparison(canonicalSlug, locale));
}

export function hasVerdict(canonicalSlug: string): boolean {
  return verdictPairs.has(canonicalSlug);
}

export function isIndexablePricingModel(modelId: string, locale: Locale = 'en'): boolean {
  if (!modelId || modelId.includes(':')) return false;
  if (locale === 'en') return indexedModelsEn.has(modelId);
  if (locale === 'zh-CN') return indexedModelsZhCn.has(modelId);
  return false;
}

export function allowModelIndex(modelId: string, locale: Locale = 'en'): boolean {
  return isIndexablePricingModel(modelId, locale);
}

export function getModelIndexableLocales(modelId: string): Locale[] {
  return pricingDetailLocales.filter((locale) => isIndexablePricingModel(modelId, locale));
}

export function decodePricingModelId(routeId: string): string {
  try {
    return decodeURIComponent(routeId);
  } catch {
    return routeId;
  }
}

export function pricingDetailSeo(
  path: string,
  locale: Locale,
  eligible: boolean | readonly Locale[] = true
) {
  const allowedLocales: Locale[] = Array.isArray(eligible)
    ? pricingDetailLocales.filter((candidate) => eligible.includes(candidate))
    : eligible
      ? [...pricingDetailLocales]
      : [];
  const index = allowedLocales.includes(locale);
  const ogAlternates = index
    ? allowedLocales.filter((candidate) => candidate !== locale).map(getOgLocale)
    : undefined;

  return {
    alternates:
      index && allowedLocales.length > 0
        ? buildAlternates(path, locale, allowedLocales)
        : { canonical: buildLocalizedCanonical(path, locale) },
    robots: { index, follow: true },
    alternateLocale: ogAlternates && ogAlternates.length > 0 ? ogAlternates : undefined,
  };
}

export function normalizedDataDate(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const date = value.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) ? date : undefined;
}

export const catalogUpdatedAt = normalizedDataDate(raw.lastUpdated);
export const comparisonUpdatedAt = normalizedDataDate(trending.lastUpdated) ?? catalogUpdatedAt;

const dates = new Map(
  (raw.models as Array<{ modelId: string; priceVerifiedAt?: string; verifiedDate?: string; lastUpdated?: string }>).map(model =>
    [model.modelId, normalizedDataDate(model.priceVerifiedAt ?? model.verifiedDate ?? model.lastUpdated) ?? catalogUpdatedAt])
);

export function priceVerifiedAt(modelId: string) {
  return dates.get(modelId);
}

export function comparisonVerifiedAt(a: string, b: string) {
  const left = priceVerifiedAt(a);
  const right = priceVerifiedAt(b);
  return left && right ? (left > right ? left : right) : left ?? right ?? catalogUpdatedAt;
}

const effectiveDates = new Map(raw.models.flatMap(model => {
  const change = activePriceChange(model, process.env.NEXT_PUBLIC_RATE_AS_OF ?? raw.lastUpdated);
  return change === null ? [] : [[model.modelId, new Date(change).toISOString().slice(0, 10)] as const];
}));

export function priceUpdatedAt(modelId: string) {
  const verified = priceVerifiedAt(modelId);
  const rate = effectiveDates.get(modelId);
  return rate && (!verified || rate > verified) ? rate : verified;
}
