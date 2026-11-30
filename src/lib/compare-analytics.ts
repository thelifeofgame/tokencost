import type { ModelPricingRule } from '../types/pricing.ts';

export interface CrossoverAnalysis {
  /** Output/input token ratio where uncached cost of A equals B, or null if one dominates */
  outputToInputCrossoverRatio: number | null;
  cheaperAtLowOutputModelId: string;
  cheaperAtHighOutputModelId: string;
  /** Cache hit rate (0..1) where pure input cost crosses over, or null if no crossing in (0,1) */
  inputCacheCrossoverHitRate: number | null;
  /** Cache hit rate (0..1) for RAG 8k in + 300 out where total cost crosses over, or null */
  ragCacheCrossoverHitRate: number | null;
  cheaperUncachedModelId: string;
  cheaperFullCacheModelId: string;
  /** True when both base input and output prices are identical */
  isRateParity: boolean;
  /** Uncached baseline 1k in + 500 out cost per 1M requests */
  usdPer1MReqA: number;
  usdPer1MReqB: number;
  deltaUsdPer1MReq: number;
  deltaPercent: number;
}

export interface ProductionScenarioComparison {
  id: 'rag' | 'coding_agent' | 'batch_offline';
  nameEn: string;
  nameZh: string;
  workloadEn: string;
  workloadZh: string;
  inputTokens: number;
  outputTokens: number;
  cacheHitRate: number;
  batchRate: number;
  cost1MA: number;
  cost1MB: number;
  cost10MA: number;
  cost10MB: number;
  delta1M: number;
  delta10M: number;
  savingsPercent: number;
  winnerModelId: string;
  winnerModelName: string;
}

export interface DiffMatrixRow {
  key: string;
  labelEn: string;
  labelZh: string;
  valA: string;
  valB: string;
  winner: 'a' | 'b' | 'tie';
}

export interface HybridRouterResult {
  flagshipModelId: string;
  flagshipModelName: string;
  economyModelId: string;
  economyModelName: string;
  allFlagshipMonthlyUsd: number;
  hybrid8020MonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  savingsPercent: number;
  calculatorQueryPath: string;
}

export interface PairFaqItem {
  question: string;
  answer: string;
}

export function computeSingleCallCostUsd(
  model: ModelPricingRule,
  params: {
    inputTokens: number;
    outputTokens: number;
    cacheHitRate: number;
    batchRate: number;
    cacheLifetimeMultiplier?: number;
  }
): number {
  const {
    inputTokens,
    outputTokens,
    cacheHitRate,
    batchRate,
    cacheLifetimeMultiplier = 5,
  } = params;

  const isTierExceeded =
    Boolean(model.tierThreshold && model.tierInputPerM) &&
    inputTokens > (model.tierThreshold ?? Infinity);

  const effectiveInputPerM =
    isTierExceeded && model.tierInputPerM ? model.tierInputPerM : model.inputPerM;
  const effectiveOutputPerM =
    isTierExceeded && model.tierOutputPerM ? model.tierOutputPerM : model.outputPerM;
  const effectiveCacheReadPerM =
    isTierExceeded && model.tierInputPerM
      ? model.tierInputPerM * (1 - model.cacheDiscountPercent / 100)
      : model.cachedInputPerM;

  const missCost = ((inputTokens * (1 - cacheHitRate)) / 1_000_000) * effectiveInputPerM;
  const hitCost = ((inputTokens * cacheHitRate) / 1_000_000) * effectiveCacheReadPerM;

  let amortizedWriteCost = 0;
  if (model.cacheWritePerM && model.cacheWritePerM > effectiveInputPerM && cacheHitRate > 0) {
    const surcharge =
      (model.cacheWritePerM - effectiveInputPerM) / Math.max(1, cacheLifetimeMultiplier);
    amortizedWriteCost = (inputTokens / 1_000_000) * surcharge;
  }

  const outputCost = (outputTokens / 1_000_000) * effectiveOutputPerM;
  const subtotal = missCost + hitCost + amortizedWriteCost + outputCost;
  const batchFactor = model.batchDiscountPercent > 0 ? model.batchDiscountPercent / 100 : 0;
  return subtotal * (1 - batchRate * batchFactor);
}

