import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

/** 全站文章分类 */
export const CATEGORIES = ['笔记', '资源', '作品'] as const;

/** 分类对应的色调：用于预览卡、列表和粒子球 */
export const CAT: Record<string, { tint: string; bg: string }> = {
  笔记: { tint: '#b0b0b7', bg: '#1a1a1c' },
  资源: { tint: '#d9a441', bg: '#1e1a12' },
  作品: { tint: '#43cabc', bg: '#10201d' },
};

export function tint(cat: string) {
  return (CAT[cat] || CAT['笔记']).tint;
}
export function bg(cat: string) {
  return (CAT[cat] || CAT['笔记']).bg;
}

/** 全部已发布文章，按日期倒序 */
export async function allPosts(): Promise<Post[]> {
  const list = await getCollection('posts', ({ data }) => !data.draft);
  return list.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** 中文按每分钟约 380 字估算（含标点），代码块不计入 */
export function readingTime(body = ''): number {
  const text = body.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`]*`/g, ' ');
  const chars = text.replace(/\s/g, '').length;
  return Math.max(1, Math.round(chars / 380));
}

/** 2026.11.28 */
export function fmtDate(d: Date): string {
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

/** 按年份分组，用于归档页 */
export function groupByYear(posts: Post[]) {
  const map = new Map<number, Post[]>();
  for (const p of posts) {
    const y = p.data.date.getFullYear();
    if (!map.has(y)) map.set(y, []);
    map.get(y)!.push(p);
  }
  return [...map.entries()].sort((a, b) => b[0] - a[0]);
}

/** 筛选标签按文字视觉宽度计算占几格：中文按 2、其余按 1 */
export function chipWeight(s: string): number {
  return [...s].reduce(
    (n, ch) => n + (/[\u2e80-\u9fff\uff00-\uffef]/.test(ch) ? 2 : 1),
    0
  );
}

/** 分类及计数（固定顺序） */
export function categoryCounts(posts: Post[]): Array<[string, number]> {
  return CATEGORIES.map((c) => [c, posts.filter((p) => p.data.category === c).length]);
}

/** 所有标签及计数 */
export function allTags(posts: Post[]) {
  const map = new Map<string, number>();
  for (const p of posts) for (const t of p.data.tags) map.set(t, (map.get(t) || 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

/** 总字数（粗算） */
export function totalChars(posts: Post[]) {
  return posts.reduce((n, p) => n + (p.body || '').replace(/\s/g, '').length, 0);
}
