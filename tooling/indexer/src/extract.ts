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

import { readFile } from 'node:fs/promises';
import {
  type Declaration,
  type ExportNamedDeclaration,
  type ModuleExportName,
  parseSync,
} from 'oxc-parser';
import { sortExports } from './tree';

/** Exported names split by kind: runtime values in `code`, type-only names in `types` */
export type FileExports = { code: string[]; types: string[] };

/**
 * Parses the file and returns its named export statements. Files that start
 * with `// __private-exports` opt out of being hoisted into the barrel.
 */
export async function getNamedExports(
  filePath: string,
): Promise<ExportNamedDeclaration[]> {
  const contents = await readFile(filePath, 'utf-8');

  if (contents.startsWith('// __private-exports\n')) {
    return [];
  }

  const { program, errors } = parseSync(filePath, contents, {
    sourceType: 'module',
  });

  if (errors.length > 0) {
    throw new Error(
      `Failed to parse ${filePath} with oxc-parser. ${errors[0]?.message}`,
    );
  }

  // Only `ExportNamedDeclaration` nodes are returned: inline declarations,
  // `export { a }` lists and `export { a } from 'x'`. `export * from`
  // (ExportAllDeclaration) is deliberately not collected, so barrel consumers
  // can't see star re-exports.
  return program.body.filter(
    (node): node is ExportNamedDeclaration =>
      node.type === 'ExportNamedDeclaration',
  );
}

/** Names bound by an `export <declaration>` statement */
export function getDeclarationNames(declaration: Declaration | null): string[] {
  if (!declaration) {
    return [];
  }

  switch (declaration.type) {
    case 'VariableDeclaration':
      return declaration.declarations.flatMap((declarator) =>
        declarator.id.type === 'Identifier' ? [declarator.id.name] : [],
      );
    case 'FunctionDeclaration':
    case 'ClassDeclaration':
      return declaration.id ? [declaration.id.name] : [];
    case 'TSEnumDeclaration':
    case 'TSTypeAliasDeclaration':
    case 'TSInterfaceDeclaration':
      return [declaration.id.name];
    default:
      return [];
  }
}

/** Get all of the exports from the given *code* file. Split between code and type */
export async function codeFileExports(filePath: string): Promise<FileExports> {
  const exports: FileExports = { code: [], types: [] };

  for (const node of await getNamedExports(filePath)) {
    const names = getDeclarationNames(node.declaration);
    const target = node.exportKind === 'type' ? exports.types : exports.code;

    target.push(...names);
  }

  return sortExports(exports);
}

/**
 * One exported name, with where it came from. `source` is the module specifier
 * of `export { local as name } from 'source'`, and is absent for inline
 * declarations and `export { local as name }` lists.
 */
export type ExportEntry = {
  name: string;
  isType: boolean;
  /** Name in the source module (equals `name` unless aliased) */
  local: string;
  source?: string;
};

function getExportedName(exported: ModuleExportName): string {
  return exported.type === 'Identifier' ? exported.name : exported.value;
}

/** Export specifiers of the given *barrel* file, with their sources */
export async function barrelFileEntries(
  filePath: string,
): Promise<ExportEntry[]> {
  const entries: ExportEntry[] = [];

  for (const node of await getNamedExports(filePath)) {
    for (const specifier of node.specifiers) {
      const name = getExportedName(specifier.exported);

      entries.push({
        name,
        isType: node.exportKind === 'type' || specifier.exportKind === 'type',
        local: getExportedName(specifier.local),
        source: node.source?.value,
      });
    }
  }

  return entries;
}

/** Entries for names declared in the file itself, which have no source */
export function toEntries(exports: FileExports): ExportEntry[] {
  return [
    ...exports.code.map((name) => ({ name, isType: false, local: name })),
    ...exports.types.map((name) => ({ name, isType: true, local: name })),
  ];
}

/** Get all of the exports from the given *barrel* file. Split between code and type */
export async function barrelFileExports(
  filePath: string,
): Promise<FileExports> {
  const exports: FileExports = { code: [], types: [] };

  for (const entry of await barrelFileEntries(filePath)) {
    (entry.isType ? exports.types : exports.code).push(entry.name);
  }

  return sortExports(exports);
}
