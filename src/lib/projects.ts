import { localePath, type Locale } from './locale';

// 应用共用一份页面，只有状态页按语言分路径。
export const APPS = ([
  { slug: 'biliurl', kind: 'unit.api' },
  { slug: 'lzapi', kind: 'unit.api' },
  { slug: 'iboxapi', kind: 'unit.api' },
  { slug: 'gofree', kind: 'unit.tool' },
  { slug: 'ascify', kind: 'unit.creative' },
  { slug: 'reimg', kind: 'unit.tool' },
] as const).map(app => ({ ...app, href: '/apps/' + app.slug }));

export function projectsFor(locale: Locale) {
  return [
    ...APPS,
    { slug: 'status', kind: 'unit.tool', href: localePath(locale, '/status') } as const,
  ].map(project => ({
    ...project,
    titleKey: `home.projects.${project.slug}.a`,
    nameKey: `home.projects.${project.slug}.b`,
    descKey: `projects.${project.slug}.desc`,
  } as const));
}
