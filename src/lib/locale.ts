export type Locale = 'zh' | 'en';

export const LOCALES: Locale[] = ['zh', 'en'];

/** 给站内路径加上语言前缀：中文保持根路径，英文放到 /en 下 */
export function localePath(locale: Locale, path: string): string {
  if (locale !== 'en') return path;
  if (path === '/') return '/en/';
  if (path.startsWith('/en/') || path === '/en') return path;
  return `/en${path.startsWith('/') ? path : `/${path}`}`;
}

/** 从路径判断当前语言 */
export function localeFromPath(pathname: string): Locale {
  return pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'zh';
}
