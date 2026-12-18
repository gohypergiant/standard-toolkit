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

import { stat } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import {
  barrelFileEntries,
  type ExportEntry,
  type FileExports,
} from './extract';
import { compareNames, sortExports } from './tree';

const EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'];
const HAS_EXTENSION = /\.[tj]sx?$/;

/** One output-relative file and the export entries extracted from it */
export type DedupeInput = {
  /** Path relative to the output file's directory */
  path: string;
  entries: ExportEntry[];
};

/** Reads the export entries of one file, resolving to the same list on repeat calls */
export type EntryReader = (file: string) => Promise<ExportEntry[]>;

/**
 * Reads `barrelFileEntries` once per file, so a run parses each file once
 * @returns {EntryReader} Reader that memoizes entries by file path
 * @example
 * ```typescript
 * const readEntries = createEntryReader();
 * const entries = await readEntries('/repo/src/a.ts');
 * ```
 */
export function createEntryReader(): EntryReader {
  const cache = new Map<string, Promise<ExportEntry[]>>();

  return (file) => {
    let entries = cache.get(file);

    if (!entries) {
      entries = barrelFileEntries(file);
      cache.set(file, entries);
    }

    return entries;
  };
}

/** Options for `dedupe` */
export type DedupeOptions = {
  /** Reader shared with the extraction step. Default: a fresh one */
  readEntries?: EntryReader;
  /** Absolute directory of the output file */
  outputDir: string;
  /** Directory the run targets, used to display origins */
  cwd: string;
  inputs: DedupeInput[];
};

type Origin = {
  /** Identity of the declaration an entry ends at */
  key: string;
  /** Re-export hops between the entry and its origin */
  hops: number;
};

type Candidate = { input: DedupeInput; entry: ExportEntry; origin: Origin };

async function isFile(path: string): Promise<boolean> {
  return (await stat(path).catch(() => undefined))?.isFile() ?? false;
}

/**
 * Finds the file a relative specifier points at, using the specifier rules
 * @param from - Absolute path of the file containing the specifier
 * @param specifier - Relative specifier, with or without an extension
 * @returns The first existing file path, or `undefined` if none match
 */
async function resolveFile(
  from: string,
  specifier: string,
): Promise<string | undefined> {
  const target = resolve(dirname(from), specifier);
  const candidates = [
    ...(HAS_EXTENSION.test(target) ? [target] : []),
    ...EXTENSIONS.map((extension) => `${target}${extension}`),
    ...EXTENSIONS.map((extension) => `${target}/index${extension}`),
  ];

  for (const candidate of candidates) {
    if (await isFile(candidate)) {
      return candidate;
    }
  }

  return undefined;
}

/**
 * Displays an origin key: a path relative to the run, or a specifier
 * @param key - Origin key in the form `<path or specifier>#<local name>`
 * @param cwd - Directory the displayed path is made relative to
 * @returns Display text in the form `<where> (<local name>)`
 */
function label(key: string, cwd: string): string {
  const separator = key.lastIndexOf('#');
  const where = key.slice(0, separator);
  const local = key.slice(separator + 1);
  const shown =
    where.startsWith('/') || /^[A-Za-z]:[\\/]/.test(where)
      ? relative(cwd, where).replaceAll('\\', '/')
      : where;

  return `${shown} (${local})`;
}

/**
 * Collapses exports reached by several paths and rejects different exports
 * that share a name.
 * @param options - Dedupe configuration
 * @param options.readEntries - Reader shared with the extraction step; defaults to a fresh one
 * @param options.outputDir - Absolute directory of the output file
 * @param options.cwd - Directory the run targets, used to display origins
 * @param options.inputs - Files and entries to dedupe
 * @returns One `FileExports` per input, in input order, with sorted names
 * @throws {Error} When different exports share a name; thrown before anything is written
 * @example
 * ```typescript
 * const result = await dedupe({
 *   outputDir: '/repo/src',
 *   cwd: '/repo',
 *   inputs: [{ path: 'a.ts', entries: [] }],
 * });
 * ```
 */
export async function dedupe(options: DedupeOptions): Promise<FileExports[]> {
  const { outputDir, cwd, inputs } = options;
  const entriesOf = options.readEntries ?? createEntryReader();

  /** Follows relative re-exports depth-first until the declaring file */
  async function follow(
    file: string,
    entry: ExportEntry,
    chain: string[],
  ): Promise<Origin> {
    const start = `${file}#${entry.name}`;

    if (entry.source === undefined) {
      return { key: start, hops: 0 };
    }

    if (!entry.source.startsWith('.')) {
      return { key: `${entry.source}#${entry.local}`, hops: 0 };
    }

    const target = await resolveFile(file, entry.source);

    if (!target) {
      const missing = resolve(dirname(file), entry.source);

      return { key: `${missing}#${entry.local}`, hops: 0 };
    }

    const key = `${target}#${entry.local}`;
    const seen = chain.indexOf(key);

    if (seen !== -1) {
      // A cycle has no declaration, so every member agrees on the same key
      return { key: chain.slice(seen).sort(compareNames)[0] ?? key, hops: 0 };
    }

    const next = (await entriesOf(target)).find(
      (candidate) => candidate.name === entry.local,
    );

    if (!next) {
      return { key, hops: 1 };
    }

    const origin = await follow(target, next, [...chain, key]);

    return { key: origin.key, hops: origin.hops + 1 };
  }

  const sorted = [...inputs].sort((left, right) =>
    compareNames(left.path, right.path),
  );
  const byName = new Map<string, Candidate[]>();

  const candidates = await Promise.all(
    sorted.flatMap((input) => {
      const file = resolve(outputDir, input.path);

      return input.entries.map(
        async (entry): Promise<Candidate> => ({
          input,
          entry,
          origin: await follow(file, entry, [`${file}#${entry.name}`]),
        }),
      );
    }),
  );

  for (const candidate of candidates) {
    const group = byName.get(candidate.entry.name) ?? [];

    group.push(candidate);
    byName.set(candidate.entry.name, group);
  }

  const conflicts: string[] = [];
  const winners = new Map<DedupeInput, FileExports>(
    inputs.map((input) => [input, { code: [], types: [] }]),
  );

  for (const [name, group] of byName) {
    const keys = [...new Set(group.map(({ origin }) => origin.key))].sort(
      compareNames,
    );

    if (keys.length > 1) {
      const origins = keys.map((key) => label(key, cwd)).join(' and ');

      conflicts.push(
        `Conflicting exports named '${name}': ${origins}. Exclude one of the files, or start it with // __private-exports to keep it out of the barrel.`,
      );

      continue;
    }

    // One origin: a value wins over a type, then the closest entry wins
    const hasValue = group.some(({ entry }) => !entry.isType);
    const pool = group.filter(({ entry }) => !(hasValue && entry.isType));
    const winner = pool.reduce((best, candidate) =>
      candidate.origin.hops < best.origin.hops ? candidate : best,
    );

    winners.get(winner.input)?.[hasValue ? 'code' : 'types'].push(name);
  }

  if (conflicts.length) {
    throw new Error(conflicts.join('\n'));
  }

  return inputs.map((input) => sortExports(winners.get(input) as FileExports));
}
