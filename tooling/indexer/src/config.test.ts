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

import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  defineConfig,
  type Formatter,
  findConfigFile,
  loadConfig,
  validateConfig,
} from './config';

// Node runs TypeScript config files through its built-in type stripping
// (unflagged from Node 22.18, so the repo's `>=22` floor needs 22.18 or newer
// for `.ts` configs). `.mjs` works on every supported version.
const hasTypeStripping = Boolean(process.features.typescript);

let root: string;
let counter = 0;

/** Creates a fresh directory tree under the shared root and returns its path */
async function makeDir(...segments: string[]): Promise<string> {
  const dir = join(root, `case-${counter++}`, ...segments);

  await mkdir(dir, { recursive: true });

  return dir;
}

beforeAll(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), 'indexer-config-')));
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

describe('defineConfig', () => {
  it('should return the same config object it was given', () => {
    const config = { banner: '// b', client: true };

    expect(defineConfig(config)).toBe(config);
  });
});

describe('validateConfig', () => {
  it.each([
    ['an array', []],
    ['null', null],
    ['a string', 'x'],
  ])('should reject %s as the default export', (_name, value) => {
    expect(() => validateConfig(value, 'f.mjs')).toThrow(
      'default export must be an object',
    );
  });

  it.each(['toString', 'constructor', 'hasOwnProperty'])(
    "should reject prototype-name key '%s' as unknown",
    (key) => {
      expect(() =>
        validateConfig(JSON.parse(`{"${key}": 1}`), 'f.mjs'),
      ).toThrow(`unknown key '${key}'`);
    },
  );

  it.each([
    ['output', 1, 'a string'],
    ['banner', true, 'a string'],
    ['client', 'yes', 'a boolean'],
    ['barrels', 0, 'a boolean'],
    ['include', [1], 'a string or an array of strings'],
    ['exclude', 42, 'a string or an array of strings'],
    ['formatter', 'oxfmt', "'biome', 'none' or a function"],
  ])("should reject an invalid '%s'", (key, value, expected) => {
    expect(() => validateConfig({ [key]: value }, 'f.mjs')).toThrow(
      `Invalid config f.mjs: '${key}' must be ${expected}`,
    );
  });

  it.each([
    ['string include', { include: 'a/**' }],
    ['array include', { include: ['a/**', 'b/**'] }],
    ['empty array exclude', { exclude: [] }],
    ['function formatter', { formatter: () => 'x' }],
  ])('should accept %s', (_name, input) => {
    expect(validateConfig(input, 'f.mjs')).toBe(input);
  });

  it('should list the known keys in the unknown-key error', () => {
    expect(() => validateConfig({ header: 'x' }, 'f.mjs')).toThrow(
      'Known keys: output, include, exclude, banner, client, barrels, formatter',
    );
  });

  it('should accept keys explicitly set to undefined', () => {
    const input = { banner: undefined, client: undefined };

    expect(validateConfig(input, 'f.mjs')).toBe(input);
  });

  it.each(['biome', 'none'] as const)(
    'should accept formatter %s',
    (formatter) => {
      expect(validateConfig({ formatter }, 'f.mjs')).toEqual({ formatter });
    },
  );
});

describe('findConfigFile', () => {
  it('walks up to the nearest directory with a config', async () => {
    const outer = await makeDir();
    const inner = join(outer, 'packages', 'core');

    await mkdir(inner, { recursive: true });
    await writeFile(join(outer, 'indexer.config.mjs'), 'export default {};');

    expect(await findConfigFile(inner)).toBe(join(outer, 'indexer.config.mjs'));
  });

  it('prefers the nearest config and does not merge', async () => {
    const outer = await makeDir();
    const inner = join(outer, 'pkg');

    await mkdir(inner, { recursive: true });
    await writeFile(
      join(outer, 'indexer.config.mjs'),
      "export default { banner: 'outer', client: true };",
    );
    await writeFile(
      join(inner, 'indexer.config.mjs'),
      "export default { banner: 'inner' };",
    );

    const loaded = await loadConfig({ dir: inner });

    expect(loaded.config).toEqual({ banner: 'inner' });
    expect(loaded.file).toBe(join(inner, 'indexer.config.mjs'));
  });

  it.each([
    ['mjs', ['indexer.config.mjs', 'indexer.config.js', 'indexer.config.ts']],
    ['js', ['indexer.config.js', 'indexer.config.mts', 'indexer.config.ts']],
    ['mts', ['indexer.config.mts', 'indexer.config.ts']],
  ])('tries %s first within one directory', async (winner, names) => {
    const dir = await makeDir();

    for (const name of names) {
      await writeFile(join(dir, name), 'export default {};');
    }

    expect(await findConfigFile(dir)).toBe(
      join(dir, `indexer.config.${winner}`),
    );
  });
});

