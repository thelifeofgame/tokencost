import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const CATALOG_URL = 'https://openrouter.ai/api/v1/models';
const MODEL_ID = /^[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._:-]*$/i;

// Reviewed display-name differences. The provider-qualified ID must still
// exist in the catalog; an override is not a guess at a retired model's URL.
const overrides = new Map([
  ['gpt-4o', 'openai/gpt-4o'],
  ['gpt-4o-mini', 'openai/gpt-4o-mini'],
  ['solar-mini-4-5', 'upstage/solar-mini-4-5'],
]);

export function matchOpenRouterModelIds(models, catalog) {
  const ids = new Set();
  const candidates = new Map();
  for (const { id, name } of catalog) {
    if (!MODEL_ID.test(id) || typeof name !== 'string') continue;
    ids.add(id);
    const key = JSON.stringify([id.split('/')[1], name.toLowerCase()]);
    const matches = candidates.get(key) ?? new Set();
    matches.add(id);
    candidates.set(key, matches);
  }

  const entries = [];
  for (const { modelId, modelName } of models) {
    const override = overrides.get(modelId);
    const matches = candidates.get(JSON.stringify([modelId, modelName.toLowerCase()]));
    if (override && ids.has(override)) entries.push([modelId, override]);
    else if (matches?.size === 1) entries.push([modelId, [...matches][0]]);
  }
  return Object.fromEntries(entries.sort(([left], [right]) => left.localeCompare(right, 'en')));
}

async function main() {
  const schema = JSON.parse(await readFile(new URL('../src/data/model_pricing_schema.json', import.meta.url), 'utf8'));
  // An optional saved catalog makes refreshes reproducible without live requests.
  const catalogPath = process.argv[2];
  let catalog;
  if (catalogPath) {
    catalog = JSON.parse(await readFile(catalogPath, 'utf8'));
  } else {
    const response = await fetch(CATALOG_URL, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`OpenRouter catalog returned HTTP ${response.status}`);
    catalog = await response.json();
  }
  if (!Array.isArray(catalog.data) || catalog.data.length === 0) {
    throw new Error('OpenRouter catalog is missing model data; existing mapping was not changed.');
  }
  const mapping = matchOpenRouterModelIds(schema.models, catalog.data);
  const matched = Object.keys(mapping).length;
  if (matched === 0) throw new Error('No OpenRouter models matched; existing mapping was not changed.');
  await writeFile(new URL('../src/data/openrouter_model_ids.json', import.meta.url), JSON.stringify(mapping, null, 2) + '\n');
  console.log(`Matched ${matched}/${schema.models.length} pricing records to OpenRouter IDs.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
