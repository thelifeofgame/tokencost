const INVALID_SENTINELS = new Set(['undefined', 'null', 'nan', 'free']);

export function isValidComparableModelId(
  id: unknown,
  validIds?: ReadonlySet<string>
): id is string {
  if (typeof id !== 'string') return false;
  const clean = id.trim();
  if (!clean) return false;
  const lower = clean.toLowerCase();
  if (
    INVALID_SENTINELS.has(lower) ||
    clean.includes(':') ||
    clean.includes('/') ||
    clean.includes('?') ||
    clean.includes('#')
  ) {
    return false;
  }
  if (validIds && !validIds.has(clean)) {
    return false;
  }
  return true;
}

export function normalizeCanonicalCompareSlug(
  rawSlug: unknown,
  validIds?: ReadonlySet<string>
): string {
  if (typeof rawSlug !== 'string') return '';
  const clean = rawSlug.trim();
  if (!clean) return '';

  if (
    clean === 'anthropic-prompt-caching-vs-standard' ||
    clean === 'standard-vs-anthropic-prompt-caching'
  ) {
    return 'anthropic-prompt-caching-vs-standard';
  }
  if (
    clean === 'openai-batch-api-vs-standard-api' ||
    clean === 'standard-api-vs-openai-batch-api'
  ) {
    return 'openai-batch-api-vs-standard-api';
  }

  const parts = clean.split('-vs-');
  if (parts.length !== 2) return '';

  const [rawA, rawB] = parts.map((p) => {
    const trimmed = p.trim();
    return trimmed === 'openai-o1' ? 'o1' : trimmed;
  });

  if (
    !isValidComparableModelId(rawA, validIds) ||
    !isValidComparableModelId(rawB, validIds) ||
    rawA === rawB
  ) {
    return '';
  }

  return [rawA, rawB].sort().join('-vs-');
}

export function buildSafeCompareHref(
  aId: unknown,
  bId: unknown,
  validIds: ReadonlySet<string>,
  hasStaticPage: (slug: string) => boolean
): string {
  if (
    !isValidComparableModelId(aId, validIds) ||
    !isValidComparableModelId(bId, validIds)
  ) {
    return '/compare/';
  }

  const cleanA = aId.trim();
  const cleanB = bId.trim();
  if (cleanA === cleanB) {
    return '/compare/';
  }

  const slug = [cleanA, cleanB].sort().join('-vs-');
  return hasStaticPage(slug)
    ? `/compare/${slug}/`
    : `/compare/view/?slug=${encodeURIComponent(slug)}`;
}
