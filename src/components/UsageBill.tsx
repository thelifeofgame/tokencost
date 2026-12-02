'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/i18n/I18nProvider';
import { MODELS_DATA } from '@/lib/models-data';
import { trackEvent } from '@/lib/analytics';
import {
  estimateUsageCost, parseUsageCsv, summarizeUsage, USAGE_CSV_EXAMPLE, USAGE_FILE_LIMIT,
  type UsageParseResult,
} from '@/lib/usage-bill';

const rates = new Map(MODELS_DATA.map(model => [model.modelId.toLowerCase(), model]));
const alternatives = MODELS_DATA.filter(model => model.status !== 'deprecated' && model.inputPerM + model.outputPerM > 0);
const control = 'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950';

function CsvInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const { t: { usage: t } } = useI18n();
  const [error, setError] = useState('');
  const revision = useRef(0);
  return (
    <div className="min-w-0 space-y-2">
      <label className="block space-y-1 text-sm font-medium">
        <span>{label}</span>
        <textarea
          rows={5}
          value={value}
          spellCheck={false}
          onChange={event => {
            revision.current++;
            setError('');
            onChange(event.target.value);
          }}
          className={`${control} font-mono text-xs`}
        />
      </label>
      <label className="block space-y-1 text-xs">
        <span>{t.file}</span>
        <input
          className={`${control} text-xs`}
          type="file"
          accept=".csv,text/csv"
          onChange={async event => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (!file) return;
            const request = ++revision.current;
            if (file.size > USAGE_FILE_LIMIT) {
              setError(t.tooLarge);
              return;
            }
            try {
              const text = await file.text();
              if (request !== revision.current) return;
              onChange(text);
              setError('');
            } catch {
              if (request === revision.current) setError(t.fileError);
            }
          }}
        />
      </label>
      {error && <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{error}</p>}
    </div>
  );
}

