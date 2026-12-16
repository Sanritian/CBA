// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

/**
 * 代码块不进入搜索索引：片段里全是语法高亮片段，
 * 既会污染摘要，也会让搜 CSS 属性名命中一堆无关页面。
 */
function rehypePagefindIgnore() {
  const walk = (node) => {
    if (node.type === 'element' && node.tagName === 'pre') {
      node.properties = node.properties || {};
      node.properties['data-pagefind-ignore'] = '';
    }
    if (node.type === 'element' && node.tagName === 'img') {
      node.properties = node.properties || {};
      node.properties.loading = 'lazy';
      node.properties.decoding = 'async';
    }
    if (node.children) node.children.forEach(walk);
  };
  return (tree) => walk(tree);
}

export default defineConfig({
  site: 'https://cba.blog',
  integrations: [mdx()],
  markdown: {
    rehypePlugins: [rehypePagefindIgnore],
    shikiConfig: {
      theme: 'css-variables',
      defaultColor: false,
      wrap: false,
    },
  },
});
