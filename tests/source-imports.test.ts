import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const sourceRoot = join(__dirname, '../src');
const sourceExtensions = new Set(['.ts', '.vue']);

const walkSourceFiles = (directory: string): string[] =>
  readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) return walkSourceFiles(path);
    return sourceExtensions.has(extname(path)) ? [path] : [];
  });

describe('chart source imports', () => {
  it('does not use package-local @ aliases in lib source files', () => {
    const aliasImports = walkSourceFiles(sourceRoot).flatMap((path) => {
      const source = readFileSync(path, 'utf8');
      return /(?:from\s+['"]@\/|import\(['"]@\/)/.test(source)
        ? [relative(sourceRoot, path)]
        : [];
    });

    expect(aliasImports).toEqual([]);
  });
});
