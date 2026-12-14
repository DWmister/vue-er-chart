import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '../');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('docs site overview page', () => {
  it('serves an overview at the site root', () => {
    const en = read('docs/index.md');

    expect(en).toContain('layout: home');
    expect(en).toContain('titleTemplate: false');
    expect(en).toContain("withBase('/guide/')");
    expect(en).toContain("withBase('/screenshots/read-only.png')");
    expect(en).not.toContain("withBase('/screenshots/fullscreen");
    expect(en).not.toContain('actions:');
    expect(en).toContain('https://github.com/DWmister/vue-er-chart');
    expect(en).toContain('er-landing__showcase');

    const zh = read('docs/zh/index.md');

    expect(zh).toContain('layout: home');
    expect(zh).toContain("withBase('/zh/guide/')");
    expect(zh).toContain("withBase('/screenshots/read-only.png')");
    expect(zh).not.toContain("withBase('/screenshots/fullscreen");
    expect(zh).not.toContain('actions:');
    expect(zh).toContain('https://github.com/DWmister/vue-er-chart');
    expect(zh).toContain('er-landing__showcase');
  });

  it('ships one set of Chinese screenshots for docs and root', () => {
    ['read-only.png', 'editing-relation.png'].forEach((name) => {
      expect(existsSync(join(root, 'assets/screenshots', name))).toBe(true);
    });
    expect(
      existsSync(join(root, 'docs/public/screenshots/read-only.png')),
    ).toBe(true);

    expect(existsSync(join(root, 'assets/screenshots/read-only.zh.png'))).toBe(
      false,
    );
    expect(existsSync(join(root, 'assets/screenshots/fullscreen.png'))).toBe(
      false,
    );
    expect(
      existsSync(join(root, 'docs/public/screenshots/fullscreen.png')),
    ).toBe(false);
    expect(read('README.zh-CN.md')).not.toContain(
      'screenshots/read-only.zh.png',
    );
  });

  it('keeps the existing documentation under /guide/', () => {
    expect(existsSync(join(root, 'docs/guide/index.md'))).toBe(true);
    expect(existsSync(join(root, 'docs/zh/guide/index.md'))).toBe(true);
    expect(read('docs/guide/index.md')).toContain('## API');
    expect(read('docs/zh/guide/index.md')).toContain('## 组件接口');
    expect(read('docs/guide/index.md')).toContain('DemoBasic');
  });

  it('wires docs, GitHub and npm entries into the navbar', () => {
    const config = read('docs/.vitepress/config.mts');

    expect(config).toContain("link: '/guide/'");
    expect(config).toContain("link: '/zh/guide/'");
    expect(config).toContain("activeMatch: '/guide/'");
    expect(config).toContain('https://github.com/DWmister/vue-er-chart');
    expect(config).toContain('https://www.npmjs.com/package/vue-er-chart');
    expect(read('README.md')).toContain(
      'https://www.npmjs.com/package/vue-er-chart',
    );
    expect(read('README.zh-CN.md')).toContain(
      'https://www.npmjs.com/package/vue-er-chart',
    );
  });

  it('ships the custom theme and landing styles', () => {
    expect(read('docs/.vitepress/theme/index.ts')).toContain(
      'extends: DefaultTheme',
    );

    const css = read('docs/.vitepress/theme/custom.css');

    expect(css).toContain('.er-landing__showcase');
    expect(css).toContain('.er-landing__cta');
  });
});
