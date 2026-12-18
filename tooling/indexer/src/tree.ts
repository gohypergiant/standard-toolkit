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

import type { FileExports } from './extract';

/**
 * Matches a trailing `/index` file so it collapses into its directory.
 * `Index.ts` and `index.d.ts` are deliberately not matched.
 */
const INDEX_REGEX = /[\\/]index\.[tj]sx?$/;

/** Matches the source extension that output specifiers drop. */
const EXT_REGEX = /\.[tj]sx?$/;

/** A file in the export tree, with its extracted exports. */
export type FileNode = {
  name: string;
  type: 'file';
  /** Path relative to the output file's directory, forward slashes */
  path: string;
  exports: FileExports;
};

/** A directory in the export tree. */
export type DirectoryNode = {
  name: string;
  type: 'dir';
  children: TreeNode[];
};

/** A file or directory in the export tree. */
export type TreeNode = FileNode | DirectoryNode;

/** A file path and its exports, the input to `getFileTree`. */
export type TreeInput = { path: string; exports: FileExports };

/**
 * Compares two names by code unit, so generated barrels do not depend on the host locale.
 *
 * @param left - The first name.
 * @param right - The second name.
 * @returns A negative number if `left` sorts first, a positive number if `right` does, otherwise 0.
 *
 * @example
 * ```typescript
 * ['b', 'a'].sort(compareNames); // ['a', 'b']
 * ```
 */
export function compareNames(left: string, right: string): number {
  if (left < right) {
    return -1;
  }

  if (left > right) {
    return 1;
  }

  return 0;
}

/**
 * Sorts the code and type export names alphabetically.
 *
 * @param exports - The exports to sort.
 * @returns The same `exports` object, now sorted.
 *
 * @remarks
 * Sorts in place: the input is mutated, not copied.
 *
 * @example
 * ```typescript
 * sortExports({ code: ['b', 'a'], types: ['Y', 'X'] });
 * // { code: ['a', 'b'], types: ['X', 'Y'] }
 * ```
 */
export function sortExports(exports: FileExports): FileExports {
  exports.code.sort(compareNames);
  exports.types.sort(compareNames);

  return exports;
}

/**
 * Builds a tree of the files with their exports.
 *
 * @param inputs - Files and their exports. Paths are relative to the output file's directory and may start with `../`.
 * @returns The root nodes of the tree, with directories created as needed.
 *
 * @example
 * ```typescript
 * getFileTree([{ path: 'a/b.ts', exports: { code: ['b'], types: [] } }]);
 * // [{ name: 'a', type: 'dir', children: [{ name: 'b.ts', type: 'file', ... }] }]
 * ```
 */
export function getFileTree(inputs: TreeInput[]): TreeNode[] {
  const roots: TreeNode[] = [];
  const directories = new Map<string, DirectoryNode>();

  for (const input of inputs) {
    const normalized = input.path.replaceAll('\\', '/');
    const parts = normalized.split('/');
    const file = parts.pop();
    let siblings = roots;
    let partPath = '';

    for (const part of parts) {
      partPath += `${part}/`;
      let directory = directories.get(partPath);

      if (!directory) {
        directory = { name: part, type: 'dir', children: [] };
        directories.set(partPath, directory);
        siblings.push(directory);
      }

      siblings = directory.children;
    }

    if (file) {
      siblings.push({
        name: file,
        type: 'file',
        path: normalized,
        exports: input.exports,
      });
    }
  }

  return roots;
}

/**
 * Converts a file path relative to the output file's directory into a module specifier.
 *
 * @param relativePath - The file path, with either slash style.
 * @returns The specifier without extension, with `/index` files collapsed into their directory.
 *
 * @example
 * ```typescript
 * getSpecifier('deep/er/index.tsx'); // './deep/er'
 * getSpecifier('../a/b.ts'); // '../a/b'
 * ```
 */
export function getSpecifier(relativePath: string): string {
  const normalized = relativePath.replaceAll('\\', '/');
  const prefixed = normalized.startsWith('../')
    ? normalized
    : `./${normalized}`;

  return prefixed.replace(INDEX_REGEX, '').replace(EXT_REGEX, '');
}

/**
 * Converts the leaf exports of a tree into ESM export statements.
 *
 * @param children - The tree nodes to walk; directories are flattened recursively.
 * @returns One `export` line per file for code and one `export type` line per file for types, sorted by name.
 *
 * @example
 * ```typescript
 * aggregateExports(getFileTree(inputs));
 * // ["export { b } from './a/b';", "export type { B } from './a/b';"]
 * ```
 */
export function aggregateExports(children: TreeNode[]): string[] {
  const exports: string[] = [];
  const sortedChildren = [...children].sort((left, right) =>
    compareNames(left.name, right.name),
  );

  for (const child of sortedChildren) {
    if (child.type === 'dir') {
      exports.push(...aggregateExports(child.children));

      continue;
    }

    const shortenedPath = getSpecifier(child.path);

    if (child.exports.code.length) {
      exports.push(
        `export { ${child.exports.code.join(', ')} } from '${shortenedPath}';`,
      );
    }

    if (child.exports.types.length) {
      exports.push(
        `export type { ${child.exports.types.join(', ')} } from '${shortenedPath}';`,
      );
    }
  }

  return exports;
}
