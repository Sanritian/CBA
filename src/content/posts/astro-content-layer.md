---
title: Astro 内容层：从 Markdown 到类型安全
description: Content Collections 的 glob loader 让「写文章」和「用文章」之间多了一层 schema，拼错字段会在构建时报错，而不是在页面上留一个空白。
date: 2026-11-12
category: 工程
tags: [Astro, Markdown, TypeScript]
featured: true
lead: 静态站点最贵的不是构建时间，是三个月后你打开一篇旧文章，发现 frontmatter 里少了一个字段。
---

## 先定 schema，再写第一篇文章

`content.config.ts` 是整个内容层的契约。字段一旦定下来，编辑器补全、构建校验、页面取值全都自动跟着走。

```ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    category: z.enum(['设计', '工程', '产品', '笔记']),
    tags: z.array(z.string()).default([]),
    featured: z.boolean().default(false),
  }),
});

export const collections = { posts };
```

几个决定值得说明：

- `z.coerce.date()` 而不是 `z.string()`。frontmatter 里的 `2026-11-28` 会被解析成 `Date`，排序和格式化都不用再转。
- `category` 用枚举而不是自由字符串。写错分类会直接构建失败，不会出现「设计」和「设计 」两个分类。
- `default([])` 让 `tags` 可以省略。不是每篇都值得打标签。

## 排序和过滤

`getCollection` 返回的是无序数组，排序得自己做：

```ts
const posts = (await getCollection('posts', ({ data }) => !data.draft))
  .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
```

过滤条件写在第二个参数里，比拿到数组再 `filter` 更清楚：草稿根本不会进入后面的任何逻辑，也不会被误渲染。

## 渲染

Astro 5 之后，`render()` 从模块导入，不再挂在 entry 上：

```astro
---
import { getCollection, render } from 'astro:content';
const { slug } = Astro.params;
const post = await getCollection('posts').then(list =>
  list.find(p => p.id === slug)
);
const { Content, headings } = await render(post);
---
<Content />
```

`headings` 是白送的目录数据，带层级和锚点 id。文章页的侧边目录不需要额外解析一遍 HTML。

## 为什么不用 CMS

内容型博客的数据形状非常稳定：标题、摘要、日期、分类、标签、正文。这种形状用 Git 管比用数据库管更划算——改一篇文章就是一次 commit，回滚就是 `git revert`。

真正需要 CMS 的是多人协作、频繁改版、非技术人员维护的站。个人博客不在此列。

> 如果你的文章数量还不到 200 篇，静态构建的时间不会超过 10 秒。别提前优化。

## 一个小陷阱

`glob` loader 的 `base` 是相对项目根目录的路径。写成 `./content/posts` 会静默返回空集合——构建成功，页面空白。第一次遇到时很难查，因为没有任何报错。

建议在首页加一句断言：

```ts
if (posts.length === 0) throw new Error('内容集合为空，检查 loader.base');
```
