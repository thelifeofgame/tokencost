import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { matchOpenRouterModelIds } from '../scripts/update-openrouter-model-ids.mjs';

const mapping = JSON.parse(readFileSync(new URL('../src/data/openrouter_model_ids.json', import.meta.url), 'utf8'));

test('the tracked mapping fixes reported IDs and preserves provider and variant slugs', () => {
  assert.equal(mapping['claude-sonnet-5.5'], 'anthropic/claude-sonnet-5.5');
  assert.equal(mapping['claude-opus-5.5'], 'anthropic/claude-opus-5.5');
  assert.equal(mapping['deepseek-v4-pro'], 'deepseek/deepseek-v4-pro');
  assert.equal(mapping['gemma-4-26b-a4b-it:free'], 'google/gemma-4-26b-a4b-it:free');
  assert.ok(Object.values(mapping).every((id) => /^[\w.-]+\/[\w.:-]+$/.test(id)));
});

test('require a unique model ID and name match, apart from verified overrides', () => {
  const models = [
    { modelId: 'gpt-4o', modelName: 'GPT-4o (Omni)' },
    { modelId: 'correct', modelName: 'Vendor: Correct' },
    { modelId: 'collision', modelName: 'Vendor: Collision' },
    { modelId: 'wrong-name', modelName: 'Vendor: Wrong Name' },
    { modelId: 'missing', modelName: 'Vendor: Missing' },
  ];
  const catalog = [
    { id: 'openai/gpt-4o', name: 'OpenAI: GPT-4o' },
    { id: 'vendor/correct', name: 'Vendor: Correct' },
    { id: 'vendor/collision', name: 'Vendor: Collision' },
    { id: 'other/collision', name: 'Vendor: Collision' },
    { id: 'other/wrong-name', name: 'Other: Wrong Name' },
  ];
  assert.deepEqual(matchOpenRouterModelIds(models, catalog), {
    correct: 'vendor/correct',
    'gpt-4o': 'openai/gpt-4o',
  });
  assert.deepEqual(matchOpenRouterModelIds(models.slice(0, 1), catalog.slice(1)), {});
});
