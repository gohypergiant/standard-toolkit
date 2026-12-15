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

import { describe, expect, it } from 'vitest';
import {
  aggregateExports,
  compareNames,
  getFileTree,
  getSpecifier,
  type TreeInput,
} from './tree';

const empty = { code: [], types: [] };

function statements(inputs: TreeInput[]): string[] {
  return aggregateExports(getFileTree(inputs));
}

describe('getSpecifier', () => {
  it.each([
    ['top.ts', './top'],
    ['foo/index.ts', './foo'],
    ['deep/er/index.tsx', './deep/er'],
    ['foo.module.ts', './foo.module'],
    ['foo.css.ts', './foo.css'],
    ['comp.jsx', './comp'],
    ['Idx/Index.ts', './Idx/Index'],
    ['x.d.ts', './x.d'],
    ['dtsdir/index.d.ts', './dtsdir/index.d'],
    ['../shared/tokens.ts', '../shared/tokens'],
    ['../shared/index.ts', '../shared'],
    ['stepper\\back.ts', './stepper/back'],
  ])('%s becomes %s', (path, expected) => {
    expect(getSpecifier(path)).toBe(expected);
  });
});

describe('aggregateExports', () => {
  it('emits value and type statements per file with relative specifiers', () => {
    const result = statements([
      {
        path: 'coordinates/types.ts',
        exports: { code: ['MAX_LAT'], types: ['Hemisphere', 'LatLon'] },
      },
    ]);

    expect(result).toEqual([
      "export { MAX_LAT } from './coordinates/types';",
      "export type { Hemisphere, LatLon } from './coordinates/types';",
    ]);
  });

  it('reaches a sibling directory with a ../ path', () => {
    const result = statements([
      { path: 'a.css.ts', exports: { code: ['a'], types: [] } },
      { path: '../shared/tokens.ts', exports: { code: ['t'], types: [] } },
    ]);

    expect(result).toEqual([
      "export { t } from '../shared/tokens';",
      "export { a } from './a.css';",
    ]);
  });

  it('produces identical output for shuffled input order', () => {
    const inputs: TreeInput[] = [
      'z.ts',
      'a/b/c.ts',
      'a/b.ts',
      'a/index.ts',
      'm/n/index.tsx',
      'B.ts',
      '_u.ts',
    ].map((path) => ({ path, exports: { code: [path], types: [] } }));
    const reversed = [...inputs].reverse();
    const rotated = [...inputs.slice(3), ...inputs.slice(0, 3)];

    const expected = statements(inputs);

    expect(statements(reversed)).toEqual(expected);
    expect(statements(rotated)).toEqual(expected);
  });

  it('skips files without exports', () => {
    expect(statements([{ path: 'a.ts', exports: empty }])).toEqual([]);
  });
});

describe('compareNames', () => {
  it('orders by code unit: B, _u, a, é', () => {
    const names = ['é', 'a', '_u', 'B'];

    expect(names.sort(compareNames)).toEqual(['B', '_u', 'a', 'é']);
  });

  it('returns 0 for equal names', () => {
    expect(compareNames('a', 'a')).toBe(0);
  });
});
