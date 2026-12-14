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
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createEntryReader, dedupe } from './dedupe';
import { barrelFileEntries } from './extract';

let root: string;
let counter = 0;

/** Writes the files into a fresh case directory and returns its paths */
async function setup(files: Record<string, string>) {
  const dir = join(root, `case-${counter++}`);

  await mkdir(join(dir, 'src'), { recursive: true });

  for (const [name, contents] of Object.entries(files)) {
    await mkdir(dirname(join(dir, name)), { recursive: true });
    await writeFile(join(dir, name), contents, 'utf-8');
  }

  return { dir, outputDir: join(dir, 'src') };
}

/** Writes the files, then dedupes the given inputs the way barrels mode does */
async function dedupeBarrels(
  files: Record<string, string>,
  inputPaths: string[],
) {
  const { dir, outputDir } = await setup(files);
  const inputs = await Promise.all(
    inputPaths.map(async (path) => ({
      path,
      entries: await barrelFileEntries(join(outputDir, path)),
    })),
  );

  return dedupe({ outputDir, cwd: dir, inputs });
}

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'indexer-dedupe-'));
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

describe('dedupe', () => {
  it('keeps the entry closest to the origin of a re-export chain', async () => {
    const result = await dedupeBarrels(
      {
        'src/ui/index.ts': "export { Button } from './button';",
        'src/ui/button/index.ts': "export { Button } from './button';",
        'src/ui/button/button.ts': 'export const Button = 1;',
      },
      ['ui/index.ts', 'ui/button/index.ts'],
    );

    expect(result).toEqual([
      { code: [], types: [] },
      { code: ['Button'], types: [] },
    ]);
  });

  it('terminates on a cycle and emits the name once, from the first input', async () => {
    const result = await dedupeBarrels(
      {
        'src/a/index.ts': "export { Shared } from '../b';",
        'src/b/index.ts': "export { Shared } from '../a';",
      },
      ['a/index.ts', 'b/index.ts'],
    );

    expect(result).toEqual([
      { code: ['Shared'], types: [] },
      { code: [], types: [] },
    ]);
  });

  it('collapses two entries that end at the same package specifier', async () => {
    const result = await dedupeBarrels(
      {
        'src/a/index.ts': "export { z } from 'zod';",
        'src/b/index.ts': "export { z } from 'zod';",
      },
      ['a/index.ts', 'b/index.ts'],
    );

    expect(result).toEqual([
      { code: ['z'], types: [] },
      { code: [], types: [] },
    ]);
  });

  it('follows an aliased re-export to its origin', async () => {
    const result = await dedupeBarrels(
      {
        'src/a/index.ts': "export { Inner as Outer } from './inner';",
        'src/a/inner.ts': 'export const Inner = 1;',
        'src/b/index.ts': "export { Inner as Outer } from '../a/inner';",
      },
      ['a/index.ts', 'b/index.ts'],
    );

    expect(result).toEqual([
      { code: ['Outer'], types: [] },
      { code: [], types: [] },
    ]);
  });

  it('lets a later, closer entry replace an earlier, farther one', async () => {
    const result = await dedupeBarrels(
      {
        'src/a/index.ts': "export { N } from '../b/mid';",
        'src/b/mid.ts': "export { N } from './n';",
        'src/b/n.ts': 'export const N = 1;',
        'src/z/index.ts': "export { N } from '../b/n';",
      },
      ['a/index.ts', 'z/index.ts'],
    );

    expect(result).toEqual([
      { code: [], types: [] },
      { code: ['N'], types: [] },
    ]);
  });

  it('orders conflicting origins by code unit, not locale', async () => {
    await expect(
      dedupeBarrels(
        {
          'src/B/index.ts': "export { X } from './x';",
          'src/B/x.ts': '',
          'src/a/index.ts': "export { X } from './x';",
          'src/a/x.ts': '',
        },
        ['a/index.ts', 'B/index.ts'],
      ),
    ).rejects.toThrow(
      "Conflicting exports named 'X': src/B/x.ts (X) and src/a/x.ts (X).",
    );
  });

  it('reports different origins for one name', async () => {
    await expect(
      dedupeBarrels(
        {
          'src/a/index.ts': "export { X } from './x';",
          'src/a/x.ts': '',
          'src/b/index.ts': "export type { X } from './x';",
          'src/b/x.ts': '',
        },
        ['a/index.ts', 'b/index.ts'],
      ),
    ).rejects.toThrow(
      "Conflicting exports named 'X': src/a/x.ts (X) and src/b/x.ts (X). Exclude one of the files, or start it with // __private-exports to keep it out of the barrel.",
    );
  });

  it('merges a value and a type from one origin into a value', async () => {
    const result = await dedupeBarrels(
      {
        'src/index-a.ts': [
          "export { Side } from './side';",
          "export type { Side } from './side';",
        ].join('\n'),
        'src/side.ts': '',
      },
      ['index-a.ts'],
    );

    expect(result).toEqual([{ code: ['Side'], types: [] }]);
  });

  it('treats a missing relative target as its own origin without throwing', async () => {
    const result = await dedupeBarrels(
      {
        'src/a/index.ts': "export { Ghost } from './nope';",
        'src/b/index.ts': "export { Ghost } from '../a/nope';",
      },
      ['a/index.ts', 'b/index.ts'],
    );

    expect(result).toEqual([
      { code: ['Ghost'], types: [] },
      { code: [], types: [] },
    ]);
  });

  it('reports a conflict when two missing targets differ', async () => {
    await expect(
      dedupeBarrels(
        {
          'src/a/index.ts': "export { Ghost } from './nope';",
          'src/b/index.ts': "export { Ghost } from './other';",
        },
        ['a/index.ts', 'b/index.ts'],
      ),
    ).rejects.toThrow(
      /'Ghost': src\/a\/nope \(Ghost\) and src\/b\/other \(Ghost\)/,
    );
  });

  it('reports a conflict between different package specifiers, shown as written', async () => {
    await expect(
      dedupeBarrels(
        {
          'src/a/index.ts': "export { z } from 'zod';",
          'src/b/index.ts': "export { z } from 'valibot';",
        },
        ['a/index.ts', 'b/index.ts'],
      ),
    ).rejects.toThrow(/'z': valibot \(z\) and zod \(z\)/);
  });

  it('puts a name exported only as a type into types', async () => {
    const result = await dedupeBarrels(
      {
        'src/a/index.ts': "export type { T } from './t';",
        'src/a/t.ts': 'export type T = 1;',
      },
      ['a/index.ts'],
    );

    expect(result).toEqual([{ code: [], types: ['T'] }]);
  });

  it('lets a farther value beat a closer type from the same origin', async () => {
    const result = await dedupeBarrels(
      {
        'src/a/index.ts': "export type { S } from './s';",
        'src/a/mid.ts': "export { S } from './s';",
        'src/a/s.ts': 'export const S = 1;',
        'src/b/index.ts': "export { S } from '../a/mid';",
      },
      ['a/index.ts', 'b/index.ts'],
    );

    expect(result).toEqual([
      { code: [], types: [] },
      { code: ['S'], types: [] },
    ]);
  });

  it('keeps the first input by path when hops are equal', async () => {
    const result = await dedupeBarrels(
      {
        'src/a/index.ts': "export { N } from '../b/n';",
        'src/b/index.ts': "export { N } from './n';",
        'src/b/n.ts': 'export const N = 1;',
      },
      ['b/index.ts', 'a/index.ts'],
    );

    expect(result).toEqual([
      { code: [], types: [] },
      { code: ['N'], types: [] },
    ]);
  });

  it('lets a local declaration beat a re-export of itself', async () => {
    const result = await dedupeBarrels(
      {
        'src/a/index.ts': 'const L = 1;\nexport { L };',
        'src/b/index.ts': "export { L } from '../a';",
      },
      ['a/index.ts', 'b/index.ts'],
    );

    expect(result).toEqual([
      { code: ['L'], types: [] },
      { code: [], types: [] },
    ]);
  });

  it.each([
    ['./x', 'x.ts', '../a/x.ts'],
    ['./x', 'x/index.ts', '../a/x/index.ts'],
    ['./x', 'x.tsx', '../a/x.tsx'],
    ['./x.ts', 'x.ts', '../a/x'],
    ['./x', 'x.js', '../a/x.js'],
    ['./x', 'x.jsx', '../a/x.jsx'],
    ['./x', 'x/index.tsx', '../a/x/index.tsx'],
    ['./x', 'x/index.js', '../a/x/index.js'],
  ])(
    'resolves %s to %s, the same origin as %s',
    async (specifier, file, direct) => {
      const result = await dedupeBarrels(
        {
          'src/a/index.ts': `export { V } from '${specifier}';`,
          [`src/a/${file}`]: 'export const V = 1;',
          'src/b/index.ts': `export { V } from '${direct}';`,
        },
        ['a/index.ts', 'b/index.ts'],
      );

      expect(result).toEqual([
        { code: ['V'], types: [] },
        { code: [], types: [] },
      ]);
    },
  );

  it('prefers a file over a directory index for the same specifier', async () => {
    const result = await dedupeBarrels(
      {
        'src/a/index.ts': "export { V } from './x';",
        'src/a/x.ts': 'export const V = 1;',
        'src/a/x/index.ts': 'export const V = 2;',
        'src/b/index.ts': "export { V } from '../a/x.ts';",
      },
      ['a/index.ts', 'b/index.ts'],
    );

    expect(result).toEqual([
      { code: ['V'], types: [] },
      { code: [], types: [] },
    ]);
  });

  it('uses the supplied reader for re-export targets', async () => {
    const { dir, outputDir } = await setup({
      'src/a/index.ts': '',
      'src/b/index.ts': '',
      'src/n.ts': '',
    });
    const readEntries = vi.fn(async (_file: string) => [
      { name: 'N', local: 'N', isType: false },
    ]);
    const entry = {
      name: 'N',
      local: 'N',
      isType: false,
      source: '../n',
    };

    const result = await dedupe({
      outputDir,
      cwd: dir,
      readEntries,
      inputs: [
        { path: 'a/index.ts', entries: [entry] },
        { path: 'b/index.ts', entries: [entry] },
      ],
    });

    expect(result).toEqual([
      { code: ['N'], types: [] },
      { code: [], types: [] },
    ]);
    expect(readEntries.mock.calls.map(([file]) => file)).toEqual([
      join(outputDir, 'n.ts'),
      join(outputDir, 'n.ts'),
    ]);
  });

  it('sorts names within each input', async () => {
    const result = await dedupeBarrels(
      {
        'src/a/index.ts': [
          "export { b } from './m';",
          "export { a } from './m';",
          "export type { T } from './m';",
        ].join('\n'),
        'src/a/m.ts': '',
      },
      ['a/index.ts'],
    );

    expect(result).toEqual([{ code: ['a', 'b'], types: ['T'] }]);
  });

  it('returns nothing for no inputs', async () => {
    const { dir, outputDir } = await setup({});

    await expect(dedupe({ outputDir, cwd: dir, inputs: [] })).resolves.toEqual(
      [],
    );
  });

  it('lists every conflict in one error, one per line', async () => {
    const error = await dedupeBarrels(
      {
        'src/a/index.ts': [
          "export { X } from './x';",
          "export { Y } from './y';",
        ].join('\n'),
        'src/a/x.ts': '',
        'src/a/y.ts': '',
        'src/b/index.ts': [
          "export { X } from '../c/x';",
          "export { Y } from '../c/y';",
        ].join('\n'),
        'src/c/x.ts': '',
        'src/c/y.ts': '',
      },
      ['a/index.ts', 'b/index.ts'],
    ).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toMatch(
      /^Conflicting exports named 'X': src\/a\/x\.ts \(X\) and src\/c\/x\.ts \(X\)\..*\nConflicting exports named 'Y': src\/a\/y\.ts \(Y\) and src\/c\/y\.ts \(Y\)\./,
    );
  });
});

describe('createEntryReader', () => {
  it('reads each file once and shares the result', async () => {
    const read = createEntryReader();
    const file = join(root, 'reader-case.ts');

    await writeFile(file, 'export const A = 1;', 'utf-8');

    const [first, second] = await Promise.all([read(file), read(file)]);

    expect(second).toBe(first);
  });

  it('returns separate results per file and reuses a settled one', async () => {
    const read = createEntryReader();
    const a = join(root, 'reader-a.ts');
    const b = join(root, 'reader-b.ts');

    await writeFile(a, 'const A = 1;\nexport { A };', 'utf-8');
    await writeFile(b, 'const B = 1;\nexport { B };', 'utf-8');

    const firstA = await read(a);

    expect(firstA.map(({ name }) => name)).toEqual(['A']);
    expect((await read(b)).map(({ name }) => name)).toEqual(['B']);
    expect(await read(a)).toBe(firstA);
  });
});
