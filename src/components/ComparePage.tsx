import PriceVerificationDate from "./PriceVerificationDate";
import {
  pricingDetailSeo,
  getComparisonIndexableLocales,
  comparisonVerifiedAt,
} from '@/lib/pricing-detail-seo';
import SubscribeBox from '@/components/SubscribeBox';
import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getComparisonData } from '@/lib/models-data';
import {
  analyzeCrossover,
  buildPairExecutiveBullets,
  buildPairSpecificFaqs,
  computeDiffOnlyRows,
  computeHybridRouterSavings,
  computeProductionScenarios,
} from '@/lib/compare-analytics';
import SchemaOrg from '@/components/seo/SchemaOrg';
import TrackedAffiliateLink from '@/components/TrackedAffiliateLink';
import {
  buildLocalizedCanonical,
  getOgLocale,
  DEFAULT_OG_IMAGES,
  DEFAULT_OG_IMAGE_URL,
} from '@/lib/seo-alternates';
import { BREADCRUMB_LABELS, getLocalizedCompareMeta } from '@/lib/detail-seo';
import { getLocalizedPath, getTranslation } from '@/i18n';
import { Locale } from '@/i18n/types';
import { formatPerMillionPrice } from '@/lib/utils';
import CompareDetailClient from '@/components/CompareDetailClient';
import {
  Scale,
  ChevronRight,
  ExternalLink,
  AlertTriangle,
  HelpCircle,
  GitFork,
  Calculator,
  Layers,
  Activity,
} from 'lucide-react';

