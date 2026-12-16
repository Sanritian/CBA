import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    category: z.enum(['笔记', '资源', '作品']),
    tags: z.array(z.string()).default([]),
    /** 首页精选轮播 */
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    /** 首页摘录与轮播摘要用的短引言 */
    lead: z.string().optional(),
  }),
});

export const collections = { posts };