export function analyzeCrossover(a: ModelPricingRule, b: ModelPricingRule): CrossoverAnalysis {
  // Output/input ratio crossover: I_A + r*O_A = I_B + r*O_B => r* = (I_A - I_B) / (O_B - O_A)
  const dIn = a.inputPerM - b.inputPerM;
  const dOut = b.outputPerM - a.outputPerM;
  let outputToInputCrossoverRatio: number | null = null;
  if (dIn !== 0 && dOut !== 0 && (dIn > 0) === (dOut > 0)) {
    const r = dIn / dOut;
    if (Number.isFinite(r) && r > 0 && r < 1000) {
      outputToInputCrossoverRatio = Number(r.toFixed(3));
    }
  }

  const cheaperAtLowOutputModelId = a.inputPerM <= b.inputPerM ? a.modelId : b.modelId;
  const cheaperAtHighOutputModelId = a.outputPerM <= b.outputPerM ? a.modelId : b.modelId;

  // Pure input cache crossover: (I_A - I_B) / ((I_A - C_A) - (I_B - C_B))
  const saveA = a.inputPerM - a.cachedInputPerM;
  const saveB = b.inputPerM - b.cachedInputPerM;
  const denomInputCache = saveA - saveB;
  let inputCacheCrossoverHitRate: number | null = null;
  if (denomInputCache !== 0) {
    const h = (a.inputPerM - b.inputPerM) / denomInputCache;
    if (Number.isFinite(h) && h > 0.005 && h < 0.995) {
      inputCacheCrossoverHitRate = Number(h.toFixed(4));
    }
  }

  // RAG 8k input + 300 output cache crossover:
  // Cost(h) = 8*(1-h)*I + 8*h*C + 0.3*O = (8*I + 0.3*O) - 8*(I - C)*h
  const rag0A = 8 * a.inputPerM + 0.3 * a.outputPerM;
  const rag0B = 8 * b.inputPerM + 0.3 * b.outputPerM;
  const ragDenom = 8 * (saveA - saveB);
  let ragCacheCrossoverHitRate: number | null = null;
  if (ragDenom !== 0) {
    const hRag = (rag0A - rag0B) / ragDenom;
    if (Number.isFinite(hRag) && hRag > 0.005 && hRag < 0.995) {
      ragCacheCrossoverHitRate = Number(hRag.toFixed(4));
    }
  }

  // Canonical baseline: 1k input + 500 output per call at 1M calls
  const usdPer1MReqA =
    computeSingleCallCostUsd(a, { inputTokens: 1000, outputTokens: 500, cacheHitRate: 0, batchRate: 0 }) *
    1_000_000;
  const usdPer1MReqB =
    computeSingleCallCostUsd(b, { inputTokens: 1000, outputTokens: 500, cacheHitRate: 0, batchRate: 0 }) *
    1_000_000;
  const deltaUsdPer1MReq = Math.abs(usdPer1MReqA - usdPer1MReqB);
  const max1M = Math.max(usdPer1MReqA, usdPer1MReqB);
  const deltaPercent = max1M > 0 ? Number(((deltaUsdPer1MReq / max1M) * 100).toFixed(1)) : 0;

  const fullCacheA = computeSingleCallCostUsd(a, {
    inputTokens: 8000,
    outputTokens: 300,
    cacheHitRate: 1,
    batchRate: 0,
  });
  const fullCacheB = computeSingleCallCostUsd(b, {
    inputTokens: 8000,
    outputTokens: 300,
    cacheHitRate: 1,
    batchRate: 0,
  });

  return {
    outputToInputCrossoverRatio,
    cheaperAtLowOutputModelId,
    cheaperAtHighOutputModelId,
    inputCacheCrossoverHitRate,
    ragCacheCrossoverHitRate,
    cheaperUncachedModelId: usdPer1MReqA <= usdPer1MReqB ? a.modelId : b.modelId,
    cheaperFullCacheModelId: fullCacheA <= fullCacheB ? a.modelId : b.modelId,
    isRateParity: a.inputPerM === b.inputPerM && a.outputPerM === b.outputPerM,
    usdPer1MReqA,
    usdPer1MReqB,
    deltaUsdPer1MReq,
    deltaPercent,
  };
}

