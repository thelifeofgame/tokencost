import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildNormalizedLocalizedPath as getLocalizedPath,
  extractLocaleFromNormalizedPath as extractLocaleFromPath,
} from '../src/lib/path-normalization.ts';
import {
  buildSafeCompareHref,
  isValidComparableModelId,
  normalizeCanonicalCompareSlug,
} from '../src/lib/compare-slug-guards.ts';

test('getLocalizedPath enforces trailing slash on dotted and colon model slugs', () => {
  assert.equal(getLocalizedPath('/models/glm-4.7', 'en'), '/models/glm-4.7/');
  assert.equal(getLocalizedPath('/models/claude-sonnet-5.5', 'zh-CN'), '/zh-CN/models/claude-sonnet-5.5/');
  assert.equal(getLocalizedPath('/models/gemma-4-26b-a4b-it:free', 'en'), '/models/gemma-4-26b-a4b-it:free/');
  assert.equal(getLocalizedPath('/calculator/deepseek-v4.1-flash', 'ja'), '/ja/calculator/deepseek-v4.1-flash/');
  assert.equal(getLocalizedPath('/zh-CN/models/gpt-6.2-sol', 'en'), '/models/gpt-6.2-sol/');
});

test('getLocalizedPath inserts trailing slash before query string and hash', () => {
  assert.equal(
    getLocalizedPath('/calculator/glm-4.7?reqs=500&in=25000', 'en'),
    '/calculator/glm-4.7/?reqs=500&in=25000'
  );
  assert.equal(
    getLocalizedPath('/calculator/deepseek-v4.1-flash/?reqs=100#top', 'zh-CN'),
    '/zh-CN/calculator/deepseek-v4.1-flash/?reqs=100#top'
  );
});

test('getLocalizedPath preserves static asset extensions without adding trailing slash', () => {
  assert.equal(getLocalizedPath('/pricing-summary.json', 'en'), '/pricing-summary.json');
  assert.equal(getLocalizedPath('/og-image.png', 'en'), '/og-image.png');
  assert.equal(getLocalizedPath('/badges/gpt-4o.svg', 'en'), '/badges/gpt-4o.svg');
});

test('extractLocaleFromPath strips origin and normalizes dotted slugs', () => {
  assert.deepEqual(extractLocaleFromPath('https://tokencostsai.com/zh-CN/models/glm-4.7'), {
    locale: 'zh-CN',
    pathnameWithoutLocale: '/models/glm-4.7/',
  });
});

test('compare slug guards block undefined, free, colon variants, and self-pairs', () => {
  const valid = new Set(['claude-3-5-sonnet', 'gpt-4o', 'free', 'flint-v1.0:free']);
  assert.equal(isValidComparableModelId('gpt-4o', valid), true);
  assert.equal(isValidComparableModelId('free', valid), false);
  assert.equal(isValidComparableModelId('flint-v1.0:free', valid), false);
  assert.equal(isValidComparableModelId('undefined', valid), false);
  assert.equal(isValidComparableModelId(undefined, valid), false);
  assert.equal(isValidComparableModelId('', valid), false);

  assert.equal(normalizeCanonicalCompareSlug('gpt-4o-vs-claude-3-5-sonnet', valid), 'claude-3-5-sonnet-vs-gpt-4o');
  assert.equal(normalizeCanonicalCompareSlug('claude-3-5-sonnet-vs-free', valid), '');
  assert.equal(normalizeCanonicalCompareSlug('undefined', valid), '');
  assert.equal(normalizeCanonicalCompareSlug('gpt-4o-vs-undefined', valid), '');

  const hasStatic = (slug) => slug === 'claude-3-5-sonnet-vs-gpt-4o';
  assert.equal(buildSafeCompareHref('gpt-4o', 'claude-3-5-sonnet', valid, hasStatic), '/compare/claude-3-5-sonnet-vs-gpt-4o/');
  assert.equal(buildSafeCompareHref('claude-3-5-sonnet', 'free', valid, hasStatic), '/compare/');
  assert.equal(buildSafeCompareHref('claude-3-5-sonnet', 'undefined', valid, hasStatic), '/compare/');
  assert.equal(buildSafeCompareHref(undefined, 'gpt-4o', valid, hasStatic), '/compare/');
  assert.equal(buildSafeCompareHref('gpt-4o', 'gpt-4o', valid, hasStatic), '/compare/');
});
