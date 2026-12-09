import snapshot from './snapshots/v1/prices.json' with {type:'json'};
import {tokenCost} from '../../src/lib/token-cost.mjs';

export const routes = snapshot.rows.map(row => row.route);
export function price(route) {
  const row = snapshot.rows.find(item => item.route === route);
  if (!row) throw Error('Unsupported route. Choose ' + routes.join(', '));
  return {...row, schemaVersion: snapshot.schemaVersion, catalogAsOf: snapshot.catalogAsOf,
    unsupported: ['cache-write', 'batch', 'priority', 'non-text', 'tools', 'reseller routes']};
}
export function estimate({route, inputTokens, outputTokens, cachedInputTokens = 0, mode = 'standard-text'}) {
  const pricing = price(route);
  if (mode !== pricing.mode) throw Error('Only standard-text billing is supported');
  for (const count of [inputTokens, outputTokens, cachedInputTokens]) {
    if (!Number.isSafeInteger(count) || count < 0) throw Error('Counts must be nonnegative safe integers');
  }
  if (cachedInputTokens > inputTokens) throw Error('Cached tokens must be included in input tokens');
  if (outputTokens > pricing.maxOutputTokens || inputTokens + outputTokens > pricing.contextWindow) {
    throw Error('Token counts exceed model limits');
  }
  const line = (tokens, rate) => ({tokens, rate, estimatedUSD: tokenCost(tokens, rate)});
  const breakdown = {
    uncachedInput: line(inputTokens - cachedInputTokens, pricing.input),
    cachedInput: line(cachedInputTokens, pricing.cachedInput),
    output: line(outputTokens, pricing.output),
  };
  return {pricing, breakdown, estimatedUSD: Object.values(breakdown).reduce((sum, l) => sum + l.estimatedUSD, 0)};
}