export function computeProductionScenarios(
  a: ModelPricingRule,
  b: ModelPricingRule
): ProductionScenarioComparison[] {
  const specs: Array<{
    id: ProductionScenarioComparison['id'];
    nameEn: string;
    nameZh: string;
    workloadEn: string;
    workloadZh: string;
    inputTokens: number;
    outputTokens: number;
    cacheHitRate: number;
    batchRate: number;
  }> = [
    {
      id: 'rag',
      nameEn: 'RAG Customer Support',
      nameZh: 'RAG 智能客服检索',
      workloadEn: '8k input + 300 output tokens, 0% cache (uncached knowledge chunks)',
      workloadZh: '每次 8k 输入 + 300 输出 Token（0% 缓存命中，实时知识库检索）',
      inputTokens: 8000,
      outputTokens: 300,
      cacheHitRate: 0,
      batchRate: 0,
    },
    {
      id: 'coding_agent',
      nameEn: 'Coding Agent Loop',
      nameZh: 'AI Coding Agent 迭代循环',
      workloadEn: '40k cached input + 2k output tokens (100% prefix cache hit)',
      workloadZh: '每次 40k 缓存输入 + 2k 输出 Token（100% 前缀缓存命中，含写入摊销）',
      inputTokens: 40000,
      outputTokens: 2000,
      cacheHitRate: 1.0,
      batchRate: 0,
    },
    {
      id: 'batch_offline',
      nameEn: 'Batch Offline Processing',
      nameZh: '大规模异步离线批处理',
      workloadEn: '10k input + 1k output tokens, 100% Batch API queue',
      workloadZh: '每次 10k 输入 + 1k 输出 Token（100% Batch 离线队列折扣）',
      inputTokens: 10000,
      outputTokens: 1000,
      cacheHitRate: 0,
      batchRate: 1.0,
    },
  ];

  return specs.map((s) => {
    const unitA = computeSingleCallCostUsd(a, s);
    const unitB = computeSingleCallCostUsd(b, s);
    const cost1MA = unitA * 1_000_000;
    const cost1MB = unitB * 1_000_000;
    const cost10MA = cost1MA * 10;
    const cost10MB = cost1MB * 10;
    const delta1M = Math.abs(cost1MA - cost1MB);
    const delta10M = Math.abs(cost10MA - cost10MB);
    const max1M = Math.max(cost1MA, cost1MB);
    const savingsPercent = max1M > 0 ? Number(((delta1M / max1M) * 100).toFixed(1)) : 0;
    const aWins = cost1MA <= cost1MB;

    return {
      id: s.id,
      nameEn: s.nameEn,
      nameZh: s.nameZh,
      workloadEn: s.workloadEn,
      workloadZh: s.workloadZh,
      inputTokens: s.inputTokens,
      outputTokens: s.outputTokens,
      cacheHitRate: s.cacheHitRate,
      batchRate: s.batchRate,
      cost1MA,
      cost1MB,
      cost10MA,
      cost10MB,
      delta1M,
      delta10M,
      savingsPercent,
      winnerModelId: aWins ? a.modelId : b.modelId,
      winnerModelName: aWins ? a.modelName : b.modelName,
    };
  });
}

function fmtUsdRate(v: number): string {
  if (v === 0) return '$0.00';
  if (v < 0.01) return `$${Number(v.toFixed(4))}`;
  if (v < 1) return `$${Number(v.toFixed(3))}`;
  return `$${v.toFixed(2)}`;
}

