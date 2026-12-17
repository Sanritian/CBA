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

/**
 * 开发服务器只会精确匹配 public 里的文件，`/admin/` 会落到 404 页，
 * 而静态托管（preview / 线上）会自动用 admin/index.html 兜目录。
 * 这里把开发环境的三条地址都重写到真实文件，保证本地和线上行为一致。
 */
function adminDevRoute() {
  return {
    name: 'cba-admin-dev-route',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (/^\/admin(\/index\.html)?\/?(\?.*)?$/.test(req.url ?? '')) {
          req.url = '/admin/index.html';
        }
        next();
      });
    },
  };
}

export default defineConfig({
  site: 'https://cba.li',
  integrations: [mdx()],
  vite: {
    plugins: [adminDevRoute()],
    // 全站只产出一份 CSS，ClientRouter 换页时不用再等待新的样式文件
    build: { cssCodeSplit: false },
  },
  markdown: {
    rehypePlugins: [rehypePagefindIgnore],
    shikiConfig: {
      theme: 'css-variables',
      defaultColor: false,
      wrap: false,
    },
  },
});
