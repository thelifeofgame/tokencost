'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/i18n/I18nProvider';
import { trackEvent } from '@/lib/analytics';
import { scenarioHref, type Scenario } from '@/lib/scenarios';

export default function ScenarioResultActions({ scenario }: { scenario: Scenario }) {
  const { t, getLocalizedPath } = useI18n();
  const { pricingWindow, enableLongContext, cacheLifetimeMultiplier } = scenario.params;
  const settings = [
    pricingWindow && `${t.scenarios.windowTitle} · ${pricingWindow === 'off_peak' ? t.scenarios.offPeakTitle : t.scenarios.peakTitle}`,
    enableLongContext && t.simulator.controls.longContext,
    cacheLifetimeMultiplier !== undefined && `${t.scenarios.cacheReuse} · ${cacheLifetimeMultiplier}`,
  ].filter(Boolean);
  const [feedback, setFeedback] = useState('');

  async function share() {
    try {
      const href = scenarioHref(window.location.pathname + window.location.search, scenario);
      await navigator.clipboard.writeText(window.location.origin + href);
      setFeedback(t.common.shareSuccess);
      trackEvent('scenario_share_copy');
    } catch {
      setFeedback(t.scenarios.shareError);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <button type="button" onClick={share} className="min-h-11 font-medium text-indigo-700 underline dark:text-indigo-300">
        {t.scenarios.share}
      </button>
      <Link href={getLocalizedPath('/usage/')} className="inline-flex min-h-11 items-center font-medium text-indigo-700 underline dark:text-indigo-300">
        {t.usage.link}
      </Link>
      <span role="status" className="text-xs">{feedback}</span>
      {settings.length > 0 && <p className="w-full text-xs text-zinc-600 dark:text-zinc-400">{settings.join(' / ')}</p>}
    </div>
  );
}
