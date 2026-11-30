'use client';

import SubscribeBox from '@/components/SubscribeBox';
import React from 'react';
import Link from 'next/link';
import { Cpu, Heart, Code2, Globe, Mail } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';

export default function Footer() {
  const { t, locale, getLocalizedPath } = useI18n();

  const migrationTitle = t.growth.migrationTitle;

  return (
    <footer className="border-t border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/90 dark:bg-zinc-950/80 text-zinc-600 dark:text-zinc-400 py-12 px-4 sm:px-6 lg:px-8 mt-auto">
      <div className="mx-auto max-w-[1600px] grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Brand */}
        <div className="space-y-4 md:col-span-1">
          <Link href={getLocalizedPath('/')} className="flex items-center gap-2 text-zinc-900 dark:text-zinc-100 font-bold text-lg tracking-tight">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-md shadow-indigo-500/20">
              <Cpu className="h-4 w-4" />
            </div>
            <span>TokenCosts AI</span>
          </Link>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {t.footer.about}
          </p>
          <div className="pt-1">
            <a
              href="mailto:www.smeng@gmail.com"
              className="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors bg-white/80 dark:bg-zinc-900/60 hover:bg-zinc-100 dark:hover:bg-zinc-900 px-2.5 py-1.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800/80"
            >
              <Mail className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
              <span>www.smeng@gmail.com</span>
            </a>
          </div>
          <div className="flex items-center gap-3 text-zinc-500 dark:text-zinc-400">
            <a
              href="https://github.com/thelifeofgame/tokencost"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub Repository"
              className="p-1.5 rounded-lg hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-900 transition-colors"
            >
              <Code2 className="h-4 w-4" />
            </a>
            <a
              href="https://tokencostsai.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Global Web Portal"
              className="p-1.5 rounded-lg hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-900 transition-colors"
            >
              <Globe className="h-4 w-4" />
            </a>
          </div>
        </div>

        {/* Core Tools */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-300 mb-3">
            {t.footer.costEngines}
          </h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href={getLocalizedPath('/')} className="hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors">
                {t.nav.simulator}
              </Link>
            </li>
            <li>
              <Link href={getLocalizedPath('/compare/')} className="hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors">
                {t.nav.compare}
              </Link>
            </li>
            <li>
              <Link href={getLocalizedPath('/harness/')} className="hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors">
                {t.nav.harness}
              </Link>
            </li>
            <li>
              <Link href={getLocalizedPath('/models/')} className="hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors">
                {t.nav.models}
              </Link>
            </li>
            <li>
              <Link href={getLocalizedPath('/calculator/')} className="hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors">
                {t.nav.calculators}
              </Link>
            </li>
          </ul>
        </div>

        {/* Popular Comparisons */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-300 mb-3">
            {t.footer.popularComparisons}
          </h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link
                href={getLocalizedPath('/compare/gemini-4-neon-vs-gpt-6.2-sol/')}
                prefetch={false}
                className="hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors"
              >
                {t.footer.popularComparisonLabels.gemini4NeonVsGpt62Sol}
              </Link>
            </li>
            <li>
              <Link
                href={getLocalizedPath('/compare/claude-sonnet-5.5-vs-gpt-6.2-astra/')}
                prefetch={false}
                className="hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors"
              >
                {t.footer.popularComparisonLabels.gpt62AstraVsClaudeSonnet55}
              </Link>
            </li>
            <li>
              <Link
                href={getLocalizedPath('/compare/claude-sonnet-5.5-vs-gemini-4-carbon/')}
                prefetch={false}
                className="hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors"
              >
                {t.footer.popularComparisonLabels.gemini4CarbonVsClaudeSonnet55}
              </Link>
            </li>
            <li>
              <Link
                href={getLocalizedPath('/compare/deepseek-r1-vs-o3-mini/')}
                prefetch={false}
                className="hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors"
              >
                {t.footer.popularComparisonLabels.deepseekR1VsO3Mini}
              </Link>
            </li>
          </ul>
        </div>

        {/* Guides & Resources */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-300 mb-3">
            {t.footer.guides}
          </h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link
                href={getLocalizedPath('/deals/')}
                className="group inline-flex items-center flex-wrap gap-1.5 text-xs text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-emerald-200 font-medium transition-colors"
              >
                <span>{t.nav.dealsFull}</span>
                <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 dark:bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-mono font-semibold leading-none text-emerald-800 dark:text-emerald-200 whitespace-nowrap">
                  {t.deals.drawerBfBadge}
                </span>
              </Link>
            </li>
            {locale === 'zh-CN' && (
              <li>
                <Link
                  href="/zh-CN/domestic-models/"
                  className="inline-flex items-center gap-1.5 text-xs text-amber-800 dark:text-amber-300 hover:text-amber-950 dark:hover:text-amber-200 font-medium transition-colors"
                >
                  <span>{t.domestic.title}{t.footer.domesticCnySuffix}</span>
                </Link>
              </li>
            )}
            <li>
              <Link href={getLocalizedPath('/pricing/realtime-voice-world-model-api-costs/')} className="text-purple-700 dark:text-purple-300 hover:text-purple-900 dark:hover:text-purple-200 transition-colors">
                {t.footer.guideRealtimeVoice}
              </Link>
            </li>
            <li>
              <Link
                href={getLocalizedPath('/pricing/gemini-4-carbon-dec-1-migration-guide/')}
                className="group inline-flex items-center flex-wrap gap-1.5 text-xs text-rose-700 dark:text-rose-300 hover:text-rose-900 dark:hover:text-rose-200 transition-colors"
              >
                <span>{migrationTitle}</span>
              </Link>
            </li>
            <li>
              <Link href={getLocalizedPath('/pricing/cheapest-llm-api-providers/')} className="hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors">
                {t.footer.guideCheapestApis}
              </Link>
            </li>
            <li>
              <Link href={getLocalizedPath('/pricing/prompt-caching-cost-guide/')} className="hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors">
                {t.footer.guidePromptCaching}
              </Link>
            </li>
            <li>
              <Link href={getLocalizedPath('/pricing/batch-api-discount-comparison/')} className="hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors">
                {t.footer.guideBatchDiscount}
              </Link>
            </li>
            <li>
              <Link href={getLocalizedPath('/developers/')} className="hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors">
                {t.nav.developers}
              </Link>
            </li>
            <li>
              <Link href={getLocalizedPath('/contact/')} className="hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors text-indigo-600 dark:text-indigo-400 font-medium">
                {t.nav.contact}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-[1600px]"><SubscribeBox placement="footer" /></div>

      <div className="mx-auto max-w-[1600px] border-t border-zinc-200 dark:border-zinc-900 mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500">
        <div className="space-y-1">
          <p>© 2026 {t.footer.copyright}</p>
          <p>{t.growth.affiliateDisclosure}</p>
        </div>
        <p className="flex items-center gap-1 mt-2 sm:mt-0">
          <span>{t.footer.craftedWith}</span>
          <Heart className="h-3 w-3 text-red-500 fill-red-500" />
          <span>{t.footer.noFluff}</span>
        </p>
      </div>
    </footer>
  );
}
