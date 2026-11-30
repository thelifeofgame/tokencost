export const STATIC_ASSET_EXT_RE = /\.(?:svg|png|jpe?g|webp|gif|ico|js|css|json|xml|txt|woff2?|pdf)$/i;

export const ROUTING_LOCALE_CODES = ['en', 'zh-CN', 'zh-TW', 'ja', 'ko', 'es'] as const;
export type RoutingLocale = (typeof ROUTING_LOCALE_CODES)[number];

const DEFAULT_ROUTING_LOCALE: RoutingLocale = 'en';

function isRoutingLocale(code: string): code is RoutingLocale {
  return (ROUTING_LOCALE_CODES as readonly string[]).includes(code);
}

export function splitPathAndSuffix(input: string): { rawPath: string; suffix: string } {
  const pathWithoutOrigin = input.replace(/^https?:\/\/[^/]+/, '') || '/';
  const match = pathWithoutOrigin.match(/^([^?#]*)(.*)$/);
  const base = match?.[1] || '/';
  const rawPath = base.startsWith('/') ? base : `/${base}`;
  const suffix = match?.[2] || '';
  return { rawPath, suffix };
}

export function normalizePagePath(pathOnly: string): string {
  const clean = pathOnly.replace(/^\/+|\/+$/g, '');
  if (!clean) return '/';
  if (STATIC_ASSET_EXT_RE.test(clean)) return `/${clean}`;
  return `/${clean}/`;
}

export function extractLocaleFromNormalizedPath(pathname: string): {
  locale: RoutingLocale;
  pathnameWithoutLocale: string;
} {
  const { rawPath, suffix } = splitPathAndSuffix(pathname);
  const segments = rawPath.split('/').filter(Boolean);
  if (segments.length > 0 && isRoutingLocale(segments[0])) {
    const locale = segments[0];
    const rest = segments.slice(1).join('/');
    const pathnameWithoutLocale = normalizePagePath(rest ? `/${rest}` : '/') + suffix;
    return { locale, pathnameWithoutLocale };
  }
  return {
    locale: DEFAULT_ROUTING_LOCALE,
    pathnameWithoutLocale: normalizePagePath(rawPath) + suffix,
  };
}

export function buildNormalizedLocalizedPath(path: string, locale: RoutingLocale): string {
  const { pathnameWithoutLocale } = extractLocaleFromNormalizedPath(path);
  const { rawPath, suffix } = splitPathAndSuffix(pathnameWithoutLocale);
  const normalizedPath = normalizePagePath(rawPath);
  const cleanPath = normalizedPath.replace(/^\/+/, '');
  if (locale === DEFAULT_ROUTING_LOCALE) {
    return (cleanPath ? `/${cleanPath}` : '/') + suffix;
  }
  return (cleanPath ? `/${locale}/${cleanPath}` : `/${locale}/`) + suffix;
}
