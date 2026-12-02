import assert from 'node:assert/strict';
import test from 'node:test';
import { effectiveCatalogUpdatedAt, resolveEffectivePricing } from '../src/lib/effective-pricing.mjs';
import { DEFAULT_SCENARIO, decodeScenario, hasScenarioQuery, scenarioHref } from '../src/lib/scenarios.ts';
import { pickSubscription } from '../src/lib/subscription-picker.ts';
import { estimateUsageCost, parseUsageCsv, summarizeUsage, USAGE_CSV_HEADER } from '../src/lib/usage-bill.ts';

test('scheduled pricing changes apply at the published UTC cutoff and advance the feed only once', () => {
  const carbon = {
    inputPerM: 2, outputPerM: 10, cachedInputPerM: 0.1, batchDiscountPercent: 50,
    effectiveChangeDate: '2026-12-01',
    priceAfterChange: { inputPerM: 4, outputPerM: 20, cachedInputPerM: 0.2, batchInputPerM: 2 },
  };
  const catalog = { lastUpdated: '2026-11-30T01:00:00Z', models: [carbon] };
  const start = Date.parse(carbon.effectiveChangeDate);
  const before = new Date(start - 1).toISOString();
  const after = new Date(start).toISOString();
  assert.equal(resolveEffectivePricing(carbon, before), carbon);
  const live = resolveEffectivePricing(carbon, after);
  assert.equal(live.inputPerM, carbon.priceAfterChange.inputPerM);
  assert.equal(live.outputPerM, carbon.priceAfterChange.outputPerM);
  assert.equal(live.cachedInputPerM, carbon.priceAfterChange.cachedInputPerM);
  assert.equal(live.batchDiscountPercent, 50);
  assert.ok(Date.parse(effectiveCatalogUpdatedAt(catalog, before)) < start);
  assert.equal(effectiveCatalogUpdatedAt(catalog, after), after);
  assert.equal(effectiveCatalogUpdatedAt(catalog, new Date(start + 3600000).toISOString()), after);
});

test('zero-value rate updates are preserved and changes with invalid dates stay inactive', () => {
  const rate = {
    inputPerM: 2, outputPerM: 4, cachedInputPerM: 1, batchDiscountPercent: 0,
    effectiveChangeDate: '2026-12-01', priceAfterChange: { inputPerM: 2, outputPerM: 0, cachedInputPerM: 0 },
  };
  const asOf = '2026-12-01T00:00:00.000Z';
  const live = resolveEffectivePricing(rate, asOf);
  assert.equal(live.outputPerM, 0);
  assert.equal(live.cachedInputPerM, 0);
  assert.equal(live.cacheDiscountPercent, 100);
  assert.equal(resolveEffectivePricing({ ...rate, effectiveChangeDate: 'invalid' }, asOf).outputPerM, 4);
});

test('scenario links preserve destination query and the full workload', () => {
  const scenario = {
    ...DEFAULT_SCENARIO,
    params: { ...DEFAULT_SCENARIO.params, monthlyRequests: 32001, inputTokens: 256000, pricingWindow: 'off_peak', cacheLifetimeMultiplier: 18 },
  };
  const target = '/compare/view/?slug=gpt-4o-vs-o1#simulation';
  const url = new URL(scenarioHref(target, scenario), 'https://tokencostsai.com');
  assert.equal(url.searchParams.get('slug'), 'gpt-4o-vs-o1');
  assert.equal(url.hash, '#simulation');
  assert.equal(hasScenarioQuery(new URLSearchParams('slug=gpt-4o-vs-o1&utm_source=digest')), false);
  assert.equal(hasScenarioQuery(url.searchParams), true);
  assert.deepEqual(decodeScenario(url.searchParams), scenario);
});

test('the mainland recommendation uses verified CNY plans and never uses dollar rates to satisfy a yuan cap', () => {
  const verified = { verifiedAt: '2026-11-30', url: 'https://example.test/pricing/' };
  const products = [
    { useCases: ['chat'], availableInChina: true, plans: [
      { ...verified, monthlyCNY: 19, monthlyUSD: null },
      { ...verified, verifiedAt: null, monthlyCNY: 1, monthlyUSD: null },
    ] },
    { useCases: ['chat'], availableInChina: false, plans: [
      { ...verified, monthlyCNY: null, monthlyUSD: 5, monthlyUSDMax: 25 },
      { ...verified, monthlyCNY: null, monthlyUSD: 20, monthlyUSDMax: null },
    ] },
  ];
  assert.equal(pickSubscription(products, 'chat', 1, true), null);
  const domestic = pickSubscription(products, 'chat', 50, true);
  assert.ok(domestic);
  assert.equal(domestic.product.availableInChina, true);
  assert.equal(domestic.currency, 'CNY');
  assert.equal(domestic.price, 19);
  assert.ok(domestic.plan.url.startsWith('https://'));
  const dollar = pickSubscription(products, 'chat', 20, false);
  assert.ok(dollar);
  assert.equal(dollar.currency, 'USD');
  assert.ok(dollar.maxPrice <= 20);
});

test('CSV actual amounts and current-rate estimates stay separate with missing amounts and unknown models', () => {
  const parsed = parseUsageCsv(`\uFEFF${USAGE_CSV_HEADER}\r\n"known",1000000,200000,500000,8.25\r\n"unknown, version",1200,50,0,1.25\r\nknown,1000000,0,0,\r\n`);
  assert.ok('rows' in parsed);
  const rate = { inputPerM: 4, outputPerM: 20, cachedInputPerM: 0.2 };
  const result = summarizeUsage(parsed.rows, new Map([['known', rate]]));
  assert.equal(result.billed, 9.5);
  assert.equal(result.estimated, 10.1);
  assert.equal(result.missingBilled, 1);
  assert.equal(result.missingRates, 1);
  assert.equal(estimateUsageCost(parsed.rows[0], rate, false), 8);
  assert.equal(estimateUsageCost(parsed.rows[0], rate, true), 6.1);
});

test('CSV allows optional columns, zero charges and a different column order and rejects malformed records', () => {
  assert.deepEqual(parseUsageCsv('output_tokens,amount_usd,model,input_tokens\n0,0,known,100'), {
    rows: [{ model: 'known', input: 100, output: 0, cached: 0, amount: 0 }],
  });
  assert.deepEqual(parseUsageCsv(`${USAGE_CSV_HEADER}\nknown,10,0,11,1`), { error: 'invalidRow', line: 2 });
  assert.deepEqual(parseUsageCsv(`${USAGE_CSV_HEADER}\n"unfinished`), { error: 'invalidRow', line: 2 });
  assert.deepEqual(parseUsageCsv('model,input_tokens,model\na,10,a'), { error: 'invalidHeader' });
  assert.deepEqual(parseUsageCsv('x'.repeat(1024 * 1024 + 1)), { error: 'tooLarge' });
});
