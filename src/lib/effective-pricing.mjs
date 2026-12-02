/**
 * @typedef {{
 *   effectiveChangeDate?: string,
 *   priceAfterChange?: { inputPerM: number, outputPerM: number, cachedInputPerM?: number, batchInputPerM?: number },
 * }} ScheduledPrice
 */

/** @param {ScheduledPrice} model @param {string} asOf */
export function activePriceChange(model, asOf) {
  // Date-only catalog boundaries are interpreted as UTC.
  const effective = Date.parse(model.effectiveChangeDate ?? '');
  return model.priceAfterChange && effective <= Date.parse(asOf) ? effective : null;
}

/**
 * @template {ScheduledPrice & { inputPerM: number, outputPerM: number, cachedInputPerM: number, batchDiscountPercent: number }} T
 * @param {T} model
 * @param {string} asOf
 */
export function resolveEffectivePricing(model, asOf) {
  const change = model.priceAfterChange;
  if (!change || activePriceChange(model, asOf) === null) return model;
  const inputPerM = change.inputPerM ?? model.inputPerM;
  const outputPerM = change.outputPerM ?? model.outputPerM;
  const cachedInputPerM = change.cachedInputPerM ?? model.cachedInputPerM;
  const batchDiscountPercent = change.batchInputPerM != null && inputPerM > 0
    ? (1 - change.batchInputPerM / inputPerM) * 100
    : model.batchDiscountPercent;

  return {
    ...model,
    inputPerM,
    outputPerM,
    cachedInputPerM,
    cacheDiscountPercent: inputPerM > 0 ? Math.max(0, (1 - cachedInputPerM / inputPerM) * 100) : 0,
    batchDiscountPercent,
  };
}

/** @param {{ lastUpdated: string, models: readonly ScheduledPrice[] }} catalog @param {string} asOf */
export function effectiveCatalogUpdatedAt(catalog, asOf) {
  const updatedAt = Math.max(
    Date.parse(catalog.lastUpdated) || 0,
    ...catalog.models.map(model => activePriceChange(model, asOf) ?? 0),
  );
  return new Date(updatedAt).toISOString();
}
