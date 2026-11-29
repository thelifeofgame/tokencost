import rawSchema from '@/data/model_pricing_schema.json';
import type { Locale, TranslationDictionary } from '@/i18n/types';

export const LIVE_MODEL_COUNT: number = rawSchema.models.length; // e.g. 363

export function formatShortUsd(val: number): string {
  if (val === 0) return '$0';
  if (val < 0.1) return `$${Number(val.toFixed(4))}`;
  const rounded4 = Number(val.toFixed(4));
  const str = String(rounded4);
  const dotIdx = str.indexOf('.');
  if (dotIdx !== -1 && str.length - dotIdx - 1 > 2) {
    return `$${str}`;
  }
  return `$${val.toFixed(2)}`;
}

export type DealsWindowPhase = 'pre_bf' | 'bf_day' | 'cyber_cutoff' | 'post_cyber';

export interface DealsWindowState {
  phase: DealsWindowPhase;
  daysToNov30: number;
  isUrgentRose: boolean;
  pillLabel: string;
}

/**
 * 4-state UTC window machine for Nov 2026 Black Friday -> Cyber Monday (11/30 Cutoff) -> Dec 1 Rate Live.
 * Driven deterministically by YYYY-MM-DD UTC string for SSR, then synced with current UTC date on client mount.
 */
export function getDealsPromoWindowState(
  utcDateStr: string,
  locale: Locale,
  dealsT: TranslationDictionary['deals']
): DealsWindowState {
  const [y, m, d] = utcDateStr.split('-').map(Number);
  const currentUtc = y && m && d ? Date.UTC(y, m - 1, d) : Date.UTC(2026, 10, 29);
  const bfUtc = Date.UTC(2026, 10, 27); // 2026-11-27
  const nov30Utc = Date.UTC(2026, 10, 30); // 2026-11-30
  const dec1Utc = Date.UTC(2026, 11, 1); // 2026-12-01

  if (currentUtc < bfUtc) {
    const days = Math.max(1, Math.round((bfUtc - currentUtc) / 86400000));
    return {
      phase: 'pre_bf',
      daysToNov30: Math.max(0, Math.round((nov30Utc - currentUtc) / 86400000)),
      isUrgentRose: false,
      pillLabel: dealsT.countdownPreBf.replace(/\{days\}/g, String(days)),
    };
  }

  if (currentUtc === bfUtc) {
    return {
      phase: 'bf_day',
      daysToNov30: 3,
      isUrgentRose: false,
      pillLabel: dealsT.countdownBfDay,
    };
  }

  if (currentUtc < dec1Utc) {
    const daysToNov30 = Math.max(0, Math.round((nov30Utc - currentUtc) / 86400000));
    let pillLabel: string;
    if (daysToNov30 === 0) {
      switch (locale) {
        case 'zh-CN':
          pillLabel = '11/30 今日截止';
          break;
        case 'zh-TW':
          pillLabel = '11/30 今日截止';
          break;
        case 'ja':
          pillLabel = '11/30 本日締切';
          break;
        case 'ko':
          pillLabel = '11/30 오늘 마감';
          break;
        case 'es':
          pillLabel = 'CYBER MON · ÚLTIMO DÍA';
          break;
        default:
          pillLabel = 'CYBER MON · LAST DAY';
      }
    } else {
      switch (locale) {
        case 'zh-CN':
          pillLabel = `11/30 涨价截止 · T-${daysToNov30}`;
          break;
        case 'zh-TW':
          pillLabel = `11/30 漲價截止 · T-${daysToNov30}`;
          break;
        case 'ja':
          pillLabel = `11/30 改定締切 · T-${daysToNov30}`;
          break;
        case 'ko':
          pillLabel = `11/30 인상 마감 · T-${daysToNov30}`;
          break;
        case 'es':
          pillLabel = `CYBER MON · T-${daysToNov30} LÍMITE`;
          break;
        default:
          pillLabel = `CYBER MON · T-${daysToNov30} CUTOFF`;
      }
    }
    return {
      phase: 'cyber_cutoff',
      daysToNov30,
      isUrgentRose: true,
      pillLabel,
    };
  }

  let postLabel: string;
  switch (locale) {
    case 'zh-CN':
      postLabel = '12/1 新费率生效';
      break;
    case 'zh-TW':
      postLabel = '12/1 新費率生效';
      break;
    case 'ja':
      postLabel = '12/1 新料金適用';
      break;
    case 'ko':
      postLabel = '12/1 신규 요금 적용';
      break;
    case 'es':
      postLabel = 'TARIFA 1 DIC ACTIVA';
      break;
    default:
      postLabel = 'DEC 1 RATE LIVE';
  }
  return {
    phase: 'post_cyber',
    daysToNov30: 0,
    isUrgentRose: false,
    pillLabel: postLabel,
  };
}

/**
 * Computes UTC-aligned Gemini 4 Carbon / Argon Dec 1 price hike countdown.
 * 2026-11-22 -> daysLeft = 8 ('8d Left')
 * 2026-11-30 -> daysLeft = 0 ('Last Day')
 * >= 2026-12-01 -> isHikeActive = true ('2x Hike Live')
 */
export function getCarbonMigrationCountdown(now: Date = new Date()) {
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const cutoffUtc = Date.UTC(2026, 10, 30); // Nov 30, 2026 UTC
  const hikeUtc = Date.UTC(2026, 11, 1); // Dec 1, 2026 UTC
  const daysLeft = Math.max(0, Math.round((cutoffUtc - todayUtc) / 86400000));
  const isHikeActive = todayUtc >= hikeUtc;

  const shortTagEn = isHikeActive
    ? '2x Hike Live'
    : daysLeft > 0
      ? `${daysLeft}d Left`
      : 'Last Day';

  return { daysLeft, isHikeActive, shortTagEn };
}

export function getLiveFlashRates() {
  const find = (id: string) => rawSchema.models.find((m) => m.modelId === id);
  const deepseek = find('deepseek-v4.1-flash');
  const glm = find('glm-5.3-flash');
  const qwen = find('qwen3-coder-30b-a3b-instruct');

  return {
    deepseekIn: formatShortUsd(deepseek?.inputPerM ?? 0.14),
    deepseekOut: formatShortUsd(deepseek?.outputPerM ?? 0.42),
    deepseekCached: formatShortUsd(deepseek?.cachedInputPerM ?? 0.0042),
    glmIn: formatShortUsd(glm?.inputPerM ?? 0.12),
    glmOut: formatShortUsd(glm?.outputPerM ?? 0.38),
    qwenIn: formatShortUsd(qwen?.inputPerM ?? 0.07),
    qwenOut: formatShortUsd(qwen?.outputPerM ?? 0.28),
    minDropPct: 53,
    maxDropPct: 84,
  };
}