export function computeDiffOnlyRows(
  a: ModelPricingRule,
  b: ModelPricingRule,
  locale: string = 'en'
): DiffMatrixRow[] {
  const isZh = locale === 'zh-CN' || locale === 'zh-TW';
  const rows: DiffMatrixRow[] = [];

  if (a.inputPerM !== b.inputPerM) {
    rows.push({
      key: 'input',
      labelEn: 'Uncached Input ($/1M)',
      labelZh: '标准输入单价 ($/1M)',
      valA: fmtUsdRate(a.inputPerM),
      valB: fmtUsdRate(b.inputPerM),
      winner: a.inputPerM < b.inputPerM ? 'a' : 'b',
    });
  }

  if (a.outputPerM !== b.outputPerM) {
    rows.push({
      key: 'output',
      labelEn: 'Output ($/1M)',
      labelZh: '输出单价 ($/1M)',
      valA: fmtUsdRate(a.outputPerM),
      valB: fmtUsdRate(b.outputPerM),
      winner: a.outputPerM < b.outputPerM ? 'a' : 'b',
    });
  }

  if (a.cachedInputPerM !== b.cachedInputPerM || a.cacheDiscountPercent !== b.cacheDiscountPercent) {
    rows.push({
      key: 'cache',
      labelEn: 'Cached Read ($/1M)',
      labelZh: '缓存读取 ($/1M)',
      valA: `${fmtUsdRate(a.cachedInputPerM)} (-${a.cacheDiscountPercent}%)`,
      valB: `${fmtUsdRate(b.cachedInputPerM)} (-${b.cacheDiscountPercent}%)`,
      winner:
        a.cachedInputPerM !== b.cachedInputPerM
          ? a.cachedInputPerM < b.cachedInputPerM
            ? 'a'
            : 'b'
          : 'tie',
    });
  }

  if ((a.cacheWritePerM ?? null) !== (b.cacheWritePerM ?? null)) {
    rows.push({
      key: 'cache_write',
      labelEn: 'Cache Write Surcharge',
      labelZh: '缓存写入附加费',
      valA: a.cacheWritePerM != null ? `${fmtUsdRate(a.cacheWritePerM)}/M` : isZh ? '无附加费' : 'No surcharge',
      valB: b.cacheWritePerM != null ? `${fmtUsdRate(b.cacheWritePerM)}/M` : isZh ? '无附加费' : 'No surcharge',
      winner:
        a.cacheWritePerM == null && b.cacheWritePerM != null
          ? 'a'
          : b.cacheWritePerM == null && a.cacheWritePerM != null
            ? 'b'
            : (a.cacheWritePerM ?? 0) < (b.cacheWritePerM ?? 0)
              ? 'a'
              : 'b',
    });
  }

  if (a.batchDiscountPercent !== b.batchDiscountPercent) {
    rows.push({
      key: 'batch',
      labelEn: 'Batch API Discount',
      labelZh: 'Batch 异步折扣',
      valA: a.batchDiscountPercent > 0 ? `-${a.batchDiscountPercent}%` : isZh ? '不支持' : 'None',
      valB: b.batchDiscountPercent > 0 ? `-${b.batchDiscountPercent}%` : isZh ? '不支持' : 'None',
      winner: a.batchDiscountPercent > b.batchDiscountPercent ? 'a' : 'b',
    });
  }

  if (a.contextWindow !== b.contextWindow) {
    rows.push({
      key: 'context',
      labelEn: 'Context Window',
      labelZh: '上下文窗口',
      valA: `${(a.contextWindow / 1000).toLocaleString()}k`,
      valB: `${(b.contextWindow / 1000).toLocaleString()}k`,
      winner: a.contextWindow > b.contextWindow ? 'a' : 'b',
    });
  }

  if (a.maxOutputTokens !== b.maxOutputTokens) {
    rows.push({
      key: 'max_output',
      labelEn: 'Max Output Limit',
      labelZh: '单次最大输出',
      valA: `${a.maxOutputTokens.toLocaleString()} tok`,
      valB: `${b.maxOutputTokens.toLocaleString()} tok`,
      winner: a.maxOutputTokens > b.maxOutputTokens ? 'a' : 'b',
    });
  }

  const aaA = a.benchmarks?.intelligenceIndex;
  const aaB = b.benchmarks?.intelligenceIndex;
  if ((aaA != null || aaB != null) && aaA !== aaB) {
    rows.push({
      key: 'aa_index',
      labelEn: 'AA Intelligence Index',
      labelZh: 'AA 智能指数',
      valA: aaA != null ? `${aaA.toFixed(1)}` : '—',
      valB: aaB != null ? `${aaB.toFixed(1)}` : '—',
      winner: aaA != null && aaB != null ? (aaA > aaB ? 'a' : 'b') : aaA != null ? 'a' : 'b',
    });
  }

  const tpsA = a.benchmarks?.avgThroughputTokS;
  const tpsB = b.benchmarks?.avgThroughputTokS;
  if ((tpsA != null || tpsB != null) && tpsA !== tpsB) {
    rows.push({
      key: 'tps',
      labelEn: 'Throughput (tok/s)',
      labelZh: '生成吞吐 (tok/s)',
      valA: tpsA != null ? `${tpsA} t/s` : '—',
      valB: tpsB != null ? `${tpsB} t/s` : '—',
      winner: tpsA != null && tpsB != null ? (tpsA > tpsB ? 'a' : 'b') : tpsA != null ? 'a' : 'b',
    });
  }

  if (Boolean(a.tierThreshold) !== Boolean(b.tierThreshold) || a.tierThreshold !== b.tierThreshold) {
    rows.push({
      key: 'tier_escalation',
      labelEn: 'Long-Context Tier Rule',
      labelZh: '长上下文阶梯涨价',
      valA: a.tierThreshold
        ? `>${Math.round(a.tierThreshold / 1000)}k: ${fmtUsdRate(a.tierInputPerM ?? a.inputPerM)}/${fmtUsdRate(a.tierOutputPerM ?? a.outputPerM)}`
        : isZh
          ? '全程平坦单价'
          : 'Flat pricing',
      valB: b.tierThreshold
        ? `>${Math.round(b.tierThreshold / 1000)}k: ${fmtUsdRate(b.tierInputPerM ?? b.inputPerM)}/${fmtUsdRate(b.tierOutputPerM ?? b.outputPerM)}`
        : isZh
          ? '全程平坦单价'
          : 'Flat pricing',
      winner: !a.tierThreshold && b.tierThreshold ? 'a' : !b.tierThreshold && a.tierThreshold ? 'b' : 'tie',
    });
  }

  if (a.capabilities.reasoning !== b.capabilities.reasoning) {
    rows.push({
      key: 'reasoning',
      labelEn: 'Native Reasoning (CoT)',
      labelZh: '原生思维链推理',
      valA: a.capabilities.reasoning ? (isZh ? '支持' : 'Yes') : isZh ? '标准对话' : 'No',
      valB: b.capabilities.reasoning ? (isZh ? '支持' : 'Yes') : isZh ? '标准对话' : 'No',
      winner: a.capabilities.reasoning ? 'a' : 'b',
    });
  }

  if (a.capabilities.vision !== b.capabilities.vision) {
    rows.push({
      key: 'vision',
      labelEn: 'Multimodal Vision',
      labelZh: '多模态视觉理解',
      valA: a.capabilities.vision ? (isZh ? '支持' : 'Yes') : isZh ? '仅文本' : 'Text only',
      valB: b.capabilities.vision ? (isZh ? '支持' : 'Yes') : isZh ? '仅文本' : 'Text only',
      winner: a.capabilities.vision ? 'a' : 'b',
    });
  }

  if (rows.length === 0) {
    rows.push({
      key: 'input',
      labelEn: 'Input / Output ($/1M)',
      labelZh: '输入 / 输出 ($/1M)',
      valA: `${fmtUsdRate(a.inputPerM)} / ${fmtUsdRate(a.outputPerM)}`,
      valB: `${fmtUsdRate(b.inputPerM)} / ${fmtUsdRate(b.outputPerM)}`,
      winner: 'tie',
    });
  }

  return rows;
}

