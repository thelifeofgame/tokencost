'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, Network, Sparkles } from 'lucide-react';
import type { ModelCostBreakdown, ModelPricingRule, RouterRecommendation } from '@/types/pricing';
import { useI18n } from '@/i18n/I18nProvider';
import { getCarbonMigrationCountdown } from '@/lib/live-copy-helpers';
import { compareHref } from '@/lib/models-data';
import { scenarioHref, type Scenario } from '@/lib/scenarios';
import { formatCurrency } from '@/lib/utils';

interface SimpleComparisonPreviewProps {
  breakdowns: ModelCostBreakdown[];
  routerRecs: RouterRecommendation[];
  baselineModel: ModelPricingRule;
  baselineCost: number;
  scenario: Scenario;
  scenarioActive: boolean;
  onExpandAdvanced: () => void;
  className?: string;
}

const DOMESTIC_PATTERN = /deepseek|qwen|glm|kimi|minimax/i;

export default function SimpleComparisonPreview({
  breakdowns,
  routerRecs,
  baselineModel,
  baselineCost,
  scenario,
  scenarioActive,
  onExpandAdvanced,
  className,
}: SimpleComparisonPreviewProps) {
  const { t, locale, getLocalizedPath } = useI18n();
  const isZh = locale === 'zh-CN' || locale === 'zh-TW';

  const topThree = useMemo(() => {
    const { inputTokens, outputTokens } = scenario.params;
    const fits = breakdowns.filter(({ model }) =>
      model.modelId !== baselineModel.modelId && model.status !== 'deprecated' &&
      model.contextWindow >= inputTokens + outputTokens && model.maxOutputTokens >= outputTokens);
    const paid = fits.filter(item => item.monthlyNetCost > 0);
    return (paid.length >= 3 ? paid : fits).slice(0, 3);
  }, [breakdowns, baselineModel.modelId, scenario.params]);

  const hasDomesticMatch = useMemo(
    () =>
      topThree.some(
        (item) =>
          DOMESTIC_PATTERN.test(item.model.modelId) ||
          DOMESTIC_PATTERN.test(item.model.providerOrg) ||
          DOMESTIC_PATTERN.test(item.model.modelName)
      ),
    [topThree]
  );

  const bestRouterRec = useMemo(() => {
    return routerRecs.reduce<RouterRecommendation | null>((best, rec) => {
      if (!best || rec.savingsVsBaseline > best.savingsVsBaseline) return rec;
      return best;
    }, null);
  }, [routerRecs]);

  const isCarbonOrArgon =
    baselineModel.modelId === 'gemini-4-carbon' || baselineModel.modelId === 'gemini-4-argon';
  const { daysLeft, isHikeActive, shortTagEn } = getCarbonMigrationCountdown();

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border border-zinc-200/90 dark:border-zinc-800/80 bg-white/90 dark:bg-zinc-900/60 p-4 sm:p-5 backdrop-blur-md shadow-sm shadow-zinc-950/[0.04] dark:shadow-xl flex flex-col justify-between gap-4 ${className ?? ''}`}
    >
      {/* Top 1px sheen */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/35 dark:via-indigo-400/25 to-transparent" />

      {/* 1. Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-semibold tracking-tight uppercase text-zinc-900 dark:text-zinc-100 truncate">
              {t.scenarios.previewTitle}
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400 line-clamp-1">
            {t.scenarios.previewSubtitle.replace('{model}', baselineModel.modelName)}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 text-[10px] font-mono font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
          {t.scenarios.topThreeBadge}
        </span>
      </div>

      {/* 2. Top 3 Lowest Cost Models */}
      <div className="space-y-2">
        {topThree.map((item, idx) => {
          const isCheapest = idx === 0;
          const path = compareHref(baselineModel.modelId, item.model.modelId);
          const localized = getLocalizedPath(path);
          const href = scenarioActive || path.startsWith('/compare/view/') ? scenarioHref(localized, scenario) : localized;
          const savePct =
            baselineCost > 0
              ? Math.round(((baselineCost - item.monthlyNetCost) / baselineCost) * 100)
              : 0;
          return (
            <div
              key={item.model.modelId}
              className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                isCheapest
                  ? 'border-emerald-200/90 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/[0.08]'
                  : 'border-zinc-200/80 bg-zinc-50/75 dark:border-zinc-800/80 dark:bg-zinc-950/50'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-mono font-bold ${
                    isCheapest
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950'
                      : 'bg-zinc-200/80 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  #{idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {path === '/compare/' ? item.model.modelName : (
                      <Link href={href} prefetch={false} className="underline decoration-indigo-400/60 underline-offset-2 hover:text-indigo-700 dark:hover:text-indigo-300"
                        aria-label={t.usage.compareScenario.replace('{model}', item.model.modelName)}
                      >
                        {item.model.modelName}
                      </Link>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400 truncate">
                    {item.model.providerOrg}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs sm:text-sm font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                  {formatCurrency(item.monthlyNetCost)}
                  <span className="ml-0.5 text-[10px] font-normal text-zinc-600 dark:text-zinc-400">
                    {t.common.monthly}
                  </span>
                </span>
                {savePct > 0 && (
                  <span className="rounded-full border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    -{savePct}%
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Dec 1 2x Hike Micro-Alert Strip for Gemini 4 Carbon / Argon */}
      {isCarbonOrArgon && (
        <Link
          href={getLocalizedPath('/pricing/gemini-4-carbon-dec-1-migration-guide/')}
          className="group relative overflow-hidden flex flex-col gap-2 rounded-xl border border-rose-300/85 dark:border-rose-500/35 bg-rose-50/75 dark:bg-rose-950/25 px-3 py-2.5 transition-colors hover:border-rose-400 dark:hover:border-rose-400/55"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-rose-500/60 to-transparent"
          />

          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <AlertTriangle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
              <span className="text-[11px] font-bold text-rose-950 dark:text-rose-100 truncate">
                {isZh
                  ? `${baselineModel.modelName.replace(/^Google:\s*/, '')} 12/1 翻倍涨价`
                  : `${baselineModel.modelName.replace(/^Google:\s*/, '')} Dec 1 2x Hike`}
              </span>
            </div>
            <span className="shrink-0 rounded-full border border-rose-300 dark:border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[10px] font-mono tabular-nums font-bold text-rose-800 dark:text-rose-200 whitespace-nowrap">
              {isZh
                ? isHikeActive
                  ? '已涨价 2x'
                  : daysLeft > 0
                    ? `T-${daysLeft} · 剩 ${daysLeft} 天`
                    : '最后 1 天'
                : shortTagEn}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5 font-mono tabular-nums min-w-0">
              <span className="rounded-md border border-rose-200 dark:border-rose-500/30 bg-white/80 dark:bg-rose-950/50 px-1.5 py-0.5 text-rose-700 dark:text-rose-300 font-semibold whitespace-nowrap">
                Pre $2/$10 → Post $4/$20
              </span>
              <span className="rounded-md border border-emerald-300/80 dark:border-emerald-500/35 bg-emerald-50/90 dark:bg-emerald-500/15 px-1.5 py-0.5 text-emerald-800 dark:text-emerald-300 font-semibold whitespace-nowrap">
                {isZh ? '平替 Sonnet 5.5 $2/$10' : 'Parity: Sonnet 5.5 $2/$10'}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-800 dark:text-rose-300 group-hover:underline whitespace-nowrap shrink-0">
              <span>{isZh ? '迁移测算' : 'Migration Guide'}</span>
              <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </div>
        </Link>
      )}

      {/* zh-CN Domestic Models Context Banner */}
      {locale === 'zh-CN' && hasDomesticMatch && (
        <Link
          href="/zh-CN/domestic-models/"
          className="group flex items-center justify-between gap-2.5 rounded-xl border border-amber-200/90 dark:border-amber-500/25 bg-amber-50/75 dark:bg-amber-500/[0.08] px-3 py-2 text-xs transition-colors hover:border-amber-300 dark:hover:border-amber-400/45 hover:bg-amber-50 dark:hover:bg-amber-500/12"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-amber-200/75 dark:bg-amber-500/20 font-mono text-[10px] font-bold text-amber-900 dark:text-amber-200">
              ¥
            </span>
            <span className="text-[11px] font-medium text-zinc-800 dark:text-zinc-200 line-clamp-2 sm:truncate">
              查看 DeepSeek / 通义千问 / Kimi 人民币官方费率与国内支付方式
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-900 dark:text-amber-300 whitespace-nowrap shrink-0">
            <span>国内专区</span>
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </Link>
      )}

      {/* 3. Optimal Smart Router Savings Summary */}
      <div data-analytics-module="smart_router">
        {bestRouterRec && (
          <div className="rounded-xl border border-indigo-200/90 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/[0.08] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 border border-indigo-500/25 text-indigo-700 dark:text-indigo-300">
                <Network className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 truncate">
                  {bestRouterRec.name}
                </div>
                <div className="text-xs font-mono tabular-nums text-zinc-700 dark:text-zinc-300 truncate">
                  {t.scenarios.previewRouterMeta
                    .replace('{cost}', formatCurrency(bestRouterRec.blendedMonthlyCost))
                    .replace('{model}', baselineModel.modelName)}
                </div>
              </div>
            </div>

            {bestRouterRec.savingsVsBaseline > 0 && (
              <span className="shrink-0 rounded-full border border-emerald-300 dark:border-emerald-500/35 bg-emerald-100/80 dark:bg-emerald-500/15 px-2.5 py-1 text-xs font-mono tabular-nums font-bold text-emerald-800 dark:text-emerald-300 whitespace-nowrap">
                -{bestRouterRec.savingsVsBaseline}%
              </span>
            )}
          </div>
        )}
      </div>

      {/* 4. Expand Advanced Settings & Full Comparison CTA */}
      <button
        type="button"
        onClick={onExpandAdvanced}
        className="min-h-[44px] sm:min-h-[40px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 transition-all active:scale-[0.98]"
      >
        <span>{t.scenarios.expandAdvancedCta}</span>
        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </button>
    </section>
  );
}