function fmtUsdCompact(value: number): string {
  if (value >= 1000) {
    return `$${value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  }
  if (value >= 100) {
    return `$${value.toFixed(0)}`;
  }
  return `$${value.toFixed(2)}`;
}

export function buildCompareMetadata(slug: string, locale: Locale = 'en'): Metadata {
  const data = getComparisonData(slug);
  if (!data) {
    const { detail } = getTranslation(locale);
    const { alternates, robots } = pricingDetailSeo(`/compare/${slug}/`, locale, false);
    return {
      title: `${detail.unavailablePair} | TokenCosts AI`,
      description: detail.unavailablePairBody,
      alternates,
      robots,
    };
  }

  const { title, description, keywords } = getLocalizedCompareMeta(
    data.modelA,
    data.modelB,
    data.canonicalSlug,
    locale
  );
  const canonicalSlug = data.canonicalSlug;
  const indexableLocales =
    slug === canonicalSlug ? getComparisonIndexableLocales(canonicalSlug) : [];
  const { alternates, robots, alternateLocale } = pricingDetailSeo(
    `/compare/${canonicalSlug}/`,
    locale,
    indexableLocales
  );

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

export default function ComparePage({
  params,
  locale = 'en',
}: {
  params: { slug: string };
  locale?: Locale;
}) {
  const { detail } = getTranslation(locale);
  const isZh = locale === 'zh-CN' || locale === 'zh-TW';
  const data = getComparisonData(params.slug);

  if (!data) {
    return (
      <section className="mx-auto max-w-3xl space-y-4 px-4 py-16">
        <h1 className="text-2xl font-semibold">{detail.unavailablePair}</h1>
        <p>{detail.unavailablePairBody}</p>
        <Link className="text-indigo-700 underline dark:text-indigo-300" href={getLocalizedPath('/compare/', locale)}>
          {getTranslation(locale).nav.compare}
        </Link>
      </section>
    );
  }

  const { modelA, modelB, canonicalSlug } = data;
  const crossover = analyzeCrossover(modelA, modelB);
  const productionScenarios = computeProductionScenarios(modelA, modelB);
  const diffRows = computeDiffOnlyRows(modelA, modelB, locale);
  const routerPlan = computeHybridRouterSavings(modelA, modelB);
  const executiveBullets = buildPairExecutiveBullets(
    modelA,
    modelB,
    crossover,
    productionScenarios,
    locale
  );
  const faqs = buildPairSpecificFaqs(
    modelA,
    modelB,
    crossover,
    productionScenarios,
    routerPlan,
    locale
  );

  const canonicalUrl = buildLocalizedCanonical(`/compare/${canonicalSlug}/`, locale);
  const { title: localizedTitle, description: localizedDescription } = getLocalizedCompareMeta(
    modelA,
    modelB,
    canonicalSlug,
    locale
  );
  const bc = BREADCRUMB_LABELS[locale];
  const breadcrumbs = [
    { name: bc.home, url: buildLocalizedCanonical('/', locale) },
    { name: bc.compare, url: buildLocalizedCanonical('/compare/', locale) },
    { name: `${modelA.modelName} vs ${modelB.modelName}`, url: canonicalUrl },
  ];

  const cheaperBaseline = crossover.cheaperUncachedModelId === modelA.modelId ? modelA : modelB;
  const cheaperLowOut = crossover.cheaperAtLowOutputModelId === modelA.modelId ? modelA : modelB;
  const cheaperHighOut = crossover.cheaperAtHighOutputModelId === modelA.modelId ? modelA : modelB;
  const cheaperFullCache = crossover.cheaperFullCacheModelId === modelA.modelId ? modelA : modelB;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <SchemaOrg
        type="compare"
        name={localizedTitle}
        description={localizedDescription}
        url={canonicalUrl}
        inLanguage={locale}
        faqs={faqs}
        breadcrumbs={breadcrumbs}
      />

      {/* Breadcrumb */}
      <nav aria-label={detail.breadcrumb} className="flex items-center space-x-2 text-xs text-zinc-500 dark:text-zinc-400">
        <Link href={getLocalizedPath('/', locale)} className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors">
          {bc.home}
        </Link>
        <ChevronRight className="h-3 w-3 text-zinc-400 dark:text-zinc-600" />
        <Link href={getLocalizedPath('/compare/', locale)} className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors">
          {bc.compare}
        </Link>
        <ChevronRight className="h-3 w-3 text-zinc-400 dark:text-zinc-600" />
        <span className="text-zinc-800 dark:text-zinc-200 font-medium truncate">
          {modelA.modelName} vs {modelB.modelName}
        </span>
      </nav>

      {/* Hero Header */}
      <header className="relative text-center max-w-4xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-xs font-semibold text-indigo-700 dark:text-indigo-400">
          <Scale className="h-3.5 w-3.5" />
          <span>{modelA.providerOrg} vs {modelB.providerOrg}</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100 sm:leading-tight">
          {modelA.modelName}{' '}
          <span className="text-zinc-400 dark:text-zinc-500 font-sans font-light">vs</span>{' '}
          {modelB.modelName}
        </h1>

        <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto leading-relaxed font-mono">
          {modelA.modelId} ({formatPerMillionPrice(modelA.inputPerM)}/{formatPerMillionPrice(modelA.outputPerM)}) vs{' '}
          {modelB.modelId} ({formatPerMillionPrice(modelB.inputPerM)}/{formatPerMillionPrice(modelB.outputPerM)})
        </p>

        <PriceVerificationDate date={comparisonVerifiedAt(modelA.modelId, modelB.modelId)} locale={locale} />
      </header>

      {/* Migration Alert Banner when applicable */}
      {(modelA.modelId === 'gemini-4-carbon' ||
        modelB.modelId === 'gemini-4-carbon' ||
        modelA.modelId === 'gemini-4-argon' ||
        modelB.modelId === 'gemini-4-argon' ||
        modelA.modelId === 'o3-mini' ||
        modelB.modelId === 'o3-mini') && (
        <div className="rounded-2xl border border-rose-500/35 bg-rose-50 dark:bg-rose-950/35 px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-rose-900 dark:text-rose-200">
            <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5 sm:mt-0" />
            <span>{detail.migrationNote}</span>
          </div>
          <Link
            href={getLocalizedPath('/pricing/gemini-4-carbon-dec-1-migration-guide/', locale)}
            className="min-h-[38px] shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors"
          >
            <span>{detail.migration}</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* SSR Block 1: Verdict & Exact Mathematical Break-Even */}
      <section className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-zinc-900/60 p-6 sm:p-7 backdrop-blur-md shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200/80 dark:border-zinc-800 pb-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              {isZh
                ? `${modelA.modelName} vs ${modelB.modelName} 盈亏平衡与数学结论`
                : `Verdict & Break-Even Math: ${modelA.modelName} vs ${modelB.modelName}`}
            </h2>
          </div>
          <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-lg">
            {crossover.isRateParity
              ? isZh
                ? '同价位对齐 (0% 差价)'
                : 'Base Rate Parity (0% delta)'
              : `${cheaperBaseline.modelName} -${crossover.deltaPercent}%`}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {/* Card 1: Output/Input Crossover or Dominance */}
          <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
              {isZh ? '输出/输入比交叉阈值 r*' : 'Output / Input Crossover (r*)'}
            </span>
            {crossover.isRateParity ? (
              <>
                <p className="text-lg font-extrabold text-indigo-700 dark:text-indigo-300">
                  {isZh ? '基础单价完全持平' : 'Identical Base Rates'}
                </p>
                <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {isZh
                    ? `${modelA.modelName} 与 ${modelB.modelName} 均为 ${formatPerMillionPrice(modelA.inputPerM)}/${formatPerMillionPrice(modelA.outputPerM)}，成本差异取决于缓存写入费与上下文档位。`
                    : `${modelA.modelName} and ${modelB.modelName} both bill ${formatPerMillionPrice(modelA.inputPerM)}/${formatPerMillionPrice(modelA.outputPerM)}; spend separates on cache write fees & context tiers.`}
                </p>
              </>
            ) : crossover.outputToInputCrossoverRatio !== null ? (
              <>
                <p className="text-xl font-extrabold font-mono text-indigo-700 dark:text-indigo-300">
                  {crossover.outputToInputCrossoverRatio}:1
                </p>
                <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {isZh
                    ? `输出/输入 < ${crossover.outputToInputCrossoverRatio}:1 选 ${cheaperLowOut.modelName}；> ${crossover.outputToInputCrossoverRatio}:1 选 ${cheaperHighOut.modelName}。`
                    : `Below ${crossover.outputToInputCrossoverRatio}:1 output-to-input favors ${cheaperLowOut.modelName}; above favors ${cheaperHighOut.modelName}.`}
                </p>
              </>
            ) : (
              <>
                <p className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
                  {cheaperBaseline.modelName}
                </p>
                <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {isZh
                    ? `无交叉反转点：${cheaperBaseline.modelName} 在输入与输出双侧均更低，任意 Token 比例均占优。`
                    : `No crossover: ${cheaperBaseline.modelName} leads on both input and output rates across every token ratio.`}
                </p>
              </>
            )}
          </div>

          {/* Card 2: Cache Hit-Rate Crossover */}
          <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
              {isZh ? '缓存命中率交叉点 h*' : 'Cache Hit-Rate Crossover (h*)'}
            </span>
            {crossover.inputCacheCrossoverHitRate !== null ? (
              <>
                <p className="text-xl font-extrabold font-mono text-emerald-700 dark:text-emerald-300">
                  {(crossover.inputCacheCrossoverHitRate * 100).toFixed(1)}%
                </p>
                <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {isZh
                    ? `输入缓存命中达 ${(crossover.inputCacheCrossoverHitRate * 100).toFixed(1)}% 时成本反转，满命中更省方为 ${cheaperFullCache.modelName}。`
                    : `Input spend flips at ${(crossover.inputCacheCrossoverHitRate * 100).toFixed(1)}% hit rate; at 100% cache hit, ${cheaperFullCache.modelName} wins.`}
                </p>
              </>
            ) : (
              <>
                <p className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100 font-mono">
                  {formatPerMillionPrice(modelA.cachedInputPerM)} vs {formatPerMillionPrice(modelB.cachedInputPerM)}
                </p>
                <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {isZh
                    ? `高缓存场景下 ${cheaperFullCache.modelName} 保持领先（${modelA.cacheDiscountPercent}% vs ${modelB.cacheDiscountPercent}% 缓存折扣）。`
                    : `${cheaperFullCache.modelName} stays cheaper through 100% cache hits (${modelA.cacheDiscountPercent}% vs ${modelB.cacheDiscountPercent}% discount).`}
                </p>
              </>
            )}
          </div>

          {/* Card 3: $/1M Request Baseline Delta */}
          <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
              {isZh ? '每百万次请求成本差 (1k+500)' : 'Cost Delta per 1M Calls (1k+500)'}
            </span>
            <p className="text-xl font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
              {fmtUsdCompact(crossover.deltaUsdPer1MReq)}
            </p>
            <p className="text-zinc-600 dark:text-zinc-400 font-mono">
              {modelA.modelId}: {fmtUsdCompact(crossover.usdPer1MReqA)} vs {modelB.modelId}: {fmtUsdCompact(crossover.usdPer1MReqB)}
            </p>
          </div>
        </div>

        {/* Pair-specific computed takeaways (interleaving both models & numbers) */}
        <ul className="space-y-2 rounded-xl border border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-50/50 dark:bg-zinc-950/40 p-4 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed list-disc pl-8">
          {executiveBullets.map((line, idx) => (
            <li key={idx}>{line}</li>
          ))}
        </ul>

        {/* Model Quick Links & Direct Provider Access */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {[
            { model: modelA, placement: 'compare_card_a_cta' as const },
            { model: modelB, placement: 'compare_card_b_cta' as const },
          ].map(({ model, placement }) => (
            <div
              key={model.modelId}
              className="rounded-xl border border-zinc-200/70 dark:border-zinc-800/70 p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{model.modelName}</span>
                  <span className="text-[11px] font-mono text-zinc-500">{model.modelId}</span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 font-mono">
                  {formatPerMillionPrice(model.inputPerM)} in / {formatPerMillionPrice(model.outputPerM)} out ·{' '}
                  {formatPerMillionPrice(model.cachedInputPerM)} cached (-{model.cacheDiscountPercent}%) ·{' '}
                  {(model.contextWindow / 1000).toLocaleString()}k ctx
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-800/60">
                <Link
                  href={getLocalizedPath(`/models/${model.modelId}/`, locale)}
                  prefetch={false}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  {detail.specs}
                </Link>
                {model.affiliateUrl && (
                  <TrackedAffiliateLink
                    href={model.affiliateUrl}
                    modelId={model.modelId}
                    pageType="compare_detail"
                    locale={locale}
                    placement={placement}
                    compareSlug={canonicalSlug}
                    provider="openrouter"
                    includeRef={true}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
                  >
                    <span>{detail.connect}</span>
                    <ExternalLink className="h-3 w-3" />
                  </TrackedAffiliateLink>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SSR Block 2: 3 Fixed Production Scenarios at 1M & 10M Calls/Mo */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            {isZh
              ? `${modelA.modelName} vs ${modelB.modelName} 百万/千万级月账单实测`
              : `${modelA.modelName} vs ${modelB.modelName} at 1M & 10M Calls/Mo`}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {productionScenarios.map((sc) => (
            <div
              key={sc.id}
              className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-zinc-900/60 p-5 backdrop-blur-md shadow-sm flex flex-col justify-between space-y-4"
            >
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  {isZh ? sc.nameZh : sc.nameEn}
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {isZh ? sc.workloadZh : sc.workloadEn}
                </p>
              </div>

              <div className="space-y-2 rounded-xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800 p-3 font-mono text-xs">
                <div className="flex justify-between text-[11px] text-zinc-500 font-sans border-b border-zinc-200/60 dark:border-zinc-800/60 pb-1">
                  <span>{isZh ? '月度规模' : 'Volume'}</span>
                  <span>1M / 10M</span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="font-sans text-zinc-600 dark:text-zinc-400 truncate">{modelA.modelName}</span>
                  <span className="font-bold text-zinc-900 dark:text-zinc-100 shrink-0">
                    {fmtUsdCompact(sc.cost1MA)} / {fmtUsdCompact(sc.cost10MA)}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="font-sans text-zinc-600 dark:text-zinc-400 truncate">{modelB.modelName}</span>
                  <span className="font-bold text-zinc-900 dark:text-zinc-100 shrink-0">
                    {fmtUsdCompact(sc.cost1MB)} / {fmtUsdCompact(sc.cost10MB)}
                  </span>
                </div>
                <div className="pt-2 border-t border-zinc-200/80 dark:border-zinc-800 flex justify-between items-center text-emerald-700 dark:text-emerald-400 font-bold">
                  <span className="font-sans">{sc.winnerModelName}</span>
                  <span>
                    -{fmtUsdCompact(sc.delta1M)} (-{sc.savingsPercent}%)
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SSR Block 3: Diff-Only Specification & Pricing Matrix */}
      <section className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-zinc-900/60 p-6 backdrop-blur-md shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            {isZh
              ? `仅看差异项：${modelA.modelName} vs ${modelB.modelName} 核心参数差`
              : `Diff-Only Comparison Matrix (${diffRows.length} Differing Dimensions)`}
          </h2>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
            {isZh ? `已隐藏完全相同的参数` : `Identical specs omitted`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border border-zinc-200/80 dark:border-zinc-800 rounded-xl overflow-hidden">
            <thead className="bg-zinc-100/80 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 uppercase text-[10px] tracking-wider border-b border-zinc-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3">{isZh ? '差异维度' : 'Dimension'}</th>
                <th className="p-3">{modelA.modelName}</th>
                <th className="p-3">{modelB.modelName}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/60 font-mono">
              {diffRows.map((row) => (
                <tr key={row.key} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30">
                  <td className="p-3 font-sans font-semibold text-zinc-700 dark:text-zinc-300">
                    {isZh ? row.labelZh : row.labelEn}
                  </td>
                  <td
                    className={`p-3 ${
                      row.winner === 'a'
                        ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                        : 'text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {row.valA}
                  </td>
                  <td
                    className={`p-3 ${
                      row.winner === 'b'
                        ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                        : 'text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {row.valB}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SSR Block 4: 80/20 Hybrid Router Savings + Parameterized Calculator CTA */}
      <section className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-50/80 via-white to-emerald-50/60 dark:from-indigo-950/35 dark:via-zinc-900/70 dark:to-emerald-950/25 p-6 sm:p-7 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
              <GitFork className="h-4 w-4" />
              <span>{isZh ? '80/20 混合路由节流测算' : '80/20 Hybrid Router Savings'}</span>
            </div>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
              {routerPlan.monthlySavingsUsd > 0
                ? isZh
                  ? `将 80% 流量路由至 ${routerPlan.economyModelName}，年省 ${fmtUsdCompact(routerPlan.annualSavingsUsd)} (-${routerPlan.savingsPercent}%)`
                  : `Route 80% Traffic to ${routerPlan.economyModelName}: Save ${fmtUsdCompact(routerPlan.annualSavingsUsd)}/yr (-${routerPlan.savingsPercent}%)`
                : isZh
                  ? `${modelA.modelName} 与 ${modelB.modelName} 同价位路由测算`
                  : `Router Simulation: ${modelA.modelName} & ${modelB.modelName}`}
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 font-mono">
              {isZh
                ? `基准：1M 请求/月 · 4k 输入 + 500 输出 · 50% 缓存命中 — 100% ${routerPlan.flagshipModelName}: ${fmtUsdCompact(routerPlan.allFlagshipMonthlyUsd)}/月 → 80/20 混合: ${fmtUsdCompact(routerPlan.hybrid8020MonthlyUsd)}/月`
                : `Baseline 1M calls/mo (4k in / 500 out / 50% cache): 100% ${routerPlan.flagshipModelName} = ${fmtUsdCompact(routerPlan.allFlagshipMonthlyUsd)}/mo -> 80/20 hybrid = ${fmtUsdCompact(routerPlan.hybrid8020MonthlyUsd)}/mo`}
            </p>
          </div>

          <Link
            href={getLocalizedPath(routerPlan.calculatorQueryPath, locale)}
            prefetch={false}
            className="min-h-[42px] shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-colors whitespace-nowrap"
          >
            <Calculator className="h-4 w-4" />
            <span>{isZh ? '在算费器中打开此参数配置' : 'Open Pre-Filled Cost Simulator'}</span>
          </Link>
        </div>
      </section>

      {/* Interactive Live Workload Simulator Client Component */}
      <section aria-label={getTranslation(locale).compare.interactiveEngine}>
        <CompareDetailClient modelA={modelA} modelB={modelB} />
      </section>

      {/* Pair-Specific Pre-Indexed FAQ */}
      <section className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-zinc-900/60 p-6 sm:p-7 backdrop-blur-md shadow-sm space-y-5" aria-label={detail.faq}>
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            {detail.faq} · {modelA.modelName} vs {modelB.modelName}
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 space-y-1.5"
            >
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-200">{faq.question}</h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <SubscribeBox key={params.slug} placement="compare" models={[modelA, modelB].map(model => ({ id: model.modelId, name: model.modelName }))} />
    </div>
  );
}