export function computeHybridRouterSavings(
  a: ModelPricingRule,
  b: ModelPricingRule
): HybridRouterResult {
  const unitParams = { inputTokens: 4000, outputTokens: 500, cacheHitRate: 0.5, batchRate: 0 };
  const cost1MA = computeSingleCallCostUsd(a, unitParams) * 1_000_000;
  const cost1MB = computeSingleCallCostUsd(b, unitParams) * 1_000_000;

  const aIsFlagship = cost1MA >= cost1MB;
  const flagship = aIsFlagship ? a : b;
  const economy = aIsFlagship ? b : a;
  const allFlagshipMonthlyUsd = Math.max(cost1MA, cost1MB);
  const economyMonthlyUsd = Math.min(cost1MA, cost1MB);
  const hybrid8020MonthlyUsd = 0.8 * economyMonthlyUsd + 0.2 * allFlagshipMonthlyUsd;
  const monthlySavingsUsd = Math.max(0, allFlagshipMonthlyUsd - hybrid8020MonthlyUsd);
  const annualSavingsUsd = monthlySavingsUsd * 12;
  const savingsPercent =
    allFlagshipMonthlyUsd > 0
      ? Number(((monthlySavingsUsd / allFlagshipMonthlyUsd) * 100).toFixed(1))
      : 0;

  return {
    flagshipModelId: flagship.modelId,
    flagshipModelName: flagship.modelName,
    economyModelId: economy.modelId,
    economyModelName: economy.modelName,
    allFlagshipMonthlyUsd,
    hybrid8020MonthlyUsd,
    monthlySavingsUsd,
    annualSavingsUsd,
    savingsPercent,
    calculatorQueryPath: `/calculator/?reqs=1000000&in=4000&out=500&cache=50&model=${encodeURIComponent(flagship.modelId)}`,
  };
}

