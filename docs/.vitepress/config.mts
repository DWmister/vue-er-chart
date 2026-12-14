import { defineConfig } from 'vitepress';
import { fileURLToPath, URL } from 'node:url';

/**
 * GitHub Pages 项目页默认位于 /vue-er-chart/。
 * 自定义域名或用户站可用 DOCS_BASE 覆盖（如 DOCS_BASE=/）。
 */
function resolveBase(raw: string | undefined): string {
  const value = raw?.trim() || '/vue-er-chart/';
  const withLeadingSlash = value.startsWith('/') ? value : `/${value}`;
  return withLeadingSlash.endsWith('/')
    ? withLeadingSlash
    : `${withLeadingSlash}/`;
}

export default defineConfig({
  base: resolveBase(process.env.DOCS_BASE),
  title: 'Vue ER Chart',
  description:
    'Vue 3 field-level ER chart component with an infinite canvas and fullscreen editing.',
  locales: {
    root: {
      label: 'English',
      lang: 'en-US',
      title: 'Vue ER Chart',
      description:
        'Vue 3 field-level ER chart component with an infinite canvas and fullscreen editing.',
      themeConfig: {
        nav: [
          { text: 'Docs', link: '/guide/', activeMatch: '/guide/' },
          {
            text: 'GitHub',
            link: 'https://github.com/DWmister/vue-er-chart',
          },
          {
            text: 'npm',
            link: 'https://www.npmjs.com/package/vue-er-chart',
          },
          { text: '中文', link: '/zh/' },
        ],
        sidebar: {
          '/guide/': [
            {
              text: 'Guide',
              items: [{ text: 'Getting started', link: '/guide/' }],
            },
          ],
        },
      },
    },
    zh: {
      label: '中文',
      lang: 'zh-CN',
      link: '/zh/',
      title: 'Vue ER Chart',
      description: '支持无限画布和全屏编辑的 Vue 3 字段级 ER 图组件。',
      themeConfig: {
        langMenuLabel: '切换语言',
        nav: [
          { text: '文档', link: '/zh/guide/', activeMatch: '/zh/guide/' },
          {
            text: 'GitHub',
            link: 'https://github.com/DWmister/vue-er-chart',
          },
          {
            text: 'npm',
            link: 'https://www.npmjs.com/package/vue-er-chart',
          },
          { text: 'English', link: '/' },
        ],
        sidebar: {
          '/zh/guide/': [
            {
              text: '指南',
              items: [{ text: '开始使用', link: '/zh/guide/' }],
            },
          ],
        },
      },
    },
  },
  cacheDir: fileURLToPath(
    new URL('../../node_modules/.vite-vitepress', import.meta.url),
  ),
  themeConfig: {
    langMenuLabel: 'Change language',
    outline: { level: [2, 3] },
  },
  vite: {
    resolve: {
      alias: {
        'vue-er-chart': fileURLToPath(
          new URL('../../src/index.ts', import.meta.url),
        ),
      },
    },
  },
});
