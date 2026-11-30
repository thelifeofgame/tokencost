import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeCrossover,
  computeProductionScenarios,
  computeDiffOnlyRows,
  computeHybridRouterSavings,
} from '../src/lib/compare-analytics.ts';

function mockModel(overrides) {
  return {
    modelId: 'm',
    modelName: 'Model',
    providerOrg: 'Test',
    inputPerM: 1,
    outputPerM: 4,
    cachedInputPerM: 0.5,
    cacheDiscountPercent: 50,
    batchDiscountPercent: 50,
    contextWindow: 128000,
    maxOutputTokens: 16384,
    latencyTier: 'standard',
    capabilities: { reasoning: false, vision: true, functionCalling: true, structuredOutputs: true },
    officialDocUrl: 'https://example.com',
    notes: '',
    ...overrides,
  };
}

test('analyzeCrossover calculates exact output-to-input and cache hit crossovers', () => {
  // Model A: cheaper input ($1 vs $2), more expensive output ($10 vs $6) -> crosses at r = (2-1)/(10-6) = 0.25
  const a = mockModel({ modelId: 'a', modelName: 'Model A', inputPerM: 1, outputPerM: 10, cachedInputPerM: 0.5 });
  const b = mockModel({ modelId: 'b', modelName: 'Model B', inputPerM: 2, outputPerM: 6, cachedInputPerM: 0.2 });

  const x = analyzeCrossover(a, b);
  assert.equal(x.outputToInputCrossoverRatio, 0.25);
  assert.equal(x.cheaperAtLowOutputModelId, 'a');
  assert.equal(x.cheaperAtHighOutputModelId, 'b');

  // Input cache crossover: saveA = 0.5, saveB = 1.8 => h* = (1 - 2) / (0.5 - 1.8) = 1 / 1.3 ≈ 0.7692
  assert.ok(x.inputCacheCrossoverHitRate !== null);
  assert.ok(Math.abs(x.inputCacheCrossoverHitRate - 1 / 1.3) < 0.001);
});

test('computeProductionScenarios computes exact 1M and 10M bills', () => {
  const a = mockModel({ modelId: 'a', modelName: 'Model A', inputPerM: 2, outputPerM: 10, cachedInputPerM: 0.2, batchDiscountPercent: 50 });
  const b = mockModel({ modelId: 'b', modelName: 'Model B', inputPerM: 0.5, outputPerM: 2, cachedInputPerM: 0.05, batchDiscountPercent: 0 });
  const scenarios = computeProductionScenarios(a, b);
  assert.equal(scenarios.length, 3);
  // RAG: 8k in ($2/M -> $0.016) + 300 out ($10/M -> $0.003) = $0.019/call => $19,000 for 1M
  assert.ok(Math.abs(scenarios[0].cost1MA - 19000) < 0.01);
  assert.ok(Math.abs(scenarios[0].cost10MA - 190000) < 0.1);
  // Batch: 10k in + 1k out on A ($20 + $10) * 50% batch = $15/1k => $15,000 per 1M
  assert.ok(Math.abs(scenarios[2].cost1MA - 15000) < 0.01);
  // Batch on B (no batch discount): $5 + $2 = $7,000 per 1M
  assert.ok(Math.abs(scenarios[2].cost1MB - 7000) < 0.01);
});

test('computeDiffOnlyRows omits identical specs and computeHybridRouterSavings computes 80/20 split', () => {
  const a = mockModel({ modelId: 'flagship', modelName: 'Flagship', inputPerM: 3, outputPerM: 15, cachedInputPerM: 0.3, contextWindow: 200000 });
  const b = mockModel({ modelId: 'econ', modelName: 'Economy', inputPerM: 0.15, outputPerM: 0.6, cachedInputPerM: 0.075, contextWindow: 200000 });
  const diff = computeDiffOnlyRows(a, b, 'en');
  assert.equal(diff.some((r) => r.key === 'context'), false);
  assert.equal(diff.some((r) => r.key === 'input'), true);

  const router = computeHybridRouterSavings(a, b);
  assert.equal(router.flagshipModelId, 'flagship');
  assert.equal(router.economyModelId, 'econ');
  assert.ok(router.monthlySavingsUsd > 0);
  assert.equal(Number((router.monthlySavingsUsd * 12).toFixed(4)), Number(router.annualSavingsUsd.toFixed(4)));
});