export function buildPairExecutiveBullets(
  a: ModelPricingRule,
  b: ModelPricingRule,
  crossover: CrossoverAnalysis,
  scenarios: ProductionScenarioComparison[],
  locale: string
): string[] {
  const isZh = locale === 'zh-CN' || locale === 'zh-TW';
  const bullets: string[] = [];

  const inRatio =
    a.inputPerM > 0 && b.inputPerM > 0
      ? Math.max(a.inputPerM, b.inputPerM) / Math.min(a.inputPerM, b.inputPerM)
      : 1;
  const outRatio =
    a.outputPerM > 0 && b.outputPerM > 0
      ? Math.max(a.outputPerM, b.outputPerM) / Math.min(a.outputPerM, b.outputPerM)
      : 1;

  if (isZh) {
    if (crossover.isRateParity) {
      bullets.push(
        `${a.modelName}（${a.modelId}）与 ${b.modelName}（${b.modelId}）基础输入/输出定价完全持平（${fmtUsdRate(a.inputPerM)}/${fmtUsdRate(a.outputPerM)}），核心分化体现在缓存写入费、上下文上限与基准性能。`
      );
    } else {
      const cheapIn = a.inputPerM <= b.inputPerM ? a : b;
      const priceyIn = a.inputPerM <= b.inputPerM ? b : a;
      const cheapOut = a.outputPerM <= b.outputPerM ? a : b;
      bullets.push(
        `单价倍率：${cheapIn.modelName} 输入（${fmtUsdRate(cheapIn.inputPerM)}/M）比 ${priceyIn.modelName}（${fmtUsdRate(priceyIn.inputPerM)}/M）低 ${inRatio.toFixed(1)}×；输出侧 ${cheapOut.modelName} 标价 ${fmtUsdRate(cheapOut.outputPerM)}/M（${outRatio.toFixed(1)}× 价差）。`
      );
    }

    const coding = scenarios[1];
    if (a.cacheWritePerM || b.cacheWritePerM) {
      const writeModel = a.cacheWritePerM ? a : b;
      const noWriteModel = a.cacheWritePerM ? b : a;
      bullets.push(
        `缓存写入惩罚：${writeModel.modelName} 首次缓存写入需 ${fmtUsdRate(writeModel.cacheWritePerM ?? writeModel.inputPerM)}/M，而 ${noWriteModel.modelName} 为零写入加价；在 40k 长前缀 Coding Agent 中，${coding.winnerModelName} 百万次月账单低 $${coding.delta1M.toLocaleString('en-US', { maximumFractionDigits: 0 })}。`
      );
    }

    if (a.contextWindow !== b.contextWindow) {
      const wider = a.contextWindow > b.contextWindow ? a : b;
      const narrower = a.contextWindow > b.contextWindow ? b : a;
      bullets.push(
        `上下文容量：${wider.modelName} 支持 ${(wider.contextWindow / 1000).toLocaleString()}k 窗口，比 ${narrower.modelName}（${(narrower.contextWindow / 1000).toLocaleString()}k）高出 ${(wider.contextWindow / Math.max(1, narrower.contextWindow)).toFixed(1)}×，适合超长代码库与多文档 RAG。`
      );
    }

    const aaA = a.benchmarks?.intelligenceIndex;
    const aaB = b.benchmarks?.intelligenceIndex;
    const tpsA = a.benchmarks?.avgThroughputTokS;
    const tpsB = b.benchmarks?.avgThroughputTokS;
    if (aaA != null && aaB != null) {
      const smart = aaA >= aaB ? a : b;
      const other = aaA >= aaB ? b : a;
      const speedNote =
        tpsA != null && tpsB != null
          ? `；吞吐实测 ${a.modelName} 为 ${tpsA} tok/s，${b.modelName} 为 ${tpsB} tok/s`
          : '';
      bullets.push(
        `智商与速度权衡：${smart.modelName} 的 AA Intelligence Index 为 ${Math.max(aaA, aaB).toFixed(1)}，领先 ${other.modelName}（${Math.min(aaA, aaB).toFixed(1)}）${Math.abs(aaA - aaB).toFixed(1)} 分${speedNote}。`
      );
    }
    return bullets;
  }

  if (crossover.isRateParity) {
    bullets.push(
      `${a.modelName} (${a.modelId}) and ${b.modelName} (${b.modelId}) share identical base token rates (${fmtUsdRate(a.inputPerM)} in / ${fmtUsdRate(a.outputPerM)} out); total spend diverges via cache write surcharges, batch rules, and context ceiling.`
    );
  } else {
    const cheapIn = a.inputPerM <= b.inputPerM ? a : b;
    const priceyIn = a.inputPerM <= b.inputPerM ? b : a;
    const cheapOut = a.outputPerM <= b.outputPerM ? a : b;
    bullets.push(
      `Unit price spread: ${cheapIn.modelName} (${fmtUsdRate(cheapIn.inputPerM)}/M in) undercuts ${priceyIn.modelName} (${fmtUsdRate(priceyIn.inputPerM)}/M) by ${inRatio.toFixed(1)}x on input, while ${cheapOut.modelName} sets the output floor at ${fmtUsdRate(cheapOut.outputPerM)}/M (${outRatio.toFixed(1)}x spread).`
    );
  }

  const coding = scenarios[1];
  if (a.cacheWritePerM || b.cacheWritePerM) {
    const writeModel = a.cacheWritePerM ? a : b;
    const noWriteModel = a.cacheWritePerM ? b : a;
    bullets.push(
      `Cache write tax: ${writeModel.modelName} bills ${fmtUsdRate(writeModel.cacheWritePerM ?? writeModel.inputPerM)}/M on initial prefix writes whereas ${noWriteModel.modelName} avoids write surcharges — yielding a $${coding.delta1M.toLocaleString('en-US', { maximumFractionDigits: 0 })}/mo lead for ${coding.winnerModelName} across 1M 40k-token Coding Agent runs.`
    );
  }

  if (a.contextWindow !== b.contextWindow) {
    const wider = a.contextWindow > b.contextWindow ? a : b;
    const narrower = a.contextWindow > b.contextWindow ? b : a;
    bullets.push(
      `Context headroom: ${wider.modelName} accepts ${(wider.contextWindow / 1000).toLocaleString()}k tokens versus ${(narrower.contextWindow / 1000).toLocaleString()}k on ${narrower.modelName} (${(wider.contextWindow / Math.max(1, narrower.contextWindow)).toFixed(1)}x capacity for mono-repo diffs).`
    );
  }

  const aaA = a.benchmarks?.intelligenceIndex;
  const aaB = b.benchmarks?.intelligenceIndex;
  const tpsA = a.benchmarks?.avgThroughputTokS;
  const tpsB = b.benchmarks?.avgThroughputTokS;
  if (aaA != null && aaB != null) {
    const smart = aaA >= aaB ? a : b;
    const other = aaA >= aaB ? b : a;
    const speedNote =
      tpsA != null && tpsB != null
        ? `, while streaming throughput measures ${tpsA} tok/s (${a.modelId}) vs ${tpsB} tok/s (${b.modelId})`
        : '';
    bullets.push(
      `Quality vs speed: ${smart.modelName} scores ${Math.max(aaA, aaB).toFixed(1)} on the AA Intelligence Index (+${Math.abs(aaA - aaB).toFixed(1)} over ${other.modelName} at ${Math.min(aaA, aaB).toFixed(1)})${speedNote}.`
    );
  }

  return bullets;
}

