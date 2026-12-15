/*
 * Copyright 2026 Hypergiant Galactic Systems Inc. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BARRELS_INCLUDE, DEFAULT_INCLUDE, discoverInputs } from './discover';

let root: string;
let counter = 0;

/** Writes the files into a fresh case directory and returns its `src` dir */
async function setup(files: string[]) {
  const dir = join(root, `case-${counter++}`);

  await mkdir(join(dir, 'src'), { recursive: true });

  for (const name of files) {
    await mkdir(dirname(join(dir, name)), { recursive: true });
    await writeFile(join(dir, name), 'export const x = 1;\n', 'utf-8');
  }

  return join(dir, 'src');
}

/** Discovers inputs for an output file at `<srcDir>/index.ts` */
async function discover(
  files: string[],
  options: {
    include?: string | string[];
    exclude?: string | string[];
    outputFile?: (srcDir: string) => string;
  } = {},
) {
  const srcDir = await setup(files);
  const result = await discoverInputs({
    outputFile: options.outputFile?.(srcDir) ?? join(srcDir, 'index.ts'),
    include: options.include ?? DEFAULT_INCLUDE,
    exclude: options.exclude ?? [],
  });

  return result.sort();
}

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'indexer-discover-'));
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

describe('discoverInputs', () => {
  it('returns paths relative to the output directory with forward slashes', async () => {
    const result = await discover([
      'src/a.ts',
      'src/components/button/button.tsx',
    ]);

    expect(result).toEqual(['a.ts', 'components/button/button.tsx']);
  });

  it('includes ts, tsx, js and jsx files by default', async () => {
    const result = await discover([
      'src/a.ts',
      'src/b.tsx',
      'src/c.js',
      'src/d.jsx',
      'src/e.css',
      'src/f.json',
      'src/g.mts',
    ]);

    expect(result).toEqual(['a.ts', 'b.tsx', 'c.js', 'd.jsx']);
  });

  it('never returns the output file itself', async () => {
    const result = await discover(['src/index.ts', 'src/a.ts']);

    expect(result).toEqual(['a.ts']);
  });

  it('excludes the output file when its path is not normalised', async () => {
    const result = await discover(['src/index.ts', 'src/a.ts'], {
      outputFile: (srcDir) => join(srcDir, 'sub', '..', 'index.ts'),
    });

    expect(result).toEqual(['a.ts']);
  });

  it('resolves a relative outputFile against the process cwd', async () => {
    const result = await discover(['src/index.ts', 'src/a.ts'], {
      outputFile: (srcDir) => relative(process.cwd(), join(srcDir, 'index.ts')),
    });

    expect(result).toEqual(['a.ts']);
  });

  it('returns a nested index file that is not the output file', async () => {
    const result = await discover(['src/index.ts', 'src/ui/index.ts']);

    expect(result).toEqual(['ui/index.ts']);
  });

  it('returns an empty list when nothing matches', async () => {
    const result = await discover(['src/a.ts'], { include: 'nothing/**' });

    expect(result).toEqual([]);
  });

  it('does not expand a bare directory name into its contents', async () => {
    const result = await discover(['src/ui/a.ts'], { include: 'ui' });

    expect(result).toEqual([]);
  });

  it.each(['src/.hidden/b.ts', 'src/.dotfile.ts'])(
    'skips the dot entry %s',
    async (path) => {
      const result = await discover(['src/a.ts', path]);

      expect(result).toEqual(['a.ts']);
    },
  );

  describe('built-in excludes', () => {
    it.each([
      'src/dist/a.ts',
      'src/foo/dist/a.ts',
      'src/node_modules/a.ts',
      'src/__tests__/a.ts',
      'src/__test__/a.ts',
      'src/__mocks__/a.ts',
      'src/__mock__/a.ts',
      'src/__fixtures__/a.ts',
      'src/__fixture__/a.ts',
      'src/a.test.ts',
      'src/a.spec.ts',
      'src/a.bench.ts',
      'src/a.test-d.ts',
      'src/a.stories.tsx',
      'src/examples.ts',
    ])('skips %s', async (path) => {
      const result = await discover(['src/keep.ts', path]);

      expect(result).toEqual(['keep.ts']);
    });

    it.each([
      ['src/dist.ts', 'dist.ts'],
      ['src/my-examples.ts', 'my-examples.ts'],
      ['src/mock-data.ts', 'mock-data.ts'],
      ['src/__internal__/a.ts', '__internal__/a.ts'],
    ])('keeps the look-alike %s', async (path, expected) => {
      const result = await discover([path]);

      expect(result).toEqual([expected]);
    });

    it('is not overridden by an include that names an excluded file', async () => {
      const result = await discover(
        ['src/a.test.ts', 'src/dist/b.ts', 'src/c.ts'],
        { include: ['**/*.test.ts', 'dist/*.ts', 'c.ts'] },
      );

      expect(result).toEqual(['c.ts']);
    });
  });

  describe('user exclude', () => {
    it('adds an array of globs to the built-in excludes', async () => {
      const result = await discover(
        ['src/a.ts', 'src/legacy/b.ts', 'src/dist/c.ts'],
        { exclude: ['legacy/**'] },
      );

      expect(result).toEqual(['a.ts']);
    });

    it('accepts a single string glob', async () => {
      const result = await discover(['src/a.ts', 'src/legacy/b.ts'], {
        exclude: 'legacy/**',
      });

      expect(result).toEqual(['a.ts']);
    });

    it('is not applied recursively unless the glob says so', async () => {
      const result = await discover(['src/legacy/a.ts', 'src/x/legacy/b.ts'], {
        exclude: ['legacy/**'],
      });

      expect(result).toEqual(['x/legacy/b.ts']);
    });
  });

  describe('include', () => {
    it('accepts a single string glob', async () => {
      const result = await discover(['src/a.ts', 'src/b.tsx'], {
        include: '*.tsx',
      });

      expect(result).toEqual(['b.tsx']);
    });

    it('reaches a sibling directory with a parent-relative pattern', async () => {
      const result = await discover(['src/a.css.ts', 'shared/b.ts'], {
        include: ['**/*.css.ts', '../shared/*.ts'],
      });

      expect(result).toEqual(['../shared/b.ts', 'a.css.ts']);
    });

    it('selects only index files with BARRELS_INCLUDE', async () => {
      const result = await discover(
        [
          'src/index.ts',
          'src/a.ts',
          'src/ui/index.ts',
          'src/ui/b.tsx',
          'src/ui/index.css',
        ],
        { include: BARRELS_INCLUDE },
      );

      expect(result).toEqual(['ui/index.ts']);
    });
  });
});
