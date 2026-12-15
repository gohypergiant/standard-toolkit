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

import { access } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Argument passed to a custom formatter function */
export type FormatterInput = {
  /** Absolute path of the file that will be written */
  filePath: string;
  /** Generated text, before formatting */
  text: string;
  /** Directory the run targets */
  cwd: string;
};

/** Custom formatter. Receives the generated text and returns the text to write */
export type Formatter = (input: FormatterInput) => string | Promise<string>;

/** Options accepted from an `indexer.config.*` file. Every key is optional */
export type IndexerConfig = {
  /** Output file, relative to the target directory. Default `src/index.ts` */
  output?: string;
  /** Globs relative to the output file's directory */
  include?: string | string[];
  /** Globs added to the built-in excludes */
  exclude?: string | string[];
  /** Replaces the whole top-of-file text */
  banner?: string;
  /** Emit a `'use client';` directive */
  client?: boolean;
  /** Collect names from the inputs' `export { }` specifiers */
  barrels?: boolean;
  /** Built-in formatter name or a function. Default `biome` */
  formatter?: 'biome' | 'none' | Formatter;
};

/**
 * Identity helper that types a config file's default export
 * @param config - The indexer config object
 * @returns The same config object, unchanged
 * @example
 * ```typescript
 * // indexer.config.ts
 * import { defineConfig } from '@accelint/indexer';
 *
 * export default defineConfig({ output: 'src/index.ts', client: true });
 * ```
 */
export function defineConfig(config: IndexerConfig): IndexerConfig {
  return config;
}

/** Result of `loadConfig`: the validated config and the file it came from */
export type LoadedConfig = {
  config: IndexerConfig;
  /** Absolute path of the config file, when one was used */
  file?: string;
};

/** Config file names, in the order they are tried within one directory */
const CONFIG_FILE_NAMES = [
  'indexer.config.mjs',
  'indexer.config.js',
  'indexer.config.mts',
  'indexer.config.ts',
];

const TYPESCRIPT_CONFIG_REGEX = /\.m?ts$/;

const KEY_CHECKS: Record<keyof IndexerConfig, (value: unknown) => boolean> = {
  output: (value) => typeof value === 'string',
  include: isStringOrStringArray,
  exclude: isStringOrStringArray,
  banner: (value) => typeof value === 'string',
  client: (value) => typeof value === 'boolean',
  barrels: (value) => typeof value === 'boolean',
  formatter: (value) =>
    value === 'biome' || value === 'none' || typeof value === 'function',
};

const KEY_EXPECTATIONS: Record<keyof IndexerConfig, string> = {
  output: 'a string',
  include: 'a string or an array of strings',
  exclude: 'a string or an array of strings',
  banner: 'a string',
  client: 'a boolean',
  barrels: 'a boolean',
  formatter: "'biome', 'none' or a function",
};

function isStringOrStringArray(value: unknown): boolean {
  return (
    typeof value === 'string' ||
    (Array.isArray(value) && value.every((item) => typeof item === 'string'))
  );
}

async function exists(file: string): Promise<boolean> {
  try {
    await access(file);

    return true;
  } catch {
    return false;
  }
}

/**
 * Looks for a config file from `startDir` up to the filesystem root. The
 * nearest directory wins and files are never merged.
 * @param startDir - Directory where the search begins
 * @returns Absolute path of the nearest config file, or `undefined` if none exists
 */
export async function findConfigFile(
  startDir: string,
): Promise<string | undefined> {
  let current = resolve(startDir);

  while (true) {
    for (const name of CONFIG_FILE_NAMES) {
      const candidate = join(current, name);

      if (await exists(candidate)) {
        return candidate;
      }
    }

    const parent = dirname(current);

    if (parent === current) {
      return undefined;
    }

    current = parent;
  }
}

/**
 * Checks that a loaded value is a valid config object. Errors name the file
 * and the key when the shape is wrong.
 * @param value - The raw default export of the config file
 * @param file - Config file path, used in error messages
 * @returns The value, typed as `IndexerConfig`
 * @throws {Error} When the value is not a plain object, has an unknown key, or has a key with the wrong type
 */
export function validateConfig(value: unknown, file: string): IndexerConfig {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(
      `Invalid config ${file}: the default export must be an object`,
    );
  }

  for (const [key, entry] of Object.entries(value)) {
    if (!Object.hasOwn(KEY_CHECKS, key)) {
      const known = Object.keys(KEY_CHECKS).join(', ');

      throw new Error(
        `Invalid config ${file}: unknown key '${key}'. Known keys: ${known}`,
      );
    }

    const name = key as keyof IndexerConfig;

    if (entry !== undefined && !KEY_CHECKS[name](entry)) {
      throw new Error(
        `Invalid config ${file}: '${key}' must be ${KEY_EXPECTATIONS[name]}`,
      );
    }
  }

  return value as IndexerConfig;
}

async function importConfig(file: string): Promise<unknown> {
  try {
    const module = (await import(pathToFileURL(file).href)) as {
      default?: unknown;
    };

    return module.default;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    const hint = TYPESCRIPT_CONFIG_REGEX.test(file)
      ? ' TypeScript config files rely on Node type stripping (Node 22.18 or newer). Use indexer.config.mjs on older versions.'
      : '';

    throw new Error(`Failed to load config ${file}: ${reason}.${hint}`, {
      cause: error,
    });
  }
}

/**
 * Loads the config for a run. An explicit `configPath` bypasses the search and
 * must exist. Without one, a missing file is not an error.
 * @param options - Load options
 * @param options.dir - Directory where the config search starts
 * @param options.configPath - Explicit config file path, resolved against `cwd`
 * @param options.cwd - Base for resolving `configPath`. Default `process.cwd()`
 * @returns The validated config, plus the file path when one was used. Returns `{ config: {} }` when no file is found
 * @throws {Error} When `configPath` does not exist, the file fails to import, or the config is invalid
 * @example
 * ```typescript
 * const { config, file } = await loadConfig({ dir: 'packages/core' });
 * ```
 */
export async function loadConfig(options: {
  dir: string;
  configPath?: string;
  cwd?: string;
}): Promise<LoadedConfig> {
  const { dir, configPath, cwd = process.cwd() } = options;
  let file: string | undefined;

  if (configPath) {
    file = resolve(cwd, configPath);

    if (!(await exists(file))) {
      throw new Error(`Config file not found: ${file}`);
    }
  } else {
    file = await findConfigFile(dir);
  }

  if (!file) {
    return { config: {} };
  }

  return { config: validateConfig(await importConfig(file), file), file };
}
