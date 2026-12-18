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

import { dirname, resolve } from 'node:path';
import { globby } from 'globby';

/** Always skipped, at any depth. A user `exclude` adds to these. */
export const BUILT_IN_EXCLUDES: readonly string[] = [
  '**/node_modules',
  '**/dist',
  '**/__{fixtures,fixture,mocks,mock,tests,test}__',
  '**/*.{bench,spec,test,test-d,stories}.*',
  '**/examples.*',
];

/** Include glob used when none is configured: every source file under the output directory. */
export const DEFAULT_INCLUDE = '**/*.{ts,tsx,js,jsx}';

/** Include glob used in barrels mode: matches only existing `index` files. */
export const BARRELS_INCLUDE = '**/index.{ts,tsx,js,jsx}';

/** Inputs for {@link discoverInputs}. */
export type DiscoverOptions = {
  /** Path of the file that will be written; a relative path resolves against the current working directory */
  outputFile: string;
  /** Globs relative to the output file's directory, passed verbatim */
  include: string | string[];
  /** Globs added to the built-in excludes, passed verbatim */
  exclude: string | string[];
};

/**
 * Finds the input files, as paths relative to the output file's directory. The
 * output file itself is never an input.
 *
 * @param options - Output file location and the include/exclude globs to apply.
 * @returns Matching file paths, relative to the output file's directory.
 */
export async function discoverInputs(
  options: DiscoverOptions,
): Promise<string[]> {
  const { include, exclude } = options;
  const outputFile = resolve(options.outputFile);
  const cwd = dirname(outputFile);
  const files = await globby(include, {
    cwd,
    ignore: [...BUILT_IN_EXCLUDES, ...[exclude].flat()],
    // The patterns are used exactly as written
    expandDirectories: false,
    onlyFiles: true,
  });

  return files.filter((file) => resolve(cwd, file) !== outputFile);
}
