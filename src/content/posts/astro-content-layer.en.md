---
title: 'Astro Content Layer: From Markdown to Type Safety'
description: Content Collections' glob loader adds a layer of schema between 'writing articles' and 'using articles'. Misspelled fields will result in build errors rather than leaving blank pages on the site.
date: 2026-11-12
category: 笔记
tags:
  - Astro
  - Markdown
  - TypeScript
featured: true
draft: false
---

## Define the Schema First, Then Write Your First Article

`content.config.ts` is the contract for the entire content layer. Once fields are defined, editor autocompletion, build validation, and page value retrieval all automatically follow.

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

A few choices worth pointing out:

- `z.coerce.date()` instead of `z.string()`. `2026-11-28` in the frontmatter will be parsed into a `Date`, so no need to convert for sorting and formatting.
- `category` uses an enum instead of a free string. Typos in the category will cause the build to fail, preventing 'design' and 'design ' from becoming separate categories.
- `default([])` allows `tags` to be omitted. Not every article deserves tags.

## Sorting and Filtering

`getCollection` returns an unordered array, so sorting needs to be done manually:

```ts
const posts = (await getCollection('posts', ({ data }) => !data.draft))
  .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
```

The filter condition goes into the second parameter, which is clearer than getting the array and then filtering—drafts won't enter any subsequent logic and won't be mistakenly rendered.

## Rendering

Since Astro 5, `render()` is imported from the module instead of being attached to the entry:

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

`headings` is free-to-use table of contents data, complete with hierarchy and anchor IDs. No need to parse the HTML again for the sidebar table of contents on article pages.

## Why Not Use a CMS

The data shape for content-heavy blogs is very stable: title, description, date, category, tags, and body. Managing this with Git is more cost-effective than managing with a database—one article change is a single commit, and a rollback is just `git revert`.

What really needs a CMS is collaboration between multiple people, frequent revisions, or sites maintained by non-technical staff. Personal blogs don't fall into this category.

> If you haven't written 200 articles yet, static build time won't exceed 10 seconds. Don't optimize prematurely.

## A Little Trap

The `base` for the `glob` loader is a path relative to the project root. Writing `./content/posts` will silently return an empty collection—the build succeeds, but the page remains blank. This is hard to debug on the first encounter because there are no error messages.

I recommend adding an assertion to the homepage:

```ts
if (posts.length === 0) throw new Error('Content collection is empty, check loader.base');
```
