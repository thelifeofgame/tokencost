---
pretty_name: TokenCosts AI direct API prices
language:
- en
tags:
- llm
- api-pricing
- cost-estimation
---

# TokenCosts AI direct API prices

Small reference dataset for standard text API rates, in USD per million tokens. The first snapshot contains two reviewed OpenAI routes: GPT-4o mini and GPT-4.1 mini. It does not represent a complete model catalog, an actual invoice, or reseller pricing.

- `prices.csv` and `prices.json` are equivalent exports with provenance; `schema.json` describes the JSON.
- `catalogAsOf` is the source catalog's timestamp, not a provider's price-effective date. The archive manifest records the build date and Git revision separately. Scheduled archives are reproducibility checks, not evidence that the vendor changed or reconfirmed rates.
- `input`, `cachedInput`, and `output` are per-million-token rates. A blank CSV value or JSON null means unsupported/unknown, not free. Batch, priority, cache-write, non-text, and marketplace routes are out of scope.
- A route's `source` links to the vendor's model documentation. The project source and calculator are at [TokenCosts AI](https://tokencostsai.com/).

Use the source URL, catalog timestamp, and archive revision when citing. This bundle contains selected numeric pricing facts and links, no provider text, prompts, personal usage or customer bills. Confirm a dataset redistribution license with the project owner before mirroring it publicly; no license for vendor material is granted here.
