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

import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  barrelFileEntries,
  barrelFileExports,
  codeFileExports,
  toEntries,
} from './extract';

const MARKER = '// __private-exports';

let dir: string;
let counter = 0;

/** Writes a source file into the shared temp directory and returns its path */
async function write(source: string, extension = 'ts'): Promise<string> {
  const filePath = join(dir, `file-${counter++}.${extension}`);

  await writeFile(filePath, source, 'utf-8');

  return filePath;
}

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'indexer-extract-'));
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('codeFileExports', () => {
  describe('hoisted forms', () => {
    it.each([
      ['const', 'export const a = 1;', { code: ['a'], types: [] }],
      ['let', 'export let a = 1;', { code: ['a'], types: [] }],
      ['var', 'export var a = 1;', { code: ['a'], types: [] }],
      [
        'several declarators',
        'export const a = 1, b = 2;',
        { code: ['a', 'b'], types: [] },
      ],
      ['function', 'export function a() {}', { code: ['a'], types: [] }],
      [
        'async function',
        'export async function a() {}',
        { code: ['a'], types: [] },
      ],
      ['class', 'export class A {}', { code: ['A'], types: [] }],
      [
        'abstract class',
        'export abstract class A {}',
        { code: ['A'], types: [] },
      ],
      ['enum', 'export enum A { X }', { code: ['A'], types: [] }],
      ['const enum', 'export const enum A { X }', { code: ['A'], types: [] }],
      ['type', "export type A = 'x';", { code: [], types: ['A'] }],
      ['interface', 'export interface A {}', { code: [], types: ['A'] }],
      [
        'declare const',
        'export declare const a: number;',
        { code: [], types: ['a'] },
      ],
      [
        'declare class',
        'export declare class A {}',
        { code: [], types: ['A'] },
      ],
      [
        'declare enum',
        'export declare enum A { X }',
        { code: [], types: ['A'] },
      ],
      [
        'declare type',
        'export declare type A = 1;',
        { code: [], types: ['A'] },
      ],
      [
        'declare interface',
        'export declare interface A {}',
        { code: [], types: ['A'] },
      ],
      [
        'overloads once',
        'export function a(x: number): number;\nexport function a(x: string): string;\nexport function a(x: unknown): unknown { return x }',
        { code: ['a'], types: [] },
      ],
      [
        'values and types sorted separately',
        'export const b = 1;\nexport const a = 2;\nexport type D = 1;\nexport interface C {}',
        { code: ['a', 'b'], types: ['C', 'D'] },
      ],
    ])('%s', async (_name, source, expected) => {
      const result = await codeFileExports(await write(source));

      expect(result).toEqual(expected);
    });
  });

  describe('skipped forms', () => {
    it.each([
      ['destructured object', 'export const { a, b } = point;'],
      ['destructured array', 'export const [a, b] = point;'],
      ['declare function', 'export declare function a(): void;'],
      ['namespace', 'export namespace A { export const b = 1; }'],
      ['declare module', "export declare module 'a' {}"],
      ['local list', 'const a = 1;\nexport { a };'],
      ['alias list', 'const a = 1;\nexport { a as _a };'],
      ['type list', 'type A = 1;\nexport type { A };'],
      ['empty list', 'export {};'],
      ['re-export', "export { a } from './a';"],
      ['re-export all', "export * from './a';"],
      ['re-export namespace', "export * as a from './a';"],
      ['default function', 'export default function a() {}'],
      ['default expression', 'export default 1;'],
      ['export assignment', 'const a = 1;\nexport = a;'],
      ['export import', 'export import a = b.c;'],
    ])('%s', async (_name, source) => {
      const result = await codeFileExports(await write(source));

      expect(result).toEqual({ code: [], types: [] });
    });
  });

  it('orders names by code unit, not locale', async () => {
    const source =
      'export const a = 1;\nexport const B = 2;\nexport const é = 3;\nexport const _u = 4;';

    const result = await codeFileExports(await write(source));

    expect(result.code).toEqual(['B', '_u', 'a', 'é']);
  });

  describe('private-exports marker', () => {
    it.each([
      ['ts', 'ts'],
      ['tsx', 'tsx'],
    ])('is honored on .%s', async (_name, extension) => {
      const source = `${MARKER}\nexport const a = 1;`;

      const result = await codeFileExports(await write(source, extension));

      expect(result).toEqual({ code: [], types: [] });
    });

    it.each([
      ['CRLF', `${MARKER}\r\nexport const a = 1;`],
      ['trailing space', `${MARKER} \nexport const a = 1;`],
      ['trailing text', `${MARKER} (internal)\nexport const a = 1;`],
      ['byte-order mark', `﻿${MARKER}\nexport const a = 1;`],
      ['uppercase', `${MARKER.toUpperCase()}\nexport const a = 1;`],
      ['leading blank line', `\n${MARKER}\nexport const a = 1;`],
      ['after a comment', `// note\n${MARKER}\nexport const a = 1;`],
      [
        'after a license header',
        `/*\n * License\n */\n\n${MARKER}\nexport const a = 1;`,
      ],
      ['no space after slashes', '//__private-exports\nexport const a = 1;'],
    ])('is not honored for %s', async (_name, source) => {
      const result = await codeFileExports(await write(source));

      expect(result).toEqual({ code: ['a'], types: [] });
    });

    it('does not parse a marked file', async () => {
      const result = await codeFileExports(
        await write(`${MARKER}\nexport const = ;`),
      );

      expect(result).toEqual({ code: [], types: [] });
    });
  });

  describe('syntax errors', () => {
    it('throws an error naming the file and the first parser message', async () => {
      const filePath = await write('export const = ;');

      await expect(codeFileExports(filePath)).rejects.toThrow(filePath);
      await expect(codeFileExports(filePath)).rejects.toThrow(
        /Failed to parse .*with oxc-parser\. \S/,
      );
    });
  });
});