describe('loadConfig', () => {
  it('returns an empty config when no file is found', async () => {
    const dir = await makeDir();
    const loaded = await loadConfig({ dir });

    expect(loaded).toEqual({ config: {} });
  });

  it('loads an .mjs config with every key', async () => {
    const dir = await makeDir();

    await writeFile(
      join(dir, 'indexer.config.mjs'),
      `export default {
        output: 'src/vanilla.ts',
        include: ['**/*.css.ts'],
        exclude: 'legacy/**',
        banner: '// banner',
        client: true,
        barrels: false,
        formatter: () => 'text',
      };`,
    );

    const { config } = await loadConfig({ dir });

    const { formatter, ...rest } = config;

    expect(rest).toEqual({
      output: 'src/vanilla.ts',
      include: ['**/*.css.ts'],
      exclude: 'legacy/**',
      banner: '// banner',
      client: true,
      barrels: false,
    });
    expect(
      await (formatter as Formatter)({ filePath: '/a', text: 'in', cwd: '/' }),
    ).toBe('text');
  });

  it('bypasses the search with an explicit path', async () => {
    const dir = await makeDir();
    const other = await makeDir();

    await writeFile(
      join(dir, 'indexer.config.mjs'),
      "export default { banner: 'near' };",
    );
    await writeFile(
      join(other, 'custom.mjs'),
      "export default { banner: 'explicit' };",
    );

    const loaded = await loadConfig({
      dir,
      configPath: join(other, 'custom.mjs'),
    });

    expect(loaded.config).toEqual({ banner: 'explicit' });
    expect(loaded.file).toBe(join(other, 'custom.mjs'));
  });

  it('resolves a relative explicit path against cwd', async () => {
    const dir = await makeDir();

    await writeFile(
      join(dir, 'custom.mjs'),
      'export default { client: true };',
    );

    const loaded = await loadConfig({
      dir: root,
      configPath: 'custom.mjs',
      cwd: dir,
    });

    expect(loaded.config).toEqual({ client: true });
    expect(loaded.file).toBe(join(dir, 'custom.mjs'));
  });

  it('fails when an explicit path does not exist', async () => {
    const dir = await makeDir();
    const missing = join(dir, 'missing.mjs');

    await expect(loadConfig({ dir, configPath: missing })).rejects.toThrow(
      missing,
    );
  });

  it.each([
    ['unknown key', 'export default { header: "x" };', "unknown key 'header'"],
    [
      'wrong type',
      "export default { client: 'yes' };",
      "'client' must be a boolean",
    ],
    [
      'bad formatter',
      "export default { formatter: 'oxfmt' };",
      "'formatter' must be",
    ],
    [
      'bad include item',
      'export default { include: [1] };',
      "'include' must be",
    ],
    ['not an object', 'export default 42;', 'default export must be an object'],
  ])('rejects %s and names the file', async (_name, source, message) => {
    const dir = await makeDir();
    const file = join(dir, 'indexer.config.mjs');

    await writeFile(file, source);

    const error = await loadConfig({ dir }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain(file);
    expect((error as Error).message).toContain(message);
  });

  it('wraps a load failure with the file name and no TypeScript hint for .mjs', async () => {
    const dir = await makeDir();
    const file = join(dir, 'indexer.config.mjs');

    await writeFile(file, 'export default {');

    const error = await loadConfig({ dir }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain(`Failed to load config ${file}`);
    expect((error as Error).message).not.toContain('type stripping');
    expect((error as Error).cause).toBeInstanceOf(Error);
  });

  it('should reject a config module without a default export', async () => {
    const dir = await makeDir();
    const file = join(dir, 'indexer.config.mjs');

    await writeFile(file, 'export const banner = "x";');

    await expect(loadConfig({ dir })).rejects.toThrow(
      `Invalid config ${file}: the default export must be an object`,
    );
  });

  it.each(['indexer.config.ts', 'indexer.config.mts'])(
    'should add the type-stripping hint when %s fails to load',
    async (name) => {
      const dir = await makeDir();

      await writeFile(join(dir, name), 'export default {');

      await expect(loadConfig({ dir })).rejects.toThrow(
        /type stripping.*indexer\.config\.mjs/,
      );
    },
  );

  it.runIf(hasTypeStripping)(
    'loads a .ts config on this Node version',
    async () => {
      const dir = await makeDir();

      await writeFile(
        join(dir, 'indexer.config.ts'),
        "const banner: string = '// ts';\nexport default { banner };",
      );

      const { config } = await loadConfig({ dir });

      expect(config).toEqual({ banner: '// ts' });
    },
  );
});