export default function UsageBill() {
  const { locale, t: { usage: t }, getLocalizedPath } = useI18n();
  const [current, setCurrent] = useState('');
  const [previous, setPrevious] = useState('');
  const [report, setReport] = useState<{ current: UsageParseResult; previous?: UsageParseResult }>();
  const [alternative, setAlternative] = useState('');
  const [retainCache, setRetainCache] = useState(false);
  const currency = useMemo(() => new Intl.NumberFormat(locale, {
    style: 'currency', currency: 'USD', maximumFractionDigits: 4,
  }), [locale]);

  const currentRows = report && 'rows' in report.current ? report.current.rows : undefined;
  const previousRows = report?.previous && 'rows' in report.previous ? report.previous.rows : undefined;
  const totals = useMemo(() => currentRows ? summarizeUsage(currentRows, rates) : undefined, [currentRows]);
  const past = useMemo(() => previousRows ? summarizeUsage(previousRows, rates) : undefined, [previousRows]);
  const alternateRate = rates.get(alternative);
  const projected = useMemo(() => currentRows && alternateRate
    ? currentRows.reduce((sum, row) => sum + estimateUsageCost(row, alternateRate, retainCache), 0)
    : null, [currentRows, alternateRate, retainCache]);

  function errorMessage(result: UsageParseResult | undefined) {
    if (!result || !('error' in result)) return null;
    return t[result.error].replace('{line}', String(result.line ?? ''));
  }

  const currentError = errorMessage(report?.current);
  const previousError = errorMessage(report?.previous);
  const money = (amount: number) => currency.format(amount);
  const change = (amount: number) => (amount > 0 ? '+' : '') + money(amount);
  const complete = (amount: number, missing: number, rows: number) =>
    missing === rows ? '—' : missing > 0 ? t.partial.replace('{amount}', money(amount)) : money(amount);

  return (
    <main className="mx-auto max-w-4xl space-y-7 px-4 py-10 text-zinc-900 dark:text-zinc-100 sm:px-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.title}</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">{t.description}</p>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{t.privacy}</p>
      </header>
      <form
        className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-6"
        onSubmit={event => {
          event.preventDefault();
          const currentResult = parseUsageCsv(current);
          const previousResult = previous.trim() ? parseUsageCsv(previous) : undefined;
          setReport({ current: currentResult, previous: previousResult });
          if ('rows' in currentResult && (!previousResult || 'rows' in previousResult)) trackEvent('usage_bill_analyzed');
        }}
      >
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">{t.format}</summary>
          <p className="mt-2 text-zinc-700 dark:text-zinc-300">{t.formatHelp}</p>
          <pre className="mt-2 overflow-auto rounded-lg bg-zinc-100 p-3 text-xs dark:bg-zinc-950">{USAGE_CSV_EXAMPLE}</pre>
        </details>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <CsvInput label={t.current} value={current} onChange={value => { setCurrent(value); setReport(undefined); }} />
            {currentError && <p role="alert" className="mt-2 text-sm text-rose-700 dark:text-rose-300">{currentError}</p>}
          </div>
          <div className="min-w-0">
            <CsvInput label={t.previous} value={previous} onChange={value => { setPrevious(value); setReport(undefined); }} />
            {previousError && <p role="alert" className="mt-2 text-sm text-rose-700 dark:text-rose-300">{previousError}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="min-h-11 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-500">
            {t.analyze}
          </button>
          <button type="button" onClick={() => { setCurrent(USAGE_CSV_EXAMPLE); setReport(undefined); }} className="min-h-11 px-2 text-sm font-medium underline">
            {t.example}
          </button>
        </div>
      </form>
      {totals && currentRows && (
        <section className="space-y-4" aria-label={t.results}>
          <h2 className="text-xl font-semibold">{t.results}</h2>
          <div role="status" className="grid gap-3 sm:grid-cols-2">
            {[
              { title: t.billed, amount: totals.billed, missing: totals.missingBilled, pastAmount: past?.billed, pastMissing: past?.missingBilled },
              { title: t.estimated, amount: totals.estimated, missing: totals.missingRates, pastAmount: past?.estimated, pastMissing: past?.missingRates },
            ].map(metric => (
              <div key={metric.title} className="space-y-1 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
                <h3 className="text-sm font-medium">{metric.title}</h3>
                <p className="text-2xl font-bold tabular-nums">{complete(metric.amount, metric.missing, currentRows.length)}</p>
                {metric.pastAmount !== undefined && metric.pastMissing === 0 && metric.missing === 0 && (
                  <p className="text-sm">{t.vsPrevious.replace('{amount}', change(metric.amount - metric.pastAmount))}</p>
                )}
              </div>
            ))}
          </div>
          {(totals.missingRates > 0 || totals.missingBilled > 0) && (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{t.partialHelp}</p>
          )}
          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-100 dark:bg-zinc-900">
                <tr>
                  <th scope="col" className="p-3">{t.model}</th>
                  <th scope="col" className="p-3">{t.billed}</th>
                  <th scope="col" className="p-3">{t.estimated}</th>
                </tr>
              </thead>
              <tbody>
                {totals.models.slice(0, 100).map(([model, metric]) => (
                  <tr key={model} className="border-t border-zinc-200 dark:border-zinc-800">
                    <th scope="row" className="break-all p-3 font-medium">{rates.get(model)?.modelName ?? model}</th>
                    <td className="p-3 tabular-nums">{metric.missingBilled ? t.incomplete : money(metric.billed)}</td>
                    <td className="p-3 tabular-nums">{metric.missingRates ? t.unknown : money(metric.estimated)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totals.models.length > 100 && <p className="text-sm">{t.tableLimit}</p>}
          <div className="space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
            <label className="block space-y-1 text-sm font-medium">
              <span>{t.alternative}</span>
              <select className={control} value={alternative} onChange={event => setAlternative(event.target.value)}>
                <option value="">{t.chooseModel}</option>
                {alternatives.map(model => <option key={model.modelId} value={model.modelId.toLowerCase()}>{model.modelName}</option>)}
              </select>
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" checked={retainCache} onChange={event => setRetainCache(event.target.checked)} />
              {t.retainCache}
            </label>
            {projected !== null && (
              <p role="status" className="text-lg font-semibold tabular-nums">
                {money(projected)}
                {totals.missingRates === 0 && <span className="ml-2 text-sm font-normal">
                  {t.vsCatalog.replace('{amount}', change(projected - totals.estimated))}
                </span>}
              </p>
            )}
          </div>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{t.assumptions}</p>
        </section>
      )}
      <Link href={getLocalizedPath('/')} className="inline-flex min-h-11 items-center text-sm font-medium text-indigo-700 underline dark:text-indigo-300">
        {t.simulator}
      </Link>
    </main>
  );
}
