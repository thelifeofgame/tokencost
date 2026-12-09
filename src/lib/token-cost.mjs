/** Standard price per million billable tokens. */
export function tokenCost(tokens, ratePerMillion) {
  return (tokens / 1_000_000) * ratePerMillion;
}
