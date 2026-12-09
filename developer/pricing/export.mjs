import {readFileSync, writeFileSync} from 'node:fs';
import {resolveEffectivePricing} from '../../src/lib/effective-pricing.mjs';

const file = path => new URL(path, import.meta.url);
const catalog = JSON.parse(readFileSync(file('../../src/data/model_pricing_schema.json')));
const rows = ['gpt-4.1-mini', 'gpt-4o-mini'].map(modelId => {
  const matches = catalog.models.filter(m => m.providerOrg === 'OpenAI' && m.modelId === modelId);
  if (matches.length !== 1) throw Error('Missing or ambiguous route ' + modelId);
  const model = resolveEffectivePricing(matches[0], catalog.lastUpdated);
  for (const rate of [model.inputPerM, model.cachedInputPerM, model.outputPerM]) {
    if (!Number.isFinite(rate) || rate < 0) throw Error('Invalid rate for ' + modelId);
  }
  if (model.tierThreshold || model.offPeakDiscount?.supported || model.cacheWritePerM) {
    throw Error('Review new pricing rules for ' + modelId);
  }
  return {
    route: 'openai/' + modelId, mode: 'standard-text', currency: catalog.currency, unit: catalog.unit,
    input: model.inputPerM, cachedInput: model.cachedInputPerM, output: model.outputPerM,
    cacheWrite: null, contextWindow: model.contextWindow, maxOutputTokens: model.maxOutputTokens,
    source: 'https://developers.openai.com/api/docs/models/' + modelId,
    details: 'https://tokencostsai.com/calculator/' + modelId + '/',
  };
});
const snapshot = {schemaVersion: 1, catalogAsOf: catalog.lastUpdated, rows};
const dir = file('./snapshots/v1/');
writeFileSync(new URL('prices.json', dir), JSON.stringify(snapshot, null, 2) + '\n');
const records = rows.map(row => ({schemaVersion: 1, catalogAsOf: catalog.lastUpdated, ...row}));
const escape = v => '"' + String(v ?? '').replaceAll('"', '""') + '"';
writeFileSync(new URL('prices.csv', dir), [Object.keys(records[0]), ...records.map(Object.values)]
  .map(record => record.map(escape).join(',')).join('\n') + '\n');
