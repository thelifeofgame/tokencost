export interface UsageBucket {
  bucketStart: string;
  granularity: 'hour' | 'day';
  providerId: string;
  modelId: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  reasoningTokens: number;
  estimatedApiCostUsd: number | null;
}

export interface TokenBarProvider {
  providerId: string;
  displayName: string;
  planName: string;
  monthlyPriceUsd: number | null;
  status: string;
  updatedAt: string | null;
  windows: Array<{
    label: string;
    remainingPercent: number;
    resetsAt: string | null;
    paceRatio: number | null;
  }>;
}

export interface TokenBarSnapshot {
  generatedAt: string;
  providers: TokenBarProvider[];
  usageBuckets: UsageBucket[];
}

export type Prices = Record<string, { input: number; output: number; cacheRead: number | null; cacheWrite: number | null }>;
export const TOKENBAR_SCHEMA = 'tokenbar-schema/v1';
export const MAX_FILE_BYTES = 50 * 1024 * 1024;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const list = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const text = (value: unknown) => typeof value === 'string' ? value.trim().slice(0, 140) : '';
const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
const tokens = (value: unknown) => Number.isSafeInteger(value) ? number(value) ?? 0 : 0;
const iso = (value: unknown) => {
  const time = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
};

export function readTokenBarSnapshot(value: unknown): TokenBarSnapshot | null {
  const root = object(value);
  const generatedAt = iso(root.generatedAt);
  if (root.schemaVersion !== TOKENBAR_SCHEMA || !generatedAt ||
      !Array.isArray(root.providers) || !Array.isArray(root.usageBuckets)) return null;

  const providers = root.providers.flatMap((raw): TokenBarProvider[] => {
    const row = object(raw);
    const providerId = text(row.providerId);
    if (!providerId) return [];
    return [{
      providerId, displayName: text(row.displayName) || providerId, planName: text(row.planName),
      monthlyPriceUsd: number(row.monthlyPriceUsd), status: text(row.status), updatedAt: iso(row.updatedAt),
      windows: list(row.windows).flatMap(rawWindow => {
        const window = object(rawWindow);
        const remainingPercent = number(window.remainingPercent);
        if (remainingPercent === null || remainingPercent > 100) return [];
        return [{ label: text(window.label) || text(window.windowId), remainingPercent,
          resetsAt: iso(window.resetsAt), paceRatio: number(window.paceRatio) }];
      }),
    }];
  });
  const usageBuckets = root.usageBuckets.flatMap((raw): UsageBucket[] => {
    const row = object(raw);
    const bucketStart = iso(row.bucketStart);
    const providerId = text(row.providerId);
    const modelId = text(row.modelId);
    if (!bucketStart || !providerId || !modelId || (row.granularity !== 'day' && row.granularity !== 'hour')) return [];
    return [{ bucketStart, providerId, modelId, granularity: row.granularity, requests: tokens(row.requests),
      inputTokens: tokens(row.inputTokens), outputTokens: tokens(row.outputTokens),
      cacheReadTokens: tokens(row.cacheReadTokens), cacheWriteTokens: tokens(row.cacheWriteTokens),
      reasoningTokens: tokens(row.reasoningTokens), estimatedApiCostUsd: number(row.estimatedApiCostUsd) }];
  });
  if ((root.providers.length && !providers.length) || (root.usageBuckets.length && !usageBuckets.length)) return null;
  return { generatedAt, providers, usageBuckets };
}

type TokenCounts = Pick<UsageBucket, 'inputTokens' | 'outputTokens' | 'cacheReadTokens' | 'cacheWriteTokens' | 'reasoningTokens'>;
type LogRecord = TokenCounts & { time: string; providerId: string; modelId: string; key?: string };

const CODEX_KEYS = ['input_tokens', 'output_tokens', 'cached_input_tokens', 'cache_write_input_tokens', 'reasoning_output_tokens'] as const;
const getCounts = (value: unknown) => {
  const usage = object(value);
  if (!CODEX_KEYS.some(key => typeof usage[key] === 'number')) return undefined;
  return CODEX_KEYS.map(key => tokens(usage[key]));
};
const counts = (value: number[]): TokenCounts => ({
  inputTokens: Math.max(0, value[0] - value[2] - value[3]),
  outputTokens: Math.max(0, value[1] - value[4]),
  cacheReadTokens: value[2], cacheWriteTokens: value[3], reasoningTokens: Math.min(value[1], value[4]),
});

