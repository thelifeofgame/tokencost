import test from 'node:test';
import assert from 'node:assert/strict';
import { filterUsage, importTokenBarFiles, readTokenBarSnapshot, tokenCount, usageCost, TOKENBAR_SCHEMA } from '../src/lib/tokenbar-usage.ts';
import { isTokenBarPath, tokenBarPath } from '../src/lib/tokenbar-routes.ts';

const time = '2026-12-03T07:00:00.000Z';
const oldTime = '2026-11-30T12:00:00.000Z';
const line = (v) => JSON.stringify(v);
const claude = (timestamp, output) => ({ type: 'assistant', timestamp, requestId: 'r1',
  message: { id: 'm1', model: 'claude-sonnet-5.5', content: 'PRIVATE_FIXTURE_SHOULD_NOT_APPEAR',
    usage: { input_tokens: 10, output_tokens: output, cache_read_input_tokens: 100, cache_creation_input_tokens: 11, output_tokens_details: { thinking_tokens: 2 } } } });
const codex = (timestamp, input, output, cached) => ({ type: 'event_msg', timestamp, payload: { type: 'token_count', info: {
  total_token_usage: { input_tokens: input, output_tokens: output, cached_input_tokens: cached, reasoning_output_tokens: 2 },
} } });
const context = { type: 'turn_context', timestamp: time, payload: { model: 'gpt-6.2-sol' }};
const direct = { type:'token_usage_record', timestamp: time, payload: { response_id: 'r', usage: { input_tokens: 30, cached_input_tokens: 10, output_tokens: 9, reasoning_output_tokens: 2 } } };
const row = { bucketStart: time, granularity: 'hour', providerId: 'openai', modelId: 'gpt-6.2-sol', requests: 2, inputTokens: 1_000_000, outputTokens: 1, cacheReadTokens: 7, cacheWriteTokens: 0, reasoningTokens: 5 };
const snapshotJson = { schemaVersion:TOKENBAR_SCHEMA, generatedAt:time, source:{deviceId:'private-device'},
  providers:[{ providerId:'openai', displayName:'Codex', monthlyPriceUsd:20, windows:[{ label:'5-hour',remainingPercent:28,resetsAt:time, paceRatio:1.6 }] }], usageBuckets:[row] };

test('snapshot reads numeric fields but never carries its private source identity', () => {
  const result = readTokenBarSnapshot(snapshotJson);
  assert.equal(result.providers[0].windows[0].remainingPercent, 28);
  assert.equal(result.usageBuckets[0].requests, 2);
  assert.equal(JSON.stringify(result).includes('private-device'), false);
  assert.equal(readTokenBarSnapshot({ ...snapshotJson, schemaVersion: 'other' }), null);
});

test('Claude partial messages are deduplicated and prompts are not retained', () => {
  const log = [claude(time, 5), claude(time, 8)].map(line).join('\n');
  const { snapshot } = importTokenBarFiles([log, log, line(claude(time, 8))]);
  const bucket = snapshot.usageBuckets[0];
  assert.equal(bucket.requests, 1);
  assert.equal(bucket.outputTokens, 6);
  assert.equal(bucket.reasoningTokens, 2);
  assert.equal(tokenCount(bucket), 129);
  assert.equal(JSON.stringify(snapshot).includes('PRIVATE_FIXTURE_SHOULD_NOT_APPEAR'), false);
});

test('Codex cumulative duplicate values count once, and explicit records take precedence', () => {
  const original = [context, codex(oldTime, 20, 6, 10), codex(time, 30, 9, 12), codex(time, 30, 9, 12)];
  const { snapshot } = importTokenBarFiles([original.map(line).join('\n')]);
  assert.equal(snapshot.usageBuckets.reduce((sum,b) => sum+b.requests,0), 2);
  assert.equal(snapshot.usageBuckets.reduce((sum,b) => sum+tokenCount(b),0), 39);
  assert.equal(filterUsage(snapshot, 1, 'openai').length, 1);
  assert.equal(filterUsage(snapshot, 7, 'claude').length, 0);
  const explicit = importTokenBarFiles([[...original, direct, direct].map(line).join('\n')]).snapshot;
  assert.equal(explicit.usageBuckets[0].requests, 1);
  assert.equal(tokenCount(explicit.usageBuckets[0]),39);
});

test('prefer snapshot over logs to avoid double counting; missing rates do not become zero', () => {
  const { snapshot, skipped } = importTokenBarFiles([line(claude(time, 2)), line(snapshotJson), 'garbage']);
  assert.equal(skipped,1);
  assert.equal(snapshot.usageBuckets.length,1);
  assert.equal(usageCost(snapshot.usageBuckets[0], {}), null);
  const prices = {'gpt-6.2-sol': {input: 2,output: 10,cacheRead: 0.2,cacheWrite: null}};
  assert.ok(Math.abs(usageCost(snapshot.usageBuckets[0], prices) - 2.0000614) < 1e-12);
  assert.equal(usageCost({...snapshot.usageBuckets[0], cacheWriteTokens: 4}, prices), null);
});

test('product routes are scoped to the two supported locales and do not hide other tools', () => {
  assert.equal(tokenBarPath('zh-CN'), '/zh-CN/tokenbar/');
  assert.equal(isTokenBarPath('/zh-CN/tokenbar/dashboard/'), true);
  assert.equal(isTokenBarPath('/tokenbar/'), true);
  assert.equal(isTokenBarPath('/usage/'), false);
  assert.equal(isTokenBarPath('/tokenbar-other/'), false);
});
