import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ExternalLink } from 'lucide-react';
import data from '@/data/domestic_models.json';
import DomesticCostComparison from '@/components/DomesticCostComparison';
import { getTranslation } from '@/i18n';
import { buildLocalizedCanonical } from '@/lib/seo-alternates';
import type { DomesticProvider, UsdQuote } from '@/lib/domestic-pricing';

const { domestic: t } = getTranslation('zh-CN');
const providers: DomesticProvider[] = data.providers as DomesticProvider[];
const quotes = data.usdQuotes as UsdQuote[];
const cny = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', maximumFractionDigits: 4 });
const rate = (value: number | null) => value === null ? t.missing : cny.format(value);

export const metadata: Metadata = {
  title: `${t.title} | TokenCosts AI`,
  description: t.description,
  alternates: { canonical: buildLocalizedCanonical('/domestic-models/', 'zh-CN') },
};

export default function DomesticModelsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.title}</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{t.description}</p>
      </header>
      <DomesticCostComparison quotes={quotes} />
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">{t.cnRates}</h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {providers.map((provider) => (
            <li
              key={provider.id}
              className="group relative overflow-hidden flex flex-col justify-between gap-3.5 rounded-2xl border border-zinc-200/90 dark:border-zinc-800/80 bg-white/90 dark:bg-zinc-900/60 p-4 sm:p-5 backdrop-blur-md shadow-sm shadow-zinc-950/[0.03] dark:shadow-xl transition-all duration-200 hover:border-zinc-300 dark:hover:border-zinc-700/80"
            >
              {/* Top 1px Amber Sheen (Matches DomesticCostComparison) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-500/35 dark:via-amber-400/25 to-transparent"
              />

              <div className="space-y-3.5">
                {/* 1. Card Header */}
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <h3 className="min-w-0">
                    <Link
                      href={`/zh-CN/models/${provider.modelId}/`}
                      prefetch={false}
                      className="inline-flex items-center gap-1 text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors truncate"
                    >
                      <span className="truncate">{provider.name}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </h3>
                  <span className="shrink-0 rounded-md border border-amber-200/90 dark:border-amber-500/30 bg-amber-50/90 dark:bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-mono tabular-nums font-semibold text-amber-900 dark:text-amber-300 whitespace-nowrap">
                    ¥ / 1M
                  </span>
                </div>

                {/* 2. CNY Pricing <dl> (3-Col Numeric Micro Grid) */}
                <dl className="grid grid-cols-3 gap-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/90 dark:bg-zinc-950/60 p-2.5">
                  <div className="min-w-0 space-y-0.5">
                    <dt className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 truncate">
                      {t.input}
                    </dt>
                    <dd className="text-xs sm:text-sm font-mono tabular-nums font-bold text-zinc-900 dark:text-zinc-100 truncate">
                      {rate(provider.cnyPerMillion.input)}
                    </dd>
                  </div>
                  <div className="min-w-0 space-y-0.5 border-l border-zinc-200/75 dark:border-zinc-800/75 pl-2">
                    <dt className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 truncate">
                      {t.output}
                    </dt>
                    <dd className="text-xs sm:text-sm font-mono tabular-nums font-bold text-zinc-900 dark:text-zinc-100 truncate">
                      {rate(provider.cnyPerMillion.output)}
                    </dd>
                  </div>
                  <div className="min-w-0 space-y-0.5 border-l border-zinc-200/75 dark:border-zinc-800/75 pl-2">
                    <dt className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 truncate">
                      {t.cached}
                    </dt>
                    <dd
                      className={`text-xs sm:text-sm font-mono tabular-nums font-bold truncate ${
                        provider.cnyPerMillion.cached !== null
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-zinc-500 dark:text-zinc-500'
                      }`}
                    >
                      {rate(provider.cnyPerMillion.cached)}
                    </dd>
                  </div>
                </dl>

                {/* 3. Payment Methods Pill Row (Separated from <dl> to avoid 360px wrapping squeeze) */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                    {t.payments}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {provider.paymentMethods && provider.paymentMethods.length > 0 ? (
                      provider.paymentMethods.map((method) => (
                        <span
                          key={method}
                          className="inline-flex items-center rounded-md border border-zinc-200/90 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-950/70 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300"
                        >
                          {method}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">{t.missing}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* 4. Bottom Verification & Source Links Bar */}
              <div className="pt-3 border-t border-zinc-200/75 dark:border-zinc-800/75 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-mono tabular-nums text-zinc-600 dark:text-zinc-400">
                  {t.verified.replace('{date}', provider.priceVerifiedAt ?? t.missing)}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={provider.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-indigo-700 dark:text-indigo-300 hover:underline whitespace-nowrap"
                  >
                    <span>{t.source}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                  {provider.paymentSource && (
                    <a
                      href={provider.paymentSource}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-zinc-600 dark:text-zinc-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline whitespace-nowrap"
                    >
                      <span>{t.paymentSource}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <Link href="/zh-CN/" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-700 underline dark:text-indigo-300">
        {t.simulator}
      </Link>
    </div>
  );
}
