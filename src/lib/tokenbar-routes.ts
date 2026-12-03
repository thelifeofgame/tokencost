export type TokenBarLanguage = 'en' | 'zh-CN';
export const TOKENBAR_LOCALES = ['en', 'zh-CN'] as const;
export const tokenBarPath = (language: TokenBarLanguage) => language === 'zh-CN' ? '/zh-CN/tokenbar/' : '/tokenbar/';
export const isTokenBarPath = (pathname: string) => /^\/(?:zh-CN\/)?tokenbar(?:\/dashboard)?\/?$/.test(pathname);