export function buildPairSpecificFaqs(
  a: ModelPricingRule,
  b: ModelPricingRule,
  crossover: CrossoverAnalysis,
  scenarios: ProductionScenarioComparison[],
  router: HybridRouterResult,
  locale: string
): PairFaqItem[] {
  const isZh = locale === 'zh-CN' || locale === 'zh-TW';
  const rag = scenarios[0];
  const agent = scenarios[1];

  const aaA = a.benchmarks?.intelligenceIndex;
  const aaB = b.benchmarks?.intelligenceIndex;
  const tpsA = a.benchmarks?.avgThroughputTokS;
  const tpsB = b.benchmarks?.avgThroughputTokS;

  if (isZh) {
    const q1 = `${a.modelName} 与 ${b.modelName} 的成本分界线在哪里？`;
    const a1 = crossover.isRateParity
      ? `${a.modelName} 与 ${b.modelName} 基础单价同为 ${fmtUsdRate(a.inputPerM)}/M 输入与 ${fmtUsdRate(a.outputPerM)}/M 输出，按 1k+500 无缓存基准两者每百万次均约为 $${crossover.usdPer1MReqA.toFixed(0)}；开启长前缀缓存后差异主要来自写入附加费。`
      : crossover.outputToInputCrossoverRatio != null
        ? `当单次调用的「输出/输入 Token 比」达到 ${crossover.outputToInputCrossoverRatio}:1 时两者未缓存成本持平；低于该比例时 ${(crossover.cheaperAtLowOutputModelId === a.modelId ? a : b).modelName} 更省，高于该比例时 ${(crossover.cheaperAtHighOutputModelId === a.modelId ? a : b).modelName} 占优。按 1k 输入 + 500 输出估算，每百万次调用相差 $${crossover.deltaUsdPer1MReq.toFixed(2)}（${crossover.deltaPercent}%）。`
        : `${(crossover.cheaperUncachedModelId === a.modelId ? a : b).modelName} 在输入（${fmtUsdRate((crossover.cheaperUncachedModelId === a.modelId ? a : b).inputPerM)}/M）与输出（${fmtUsdRate((crossover.cheaperUncachedModelId === a.modelId ? a : b).outputPerM)}/M）双维度全面领先；按百万次标准请求计，每月相差 $${crossover.deltaUsdPer1MReq.toFixed(2)}（-${crossover.deltaPercent}%）。`;

    const q2 = `在百万级 RAG 与 Coding Agent 场景下，${a.modelName} vs ${b.modelName} 账单差多少？`;
    const a2 = `在 100 万次 RAG（8k 输入 + 300 输出）场景下，${rag.winnerModelName} 每月可节省 $${rag.delta1M.toLocaleString('en-US', { maximumFractionDigits: 0 })}（-${rag.savingsPercent}%）；在 100 万次 Coding Agent（40k 缓存输入 + 2k 输出）场景下，${agent.winnerModelName} 领先 $${agent.delta1M.toLocaleString('en-US', { maximumFractionDigits: 0 })}（-${agent.savingsPercent}%）。`;

    const q3 = `将 80% 流量从 ${router.flagshipModelName} 路由至 ${router.economyModelName} 能省多少？`;
    const a3 = `以每月 100 万次请求（4k 输入 / 500 输出 / 50% 缓存命中）为例，全量使用 ${router.flagshipModelName} 需 $${router.allFlagshipMonthlyUsd.toFixed(2)}/月；采用 80/20 混合路由降至 $${router.hybrid8020MonthlyUsd.toFixed(2)}/月，年化节省 $${router.annualSavingsUsd.toFixed(2)}（-${router.savingsPercent}%）。`;

    const q4 = `${a.modelName} 和 ${b.modelName} 在上下文窗口与实测性能上怎么选？`;
    const a4 = `${a.modelName} 提供 ${(a.contextWindow / 1000).toLocaleString()}k 上下文与 ${a.maxOutputTokens.toLocaleString()} 最大输出${aaA != null ? `（AA 指数 ${aaA.toFixed(1)}）` : ''}${tpsA != null ? `、约 ${tpsA} tok/s` : ''}；${b.modelName} 提供 ${(b.contextWindow / 1000).toLocaleString()}k 上下文与 ${b.maxOutputTokens.toLocaleString()} 最大输出${aaB != null ? `（AA 指数 ${aaB.toFixed(1)}）` : ''}${tpsB != null ? `、约 ${tpsB} tok/s` : ''}。`;

    return [
      { question: q1, answer: a1 },
      { question: q2, answer: a2 },
      { question: q3, answer: a3 },
      { question: q4, answer: a4 },
    ];
  }

  const q1 = `Where is the exact break-even point between ${a.modelName} and ${b.modelName}?`;
  const a1 = crossover.isRateParity
    ? `${a.modelName} and ${b.modelName} tie at ${fmtUsdRate(a.inputPerM)}/M input and ${fmtUsdRate(a.outputPerM)}/M output ($${crossover.usdPer1MReqA.toFixed(0)} per 1M uncached 1k+500 calls). Spend diverges once prompt caching write surcharges or context tiers engage.`
    : crossover.outputToInputCrossoverRatio != null
      ? `Uncached spend crosses over at an output-to-input ratio of ${crossover.outputToInputCrossoverRatio}:1. Below that ratio ${(crossover.cheaperAtLowOutputModelId === a.modelId ? a : b).modelName} wins; above it ${(crossover.cheaperAtHighOutputModelId === a.modelId ? a : b).modelName} costs less. On a 1k-in / 500-out baseline, the spread is $${crossover.deltaUsdPer1MReq.toFixed(2)} per 1M calls (${crossover.deltaPercent}%).`
      : `${(crossover.cheaperUncachedModelId === a.modelId ? a : b).modelName} holds a structural price lead on both input (${fmtUsdRate((crossover.cheaperUncachedModelId === a.modelId ? a : b).inputPerM)}/M) and output (${fmtUsdRate((crossover.cheaperUncachedModelId === a.modelId ? a : b).outputPerM)}/M), saving $${crossover.deltaUsdPer1MReq.toFixed(2)} per 1M baseline calls (${crossover.deltaPercent}%).`;

  const q2 = `How do ${a.modelName} and ${b.modelName} compare at 1M calls/mo for RAG vs Coding Agents?`;
  const a2 = `For 1M RAG queries (8k in / 300 out, uncached), ${rag.winnerModelName} saves $${rag.delta1M.toLocaleString('en-US', { maximumFractionDigits: 0 })}/mo (-${rag.savingsPercent}%). For 1M Coding Agent loops (40k cached in / 2k out), ${agent.winnerModelName} wins by $${agent.delta1M.toLocaleString('en-US', { maximumFractionDigits: 0 })}/mo (-${agent.savingsPercent}%).`;

  const q3 = `How much does an 80/20 hybrid router cut ${router.flagshipModelName} spend?`;
  const a3 = `Routing 80% of 4k-in/500-out (50% cached) volume to ${router.economyModelName} and reserving 20% for ${router.flagshipModelName} drops monthly spend from $${router.allFlagshipMonthlyUsd.toFixed(2)} to $${router.hybrid8020MonthlyUsd.toFixed(2)} — saving $${router.annualSavingsUsd.toFixed(2)}/year (-${router.savingsPercent}%).`;

  const q4 = `How do ${a.modelName} and ${b.modelName} compare on context limit, intelligence score, and throughput?`;
  const a4 = `${a.modelName} pairs a ${(a.contextWindow / 1000).toLocaleString()}k context window and ${a.maxOutputTokens.toLocaleString()} max output${aaA != null ? ` (AA Index ${aaA.toFixed(1)})` : ''}${tpsA != null ? ` at ${tpsA} tok/s` : ''}, while ${b.modelName} offers ${(b.contextWindow / 1000).toLocaleString()}k context and ${b.maxOutputTokens.toLocaleString()} max output${aaB != null ? ` (AA Index ${aaB.toFixed(1)})` : ''}${tpsB != null ? ` at ${tpsB} tok/s` : ''}.`;

  return [
    { question: q1, answer: a1 },
    { question: q2, answer: a2 },
    { question: q3, answer: a3 },
    { question: q4, answer: a4 },
  ];
}