function parseLog(lines: string): LogRecord[] {
  const claude = new Map<string, LogRecord>();
  const explicit = new Map<string, LogRecord>();
  const cumulative: LogRecord[] = [];
  let modelId = 'unknown';
  let previous: number[] | undefined;
  let hasExplicitRecords = false;

  let offset = 0;
  while (offset < lines.length) {
    const end = lines.indexOf('\n', offset);
    const position = offset;
    const line = lines.slice(offset, end === -1 ? undefined : end).trim();
    offset = end === -1 ? lines.length : end + 1;
    if (!line || !/usage|token_count|turn_context/.test(line)) continue;
    let row: Record<string, unknown>;
    try { row = object(JSON.parse(line)); } catch { continue; }
    const payload = object(row.payload);
    if (row.type === 'turn_context') {
      modelId = text(payload.model) || modelId;
      continue;
    }
    const time = iso(row.timestamp);
    if (!time) continue;
    if (row.type === 'assistant') {
      const message = object(row.message);
      const model = text(message.model);
      const usage = object(message.usage);
      if (!model || model === '<synthetic>' || !['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens'].some(key => typeof usage[key] === 'number')) continue;
      const reasoningTokens = Math.min(tokens(usage.output_tokens), tokens(object(usage.output_tokens_details).thinking_tokens));
      const messageId = text(message.id);
      const key = messageId ? `claude:${messageId}:${text(row.requestId)}` : undefined;
      claude.set(key ?? String(position), {
        key, time, providerId: 'claude', modelId: model, inputTokens: tokens(usage.input_tokens),
        outputTokens: tokens(usage.output_tokens) - reasoningTokens, reasoningTokens,
        cacheReadTokens: tokens(usage.cache_read_input_tokens), cacheWriteTokens: tokens(usage.cache_creation_input_tokens),
      });
    } else if (row.type === 'token_usage_record') {
      const usage = getCounts(payload.usage);
      if (!usage) continue;
      hasExplicitRecords = true;
      const responseId = text(payload.response_id);
      const key = responseId ? `codex:${responseId}` : undefined;
      explicit.set(key ?? String(position), { key, time, providerId: 'openai', modelId: text(payload.model) || modelId, ...counts(usage) });
    } else if (row.type === 'event_msg' && payload.type === 'token_count' && !hasExplicitRecords) {
      const info = object(payload.info);
      const total = getCounts(info.total_token_usage);
      const last = getCounts(info.last_token_usage);
      let delta = total ?? last;
      if (total && previous) {
        delta = total.every((value, i) => value >= previous![i]) ? total.map((value, i) => value - previous![i]) : last ?? total;
      }
      if (total) previous = total;
      if (delta?.some(Boolean)) cumulative.push({ time, providerId: 'openai', modelId, ...counts(delta) });
    }
  }
  return Array.from(claude.values()).concat(hasExplicitRecords ? Array.from(explicit.values()) : cumulative);
}

// Import runs entirely in the caller's memory. Raw file content, identities,
// prompts, session IDs and paths are intentionally not part of the returned data.
export function importTokenBarFiles(contents: readonly string[]): { snapshot: TokenBarSnapshot | null; skipped: number } {
  let latestSnapshot: TokenBarSnapshot | null = null;
  const records: LogRecord[] = [];
  const seenInputs = new Set<string>();
  let skipped = 0;

  for (const source of contents) {
    if (seenInputs.has(source)) continue;
    seenInputs.add(source);
    const input = source.trimStart().replace(/^\uFEFF/, '');
    if (!input || input.length > MAX_FILE_BYTES) { skipped++; continue; }
    try {
      const single = JSON.parse(input);
      const snapshot = readTokenBarSnapshot(single);
      if (snapshot) {
        if (!latestSnapshot || snapshot.generatedAt > latestSnapshot.generatedAt) latestSnapshot = snapshot;
        continue;
      }
      if (object(single).schemaVersion) { skipped++; continue; }
    } catch { /* multiple JSONL records */ }
    const rows = parseLog(input);
    if (!rows.length) { skipped++; continue; }
    records.push(...rows);
  }

  // A desktop export can already include the same logs. Never add them
  // together as that would count the same calls twice.
  if (latestSnapshot) return { snapshot: latestSnapshot, skipped };
  if (!records.length) return { snapshot: null, skipped };
  const keyed = new Map<string, LogRecord>();
  const unique: LogRecord[] = [];
  for (const row of records) {
    if (row.key) keyed.set(row.key, row);
    else unique.push(row);
  }
  keyed.forEach(row => { unique.push(row); });
  const generatedAt = unique.reduce((latest, row) => row.time > latest ? row.time : latest, unique[0].time);
  const anchor = Date.parse(generatedAt);
  const buckets = new Map<string, UsageBucket>();
  for (const row of unique) {
    const time = Date.parse(row.time);
    if (time < anchor - 30 * DAY) continue;
    const granularity = time > anchor - 48 * HOUR ? 'hour' : 'day';
    const size = granularity === 'hour' ? HOUR : DAY;
    const bucketStart = new Date(Math.floor(time / size) * size).toISOString();
    const key = JSON.stringify([granularity, bucketStart, row.providerId, row.modelId]);
    const bucket = buckets.get(key) ?? { bucketStart, granularity, providerId: row.providerId, modelId: row.modelId,
      requests: 0, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, reasoningTokens: 0, estimatedApiCostUsd: null };
    for (const field of ['inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens', 'reasoningTokens'] as const) bucket[field] += row[field];
    bucket.requests++;
    buckets.set(key, bucket);
  }
  return { snapshot: { generatedAt, providers: [], usageBuckets: Array.from(buckets.values()) }, skipped };
}

export function tokenCount(row: UsageBucket) {
  return row.inputTokens + row.outputTokens + row.cacheReadTokens + row.cacheWriteTokens + row.reasoningTokens;
}

export function usageCost(row: UsageBucket, prices: Prices): number | null {
  if (row.estimatedApiCostUsd !== null) return row.estimatedApiCostUsd;
  if (!Object.hasOwn(prices, row.modelId)) return null;
  const rate = prices[row.modelId];
  if ((row.cacheReadTokens && rate.cacheRead === null) || (row.cacheWriteTokens && rate.cacheWrite === null)) return null;
  return (row.inputTokens * rate.input + (row.outputTokens + row.reasoningTokens) * rate.output +
    row.cacheReadTokens * (rate.cacheRead ?? 0) + row.cacheWriteTokens * (rate.cacheWrite ?? 0)) / 1e6;
}

export function filterUsage(snapshot: TokenBarSnapshot, days: 1 | 7 | 30, provider: string) {
  const end = Date.parse(snapshot.generatedAt);
  const start = end - days * DAY;
  return snapshot.usageBuckets.filter(row => {
    const time = Date.parse(row.bucketStart);
    const size = row.granularity === 'day' ? DAY : HOUR;
    return (provider === 'all' || row.providerId === provider) &&
      (days !== 1 || row.granularity === 'hour') && time <= end && time + size > start;
  });
}
