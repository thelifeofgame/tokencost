import type { SubscriptionProduct, SubscriptionUse } from './ai-subscriptions';

export type Budget = number | 'any';

export function pickSubscription(
  products: SubscriptionProduct[],
  use: SubscriptionUse,
  budget: Budget,
  requireChina: boolean,
) {
  const cap = budget === 'any' ? Infinity : budget;
  return products
    .filter(product => product.useCases.includes(use) && (!requireChina || product.availableInChina === true))
    .flatMap(product => product.plans.flatMap(plan => {
      const price = requireChina ? plan.monthlyCNY : plan.monthlyUSD;
      if (!plan.verifiedAt || !plan.url || price === null) return [];
      const maxPrice = requireChina ? price : plan.monthlyUSDMax ?? price;
      return maxPrice <= cap ? [{ product, plan, price, maxPrice, currency: requireChina ? 'CNY' as const : 'USD' as const }] : [];
    }))
    .sort((a, b) => a.price - b.price || a.maxPrice - b.maxPrice)[0] ?? null;
}
