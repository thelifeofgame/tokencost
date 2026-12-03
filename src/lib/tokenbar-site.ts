import type { Metadata } from 'next';
import { buildAlternates, buildLocalizedCanonical, getOgLocale } from './seo-alternates';
import { MODELS_DATA } from './models-data';
import { TOKENBAR_LOCALES, type TokenBarLanguage } from './tokenbar-routes';
import type { Prices } from './tokenbar-usage';

export function tokenBarMetadata(language: TokenBarLanguage, dashboard = false): Metadata {
  const zh = language === 'zh-CN';
  const title = dashboard ? (zh ? 'TokenBar 用量看板' : 'TokenBar Usage Dashboard') :
    (zh ? 'TokenBar · 菜单栏 AI 额度与用量工具' : 'TokenBar · AI Quota & Token Usage in Your Menu Bar');
  const description = zh ? '在菜单栏查看 AI 订阅额度、重置时间和本机 Token 用量。' :
    'See AI subscription quota, reset times, and local token usage in your menu bar.';
  const path = dashboard ? '/tokenbar/dashboard/' : '/tokenbar/';
  const alternates = buildAlternates(path, language, TOKENBAR_LOCALES);
  return {
    title, description, alternates, robots: dashboard ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: { title, description, url: buildLocalizedCanonical(path, language), siteName: 'TokenBar by TokenCosts AI',
      locale: getOgLocale(language), type: 'website' },
    twitter: { card: 'summary', title, description },
  };
}

// Pass only public rate fields. Do not send imported model names to a server.
// Cache writes from imported logs lack TTL information; treat those estimates
// as unknown rather than choosing a cache-write tier on the user's behalf.
export function getTokenBarPrices(): Prices {
  return Object.fromEntries(MODELS_DATA.map(model => [model.modelId, {
    input: model.inputPerM, output: model.outputPerM, cacheRead: model.cachedInputPerM ?? null, cacheWrite: null,
  }]));
}