describe('barrelFileExports', () => {
  it.each([
    [
      'export list',
      'const a = 1;\nconst b = 2;\nexport { b, a };',
      { code: ['a', 'b'], types: [] },
    ],
    [
      'alias uses the exported name',
      'const b = 1;\nexport { b as c };',
      { code: ['c'], types: [] },
    ],
    [
      'export type list',
      'type A = 1;\ninterface B {}\nexport type { A, B };',
      { code: [], types: ['A', 'B'] },
    ],
    [
      'inline type specifier',
      "export { a, type B } from './x';",
      { code: ['a'], types: ['B'] },
    ],
    [
      'export from a source',
      "export { x } from './x';\nexport type { T } from './t';",
      { code: ['x'], types: ['T'] },
    ],
    [
      'inline declarations are skipped',
      'export const a = 1;\nexport type B = 1;\nexport function c() {}',
      { code: [], types: [] },
    ],
    [
      'export all is skipped',
      "export * from './x';\nexport * as ns from './y';",
      { code: [], types: [] },
    ],
    [
      'default is skipped',
      'export default function a() {}',
      { code: [], types: [] },
    ],
    ['a file with no exports', 'const a = 1;', { code: [], types: [] }],
  ])('%s', async (_name, source, expected) => {
    expect(await barrelFileExports(await write(source))).toEqual(expected);
  });

  it('honors the marker', async () => {
    const source = `${MARKER}\nconst a = 1;\nexport { a };`;

    expect(await barrelFileExports(await write(source))).toEqual({
      code: [],
      types: [],
    });
  });
});

describe('barrelFileEntries', () => {
  it.each([
    [
      'local export list has no source',
      'const a = 1;\nexport { a };',
      [{ name: 'a', isType: false, local: 'a', source: undefined }],
    ],
    [
      'alias keeps the local name',
      'const b = 1;\nexport { b as c };',
      [{ name: 'c', isType: false, local: 'b', source: undefined }],
    ],
    [
      're-export records the source',
      "export { x as y } from './x';",
      [{ name: 'y', isType: false, local: 'x', source: './x' }],
    ],
    [
      'export type marks every specifier as a type',
      "export type { A, B } from './t';",
      [
        { name: 'A', isType: true, local: 'A', source: './t' },
        { name: 'B', isType: true, local: 'B', source: './t' },
      ],
    ],
    [
      'inline type specifier marks only that specifier',
      "export { a, type B } from './x';",
      [
        { name: 'a', isType: false, local: 'a', source: './x' },
        { name: 'B', isType: true, local: 'B', source: './x' },
      ],
    ],
    [
      'string-literal export name',
      "export { a as 'x-y' } from './x';",
      [{ name: 'x-y', isType: false, local: 'a', source: './x' }],
    ],
  ])('%s', async (_name, source, expected) => {
    expect(await barrelFileEntries(await write(source))).toStrictEqual(
      expected,
    );
  });

  it('returns no entries for a marked file', async () => {
    const source = `${MARKER}\nconst a = 1;\nexport { a };`;

    expect(await barrelFileEntries(await write(source))).toEqual([]);
  });

  it('preserves statement order and skips inline declarations', async () => {
    const source =
      "export const z = 1;\nexport { b } from './b';\nexport { a } from './a';";

    expect(await barrelFileEntries(await write(source))).toStrictEqual([
      { name: 'b', isType: false, local: 'b', source: './b' },
      { name: 'a', isType: false, local: 'a', source: './a' },
    ]);
  });

  it('combines a type-only export with an alias', async () => {
    const source = "export type { A as B } from './t';";

    expect(await barrelFileEntries(await write(source))).toStrictEqual([
      { name: 'B', isType: true, local: 'A', source: './t' },
    ]);
  });
});

describe('toEntries', () => {
  it('maps code names then type names to source-less entries', () => {
    expect(toEntries({ code: ['a', 'b'], types: ['T'] })).toStrictEqual([
      { name: 'a', isType: false, local: 'a' },
      { name: 'b', isType: false, local: 'b' },
      { name: 'T', isType: true, local: 'T' },
    ]);
  });

  it('returns an empty list for empty exports', () => {
    expect(toEntries({ code: [], types: [] })).toEqual([]);
  });
});
