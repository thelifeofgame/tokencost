'use client';

import Link from 'next/link';
import { ModelPricingRule } from '@/types/pricing';
import { DEFAULT_SCENARIO, scenarioHref } from '@/lib/scenarios';
import ScenarioResultActions from './ScenarioResultActions';
import { usePricingResult } from '@/lib/use-pricing-result';
import { useActiveScenario } from '@/lib/use-active-scenario';
import { calculateModelCost } from '@/lib/calculator-engine';
import { formatCurrency, formatPerMillionPrice } from '@/lib/utils';
import { useI18n } from '@/i18n/I18nProvider';
import { Calculator } from 'lucide-react';

interface ModelDetailQuickSimulatorProps {
  model: ModelPricingRule;
}

export default function ModelDetailQuickSimulator({ model }: ModelDetailQuickSimulatorProps) {
  const { locale, t, getLocalizedPath } = useI18n();
  const isZh = locale === 'zh-CN' || locale === 'zh-TW';

  const { scenario, updateScenario, active, ready } = useActiveScenario({
    ...DEFAULT_SCENARIO,
    baseline: model.modelId,
    params: {
      ...DEFAULT_SCENARIO.params, inputTokens: 8000, outputTokens: 800, cacheHitRate: model.cacheDiscountPercent > 0 ? 0.75 : 0,
    },
  });
  const { params } = scenario;
  const resultRef = usePricingResult<HTMLDivElement>('model', ready && params.inputTokens + params.outputTokens > 0);
  const calculatorPath = getLocalizedPath(`/calculator/${encodeURIComponent(model.modelId)}/`);
  const { monthlyRequests: requests, inputTokens, outputTokens, cacheHitRate, batchRate } = params;
  function updateParam<K extends keyof typeof params>(key: K, value: (typeof params)[K]) {
    updateScenario(current => ({ ...current, params: { ...current.params, [key]: value } }));
  }

  const supportsBatch =
    model.batchDiscountPercent > 0 && (model.inputPerM > 0 || model.outputPerM > 0);
  const cacheHitPercent = Math.round(cacheHitRate * 100);
  const batchPercent = Math.round(batchRate * 100);
  const result = calculateModelCost(model, params);

  return (
    <section
      aria-label={isZh ? `${model.modelName} 实时费用估算器` : `${model.modelName} Live Cost Estimator`}
      className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-zinc-900/60 p-6 backdrop-blur-md shadow-sm space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200/70 dark:border-zinc-800 pb-4">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
            {isZh
              ? `${model.modelName} 实时月度算费器`
              : `Interactive Cost Simulator: ${model.modelName}`}
          </h2>
        </div>
        <span className="text-xs font-mono text-zinc-500">
          {formatPerMillionPrice(model.inputPerM)} / {formatPerMillionPrice(model.outputPerM)} per 1M
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1.5 block">
            <div className="flex justify-between">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {isZh ? '月调用量 (次)' : 'Monthly Requests'}
              </span>
              <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                {requests.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={2000000}
              step={10000}
              value={requests}
              onChange={(e) => updateParam('monthlyRequests', Math.max(1, Number(e.target.value)))}
              className="w-full accent-indigo-600"
            />
          </label>

          <label className="space-y-1.5 block">
            <div className="flex justify-between">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {isZh ? '单次输入 Token' : 'Input Tokens / Call'}
              </span>
              <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                {inputTokens.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={256000}
              step={500}
              value={inputTokens}
              onChange={(e) => updateParam('inputTokens', Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </label>

          <label className="space-y-1.5 block">
            <div className="flex justify-between">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {isZh ? '单次输出 Token' : 'Output Tokens / Call'}
              </span>
              <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                {outputTokens.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={8192}
              step={100}
              value={outputTokens}
              onChange={(e) => updateParam('outputTokens', Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </label>

          <label className="space-y-1.5 block">
            <div className="flex justify-between">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {isZh ? 'Prompt 缓存命中率' : 'Prompt Cache Hit Rate'}
              </span>
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                {cacheHitPercent}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={cacheHitPercent}
              onChange={(e) => updateParam('cacheHitRate', Number(e.target.value) / 100)}
              disabled={model.cacheDiscountPercent <= 0}
              className="w-full accent-emerald-600 disabled:opacity-40"
            />
          </label>

          {supportsBatch && (
            <label className="space-y-1.5 block sm:col-span-2">
              <div className="flex justify-between">
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  {isZh ? `异步 Batch 比例 (-${model.batchDiscountPercent}%)` : `Async Batch Share (-${model.batchDiscountPercent}%)`}
                </span>
                <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                  {batchPercent}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={10}
                value={batchPercent}
                onChange={(e) => updateParam('batchRate', Number(e.target.value) / 100)}
                className="w-full accent-indigo-600"
              />
            </label>
          )}
        </div>

        <div ref={resultRef} className="lg:col-span-4 rounded-xl border border-indigo-500/25 bg-zinc-50 dark:bg-zinc-950/75 p-4 space-y-2.5 font-mono">
          <div>
            <span className="text-[11px] font-sans uppercase tracking-wider text-zinc-500 block">
              {isZh ? '预计月度净账单' : 'Estimated Monthly Bill'}
            </span>
            <span className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tabular-nums">
              {formatCurrency(result.monthlyNetCost)}
            </span>
          </div>
          <div className="flex justify-between text-xs pt-2 border-t border-zinc-200/80 dark:border-zinc-800">
            <span className="font-sans text-zinc-500">{isZh ? '无优化原价' : 'Uncached Base'}</span>
            <span className="text-zinc-600 dark:text-zinc-400 line-through">
              {formatCurrency(result.baseMonthlyCost)}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="font-sans text-zinc-500">{isZh ? '每千次请求' : 'Per 1k Calls'}</span>
            <span className="text-zinc-900 dark:text-zinc-200 font-semibold">
              ${result.costPer1kRequests.toFixed(3)}
            </span>
          </div>
          {result.totalSavingsMonthly > 0 && (
            <div className="flex justify-between text-xs text-emerald-700 dark:text-emerald-400 font-bold">
              <span className="font-sans">{isZh ? '月省金额' : 'Monthly Saved'}</span>
              <span>
                -{formatCurrency(result.totalSavingsMonthly)} ({Math.round(result.savingsPercent)}%)
              </span>
            </div>
          )}
        </div>
      </div>
      <Link
        href={active ? scenarioHref(calculatorPath, scenario) : calculatorPath}
        className="inline-flex min-h-11 items-center text-sm font-medium text-indigo-700 underline dark:text-indigo-300"
      >
        {t.usage.fullCalculator}
      </Link>
      <ScenarioResultActions scenario={scenario} />
    </section>
  );
}
