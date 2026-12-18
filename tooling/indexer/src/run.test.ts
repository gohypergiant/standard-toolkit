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

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { biome } from './formatters/biome';
import { none } from './formatters/none';
import { type GenerateOptions, generate, run as runCli } from './run';

const DEFAULT_INCLUDE = '**/*.{ts,tsx,js,jsx}';

let root: string;
let counter = 0;

/** Creates a project directory with the given files and returns its path */
async function makeProject(files: Record<string, string>): Promise<string> {
  const dir = join(root, `case-${counter++}`);

  await mkdir(dir, { recursive: true });

  for (const [name, contents] of Object.entries(files)) {
    const file = join(dir, name);

    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, contents, 'utf-8');
  }

  return dir;
}

/** Runs the pipeline with the `none` formatter and returns the output text */
async function run(
  dir: string,
  overrides: Partial<GenerateOptions> = {},
  output = 'src/index.ts',
): Promise<string> {
  const outputFile = join(dir, output);

  await generate({
    outputFile,
    include: DEFAULT_INCLUDE,
    exclude: [],
    formatter: none,
    cwd: dir,
    ...overrides,
  });

  return readFile(outputFile, 'utf-8');
}

function statementsOf(text: string): string[] {
  return text.split('\n').filter((line) => line.startsWith('export '));
}

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'indexer-run-'));
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

describe('generate: discovery', () => {
  it('indexes a nested implementation file by directory', async () => {
    const dir = await makeProject({
      'src/array/concat/index.ts': 'export function concat() {}',
    });

    const text = await run(dir);

    expect(statementsOf(text)).toEqual([
      "export { concat } from './array/concat';",
    ]);
  });

  it('ignores unsupported extensions and dot directories', async () => {
    const dir = await makeProject({
      'src/a.ts': 'export const a = 1;',
      'src/b.mts': 'export const b = 1;',
      'src/c.mjs': 'export const c = 1;',
      'src/d.json': '{}',
      'src/.hidden/e.ts': 'export const e = 1;',
    });

    const text = await run(dir);

    expect(statementsOf(text)).toEqual(["export { a } from './a';"]);
  });

  it('skips nested dist, node_modules and test directories', async () => {
    const dir = await makeProject({
      'src/a.ts': 'export const a = 1;',
      'src/foo/dist/y.ts': 'export const y = 1;',
      'src/node_modules/n.ts': 'export const n = 1;',
      'src/foo/__tests__/deep/t.ts': 'export const t = 1;',
      'src/a.test.ts': 'export const at = 1;',
      'src/a.stories.tsx': 'export const as = 1;',
      'src/examples.ts': 'export const ex = 1;',
    });

    const text = await run(dir);

    expect(statementsOf(text)).toEqual(["export { a } from './a';"]);
  });

  it('keeps look-alike names', async () => {
    const dir = await makeProject({
      'src/dist.ts': 'export const d = 1;',
      'src/my-examples.ts': 'export const e = 1;',
      'src/mock-data.ts': 'export const m = 1;',
      'src/__internal__/clear.ts': 'export const c = 1;',
    });

    const text = await run(dir);

    expect(statementsOf(text)).toEqual([
      "export { c } from './__internal__/clear';",
      "export { d } from './dist';",
      "export { m } from './mock-data';",
      "export { e } from './my-examples';",
    ]);
  });

  it('adds a user exclude without making it recursive', async () => {
    const dir = await makeProject({
      'src/legacy/old.ts': 'export const old = 1;',
      'src/ui/legacy/keep.ts': 'export const keep = 1;',
    });

    const text = await run(dir, { exclude: ['legacy/**'] });

    expect(statementsOf(text)).toEqual([
      "export { keep } from './ui/legacy/keep';",
    ]);
  });

  it('does not let include re-add built-in excludes', async () => {
    const dir = await makeProject({
      'src/a.test.ts': 'export const a = 1;',
      'src/dist/b.ts': 'export const b = 1;',
      'src/c.ts': 'export const c = 1;',
    });

    const text = await run(dir, {
      include: ['**/*.test.ts', 'dist/*.ts', 'c.ts'],
    });

    expect(statementsOf(text)).toEqual(["export { c } from './c';"]);
  });

  it('resolves include against the output directory', async () => {
    const dir = await makeProject({
      'src/components/stepper/index.ts': 'export const Stepper = 1;',
      'src/components/stepper/back.ts': 'export const Back = 1;',
    });

    const text = await run(
      dir,
      { include: '*/index.ts' },
      'src/components/index.ts',
    );

    expect(statementsOf(text)).toEqual([
      "export { Stepper } from './stepper';",
    ]);
  });

  it('reaches a sibling directory from the include pattern', async () => {
    const dir = await makeProject({
      'src/a.css.ts': 'export const a = 1;',
      'shared/tokens.ts': 'export const tokens = 1;',
    });

    const text = await run(
      dir,
      { include: ['**/*.css.ts', '../shared/*.ts'] },
      'src/vanilla.ts',
    );

    expect(statementsOf(text)).toEqual([
      "export { tokens } from '../shared/tokens';",
      "export { a } from './a.css';",
    ]);
  });
});

describe('generate: output file', () => {
  it('is not re-indexed, so a second run is byte-identical', async () => {
    const dir = await makeProject({
      'src/a.ts': 'export const a = 1;',
      'src/b/index.ts': 'export type B = 1;',
    });

    const first = await run(dir);
    const second = await run(dir);

    expect(second).toBe(first);
  });

  it('with another name leaves src/index.ts as an input', async () => {
    const dir = await makeProject({
      'src/index.ts': 'export const root = 1;',
      'src/vanilla.ts': 'export const old = 1;',
    });

    const text = await run(dir, {}, 'src/vanilla.ts');

    expect(text).toContain('root');
    expect(text).not.toContain('old');
  });

  it('writes nothing for a package whose only file is its own barrel', async () => {
    const barrel = '// hand written\nexport {};\n';
    const dir = await makeProject({ 'src/index.ts': barrel });

    const result = await generate({
      outputFile: join(dir, 'src/index.ts'),
      include: DEFAULT_INCLUDE,
      exclude: [],
      formatter: none,
      cwd: dir,
    });

    expect(result.written).toBe(false);
    expect(await readFile(join(dir, 'src/index.ts'), 'utf-8')).toBe(barrel);
  });

  it('leaves a hand-written barrel byte-identical when include matches nothing', async () => {
    const barrel = '// hand written\nexport const x = 1;\n';
    const dir = await makeProject({
      'src/index.ts': barrel,
      'src/a.ts': 'export const a = 1;',
    });

    const result = await generate({
      outputFile: join(dir, 'src/index.ts'),
      include: 'nothing/**',
      exclude: [],
      formatter: none,
      cwd: dir,
    });

    expect(result.written).toBe(false);
    expect(await readFile(join(dir, 'src/index.ts'), 'utf-8')).toBe(barrel);
  });

  it('is not created when there are no inputs', async () => {
    const dir = await makeProject({ 'src/.keep': '' });

    const result = await generate({
      outputFile: join(dir, 'src/index.ts'),
      include: DEFAULT_INCLUDE,
      exclude: [],
      formatter: none,
      cwd: dir,
    });

    expect(result.written).toBe(false);
    await expect(readFile(join(dir, 'src/index.ts'))).rejects.toThrow();
  });
});

describe('generate: rendering', () => {
  it('starts with the generated notice by default', async () => {
    const dir = await makeProject({ 'src/a.ts': 'export const a = 1;' });

    const text = await run(dir);

    expect(text.startsWith('/**\n * THIS IS A GENERATED FILE.')).toBe(true);
    expect(text).not.toContain('Copyright');
  });

  it('puts a custom banner in place of the notice', async () => {
    const dir = await makeProject({ 'src/a.ts': 'export const a = 1;' });

    const text = await run(dir, { banner: '// custom\n' });

    expect(text.startsWith('// custom\n')).toBe(true);
    expect(text).not.toContain('GENERATED FILE');
  });

  it('puts the client directive before the banner', async () => {
    const dir = await makeProject({ 'src/a.ts': 'export const a = 1;' });

    const text = await run(dir, { client: true, banner: '// custom\n' });

    expect(text.startsWith("'use client';\n")).toBe(true);
    expect(text.indexOf('// custom')).toBeGreaterThan(
      text.indexOf('use client'),
    );
  });

  it('orders names by code unit with no formatter', async () => {
    const dir = await makeProject({
      'src/a.ts':
        'export const a = 1;\nexport const B = 1;\nexport const é = 1;\nexport const _u = 1;',
    });

    const text = await run(dir);

    expect(statementsOf(text)).toEqual(["export { B, _u, a, é } from './a';"]);
  });
});

describe('generate: failures', () => {
  it('leaves an existing barrel byte-identical when a file does not parse', async () => {
    const barrel = '// previous\n';
    const dir = await makeProject({
      'src/index.ts': barrel,
      'src/a.ts': 'export const = ;',
    });

    await expect(run(dir)).rejects.toThrow('src/a.ts');
    expect(await readFile(join(dir, 'src/index.ts'), 'utf-8')).toBe(barrel);
  });
});

describe('generate: formatter', () => {
  it('leaves an existing barrel byte-identical when the formatter throws', async () => {
    const barrel = '// previous\n';
    const dir = await makeProject({
      'src/index.ts': barrel,
      'src/a.ts': 'export const a = 1;',
    });
    const formatter = () => {
      throw new Error('boom');
    };

    await expect(run(dir, { formatter })).rejects.toThrow('boom');
    expect(await readFile(join(dir, 'src/index.ts'), 'utf-8')).toBe(barrel);
  });

  it('does not create a missing barrel when the formatter throws', async () => {
    const dir = await makeProject({ 'src/a.ts': 'export const a = 1;' });
    const formatter = () => {
      throw new Error('boom');
    };

    await expect(run(dir, { formatter })).rejects.toThrow('boom');
    await expect(readFile(join(dir, 'src/index.ts'))).rejects.toThrow();
  });

  it('passes the output path, text and cwd to the formatter', async () => {
    const dir = await makeProject({ 'src/a.ts': 'export const a = 1;' });
    const calls: { filePath: string; text: string; cwd: string }[] = [];

    const text = await run(dir, {
      formatter: (input) => {
        calls.push(input);

        return `${input.text}// formatted\n`;
      },
    });

    expect(calls).toHaveLength(1);
    expect(calls[0]?.filePath).toBe(join(dir, 'src/index.ts'));
    expect(calls[0]?.cwd).toBe(dir);
    expect(text.endsWith('// formatted\n')).toBe(true);
  });

  it('fails naming @biomejs/biome and none when Biome is missing, leaving the barrel alone', async () => {
    const barrel = '// previous\n';
    // The OS temp directory has no Biome above it
    const dir = await makeProject({
      'src/index.ts': barrel,
      'src/a.ts': 'export const a = 1;',
    });
    const error = await run(dir, { formatter: biome }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain('@biomejs/biome');
    expect((error as Error).message).toContain('none');
    expect(await readFile(join(dir, 'src/index.ts'), 'utf-8')).toBe(barrel);
  });
});

describe('generate: Biome smoke test', () => {
  // Inside the package so Biome resolves from the workspace
  const biomeRoot = resolve(import.meta.dirname, '..', '.tmp-biome-test');

  afterAll(async () => {
    await rm(biomeRoot, { recursive: true, force: true });
  });

  it('formats in stdin mode: wraps at 80 columns, one name per line, trailing comma, single quotes', async () => {
    const dir = join(biomeRoot, 'pkg');

    await mkdir(join(dir, 'src'), { recursive: true });
    await writeFile(
      join(dir, 'src/format.ts'),
      'export function formatDecimalDegrees() {}\nexport function formatDegreesMinutesSeconds() {}\nexport function formatDegreesDecimalMinutes() {}\n',
      'utf-8',
    );

    const text = await run(dir, { formatter: biome });

    expect(text).toContain(
      [
        'export {',
        '  formatDecimalDegrees,',
        '  formatDegreesDecimalMinutes,',
        '  formatDegreesMinutesSeconds,',
        "} from './format';",
      ].join('\n'),
    );
    expect(text).not.toContain('"');
  });
});

const NONE_CONFIG = "export default { formatter: 'none' };\n";

/** Runs the CLI in `cwd` and captures what it prints */
async function cli(argv: string[], cwd: string) {
  const out: string[] = [];
  const err: string[] = [];
  const code = await runCli(argv, {
    cwd,
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
  });

  return { code, out: out.join(''), err: err.join('') };
}

describe('run', () => {
  it.each([['--help'], ['--version']])(
    '%s exits 0 and writes nothing',
    async (flag) => {
      const dir = await makeProject({ 'src/a.ts': 'export const a = 1;' });

      const result = await cli([flag], dir);

      expect(result.code).toBe(0);
      expect(result.out).not.toBe('');
      expect(result.err).toBe('');
      await expect(readFile(join(dir, 'src/index.ts'))).rejects.toThrow();
    },
  );

  it('generates the barrel for the directory argument', async () => {
    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'pkg/src/a.ts': 'export const a = 1;',
    });

    const result = await cli(['pkg'], dir);

    expect(result.code).toBe(0);
    expect(await readFile(join(dir, 'pkg/src/index.ts'), 'utf-8')).toContain(
      "export { a } from './a';",
    );
  });

  it('defaults the target to the current directory', async () => {
    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'src/a.ts': 'export const a = 1;',
    });

    const result = await cli([], dir);

    expect(result.code).toBe(0);
    expect(await readFile(join(dir, 'src/index.ts'), 'utf-8')).toContain(
      "export { a } from './a';",
    );
  });

  it('exits 0 with one notice and writes nothing for a stub package', async () => {
    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'src/index.ts': '// stub\n',
    });

    const result = await cli([], dir);

    expect(result.code).toBe(0);
    expect(result.out).toContain('Nothing written');
    expect(await readFile(join(dir, 'src/index.ts'), 'utf-8')).toBe(
      '// stub\n',
    );
  });

  it('exits 1 naming the path for a bad target', async () => {
    const dir = await makeProject({});
    const missing = join(dir, 'nope');

    const result = await cli([missing], dir);

    expect(result.code).toBe(1);
    expect(result.err).toContain(missing);
  });

  it('exits 1 when the target is a file', async () => {
    const dir = await makeProject({ 'file.txt': 'x' });

    const result = await cli(['file.txt'], dir);

    expect(result.code).toBe(1);
    expect(result.err).toContain('file.txt');
  });

  it('exits 1 for an unknown option', async () => {
    const dir = await makeProject({});

    const result = await cli(['--nope'], dir);

    expect(result.code).toBe(1);
    expect(result.err).toContain('--nope');
  });

  it('exits 1 naming the file and key for a bad config', async () => {
    const dir = await makeProject({
      'indexer.config.mjs': "export default { header: 'x' };",
      'src/a.ts': 'export const a = 1;',
    });

    const result = await cli([], dir);

    expect(result.code).toBe(1);
    expect(result.err).toContain('indexer.config.mjs');
    expect(result.err).toContain("'header'");
  });

  it('exits 1 for a missing --config path', async () => {
    const dir = await makeProject({ 'src/a.ts': 'export const a = 1;' });

    const result = await cli(['--config', 'missing.mjs'], dir);

    expect(result.code).toBe(1);
    expect(result.err).toContain('missing.mjs');
  });

  it('exits 1 naming the file for a syntax error and leaves the barrel unchanged', async () => {
    const barrel = '// previous\n';
    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'src/index.ts': barrel,
      'src/a.ts': 'export const = ;',
    });

    const result = await cli([], dir);

    expect(result.code).toBe(1);
    expect(result.err).toContain('src/a.ts');
    expect(await readFile(join(dir, 'src/index.ts'), 'utf-8')).toBe(barrel);
  });

  it.skipIf(process.getuid?.() === 0)(
    'exits 1 when the output is read-only',
    async () => {
      const dir = await makeProject({
        'indexer.config.mjs': NONE_CONFIG,
        'src/index.ts': '// previous\n',
        'src/a.ts': 'export const a = 1;',
      });

      await chmod(join(dir, 'src/index.ts'), 0o444);

      const result = await cli([], dir);

      expect(result.code).toBe(1);
      expect(result.err).toContain('src/index.ts');
      expect(await readFile(join(dir, 'src/index.ts'), 'utf-8')).toBe(
        '// previous\n',
      );
    },
  );

  it('exits 1 with the Biome message when the default formatter cannot run', async () => {
    // The OS temp directory has no Biome above it
    const dir = await makeProject({ 'src/a.ts': 'export const a = 1;' });

    const result = await cli([], dir);

    expect(result.code).toBe(1);
    expect(result.err).toContain('@biomejs/biome');
  });
});

describe('run: options', () => {
  it('lets --output override the config output', async () => {
    const dir = await makeProject({
      'indexer.config.mjs':
        "export default { formatter: 'none', output: 'src/index.ts' };\n",
      'src/a.ts': 'export const a = 1;',
    });

    const result = await cli(['--output', 'src/public.ts'], dir);

    expect(result.code).toBe(0);
    expect(await readFile(join(dir, 'src/public.ts'), 'utf-8')).toContain(
      "from './a';",
    );
    await expect(readFile(join(dir, 'src/index.ts'))).rejects.toThrow();
  });

  it('replaces the config exclude list with repeated --exclude and keeps built-ins', async () => {
    const dir = await makeProject({
      'indexer.config.mjs':
        "export default { formatter: 'none', exclude: ['legacy/**'] };\n",
      'src/legacy/old.ts': 'export const old = 1;',
      'src/a/x.ts': 'export const x = 1;',
      'src/b/y.ts': 'export const y = 1;',
      'src/keep.ts': 'export const keep = 1;',
      'src/keep.test.ts': 'export const t = 1;',
    });

    await cli(['--exclude', 'a/**', '--exclude', 'b/**'], dir);

    const text = await readFile(join(dir, 'src/index.ts'), 'utf-8');

    expect(statementsOf(text)).toEqual([
      "export { keep } from './keep';",
      "export { old } from './legacy/old';",
    ]);
  });

  it('treats --client as a switch and keeps the directory argument', async () => {
    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'packages/ntds/src/a.ts': 'export const a = 1;',
    });

    const result = await cli(['--client', 'packages/ntds'], dir);
    const text = await readFile(
      join(dir, 'packages/ntds/src/index.ts'),
      'utf-8',
    );

    expect(result.code).toBe(0);
    expect(text.startsWith("'use client';")).toBe(true);
  });

  it.each([
    ['--client=false', ['--client=false'], '--client'],
    ['--js', ['--js'], '--js'],
    ['a second positional', ['src', 'array/concat'], 'too many arguments'],
  ])('exits 1 for %s', async (_name, argv, mentioned) => {
    const dir = await makeProject({ 'src/a.ts': 'export const a = 1;' });

    const result = await cli(argv, dir);

    expect(result.code).toBe(1);
    expect(result.err).toContain(mentioned);
    await expect(readFile(join(dir, 'src/index.ts'))).rejects.toThrow();
  });

  it('exits 1 listing biome and none for an unknown formatter', async () => {
    const dir = await makeProject({ 'src/a.ts': 'export const a = 1;' });

    const result = await cli(['--formatter', 'prettier'], dir);

    expect(result.code).toBe(1);
    expect(result.err).toContain('biome');
    expect(result.err).toContain('none');
  });

  it('uses --banner in place of the notice', async () => {
    const dir = await makeProject({ 'src/a.ts': 'export const a = 1;' });

    await cli(['--formatter', 'none', '--banner', '// mine'], dir);

    const text = await readFile(join(dir, 'src/index.ts'), 'utf-8');

    expect(text.startsWith('// mine\n')).toBe(true);
  });

  it('passes the absolute output path to a function formatter', async () => {
    const dir = await makeProject({
      'indexer.config.mjs':
        'export default { formatter: ({ filePath, text }) => ["//", filePath, "\\n", text.toUpperCase()].join(" ") };\n',
      'src/a.ts': 'export const a = 1;',
    });

    await cli([], dir);

    const text = await readFile(join(dir, 'src/index.ts'), 'utf-8');

    expect(text.startsWith(`// ${join(dir, 'src/index.ts')} \n `)).toBe(true);
    expect(text).toContain("EXPORT { A } FROM './A';");
  });
});

describe('run: paths', () => {
  it.each([
    ['relative', () => ['pkg']],
    ['dot-slash', () => ['./pkg']],
    ['trailing slash', () => ['pkg/']],
    ['absolute', (dir: string) => [join(dir, 'pkg')]],
    ['parent-relative', () => ['../pkg']],
  ])('accepts a %s target', async (name, argv) => {
    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'pkg/src/a.ts': 'export const a = 1;',
      'other/.keep': '',
    });
    const cwd = name === 'parent-relative' ? join(dir, 'other') : dir;

    const result = await cli(argv(dir), cwd);

    expect(result.code).toBe(0);
    expect(await readFile(join(dir, 'pkg/src/index.ts'), 'utf-8')).toContain(
      "export { a } from './a';",
    );
  });

  it('works from a directory outside the project', async () => {
    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'pkg/src/a.ts': 'export const a = 1;',
    });
    const elsewhere = await makeProject({});

    const result = await cli([join(dir, 'pkg')], elsewhere);

    expect(result.code).toBe(0);
    await expect(readFile(join(elsewhere, 'src/index.ts'))).rejects.toThrow();
  });

  it.each([
    ['a glob-looking target', 'packages/*'],
    ['a missing target', 'nope'],
    ['a file target', 'package.json'],
  ])(
    'exits 1 naming the path for %s and writes nothing',
    async (_n, target) => {
      const dir = await makeProject({
        'indexer.config.mjs': NONE_CONFIG,
        'package.json': '{}',
        'packages/a/src/a.ts': 'export const a = 1;',
      });

      const result = await cli([target], dir);

      expect(result.code).toBe(1);
      expect(result.err).toContain(target);
      await expect(
        readFile(join(dir, 'packages/a/src/index.ts')),
      ).rejects.toThrow();
    },
  );

  it('exits 1 naming output when its directory is missing', async () => {
    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'src/a.ts': 'export const a = 1;',
    });

    const result = await cli(['--output', 'generated/index.ts'], dir);

    expect(result.code).toBe(1);
    expect(result.err).toContain("'output'");
    await expect(readFile(join(dir, 'generated'))).rejects.toThrow();
  });

  it('indexes a sibling directory through ../ in include', async () => {
    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'src/a.css.ts': 'export const a = 1;',
      'shared/tokens.ts': 'export const t = 1;',
    });

    await cli(
      [
        '--output',
        'src/vanilla.ts',
        '--include',
        '**/*.css.ts',
        '--include',
        '../shared/*.ts',
      ],
      dir,
    );

    const text = await readFile(join(dir, 'src/vanilla.ts'), 'utf-8');

    expect(statementsOf(text)).toEqual([
      "export { t } from '../shared/tokens';",
      "export { a } from './a.css';",
    ]);
  });

  it.each([['vanilla.js'], ['vanilla.jsx'], ['vanilla.mjs']])(
    'omits type exports for %s output',
    async (name) => {
      const dir = await makeProject({
        'src/a.ts': 'export const A = 1;\nexport type B = string;',
      });

      await cli(['--formatter', 'none', '--output', `src/${name}`], dir);

      const text = await readFile(join(dir, 'src', name), 'utf-8');

      expect(text).toContain("export { A } from './a';");
      expect(text).not.toContain('B');
    },
  );
});

describe('run: issue layouts', () => {
  it('indexes all ts and tsx files into src/index.ts', async () => {
    const dir = await makeProject({
      'src/a.ts': 'export const a = 1;',
      'src/b/c.tsx': 'export const c = 1;',
    });

    await cli(['--formatter', 'none', '--include', '**/*.{ts,tsx}'], dir);

    expect(
      statementsOf(await readFile(join(dir, 'src/index.ts'), 'utf-8')),
    ).toEqual(["export { a } from './a';", "export { c } from './b/c';"]);
  });

  it('indexes component barrels into src/components/index.ts', async () => {
    const dir = await makeProject({
      'src/components/stepper/index.ts': 'export const Stepper = 1;',
      'src/components/stepper/back.ts': 'export const Back = 1;',
    });

    await cli(
      [
        '--formatter',
        'none',
        '--output',
        'src/components/index.ts',
        '--include',
        '*/index.ts',
      ],
      dir,
    );

    expect(
      statementsOf(
        await readFile(join(dir, 'src/components/index.ts'), 'utf-8'),
      ),
    ).toEqual(["export { Stepper } from './stepper';"]);
  });

  it('indexes css.ts and types.ts minus spec, stories and test files', async () => {
    const dir = await makeProject({
      'src/a.css.ts': 'export const a = 1;',
      'src/types.ts': 'export type T = 1;',
      'src/a.spec.css.ts': 'export const s = 1;',
      'src/types.stories.ts': 'export type S = 1;',
      'src/b.test.ts': 'export const b = 1;',
      'src/other.ts': 'export const o = 1;',
    });

    await cli(
      [
        '--formatter',
        'none',
        '--output',
        'src/vanilla.ts',
        '--include',
        '**/*.css.ts',
        '--include',
        '**/types.ts',
      ],
      dir,
    );

    expect(
      statementsOf(await readFile(join(dir, 'src/vanilla.ts'), 'utf-8')),
    ).toEqual([
      "export { a } from './a.css';",
      "export type { T } from './types';",
    ]);
  });
});

describe('built bin', () => {
  const bin = resolve(import.meta.dirname, '..', 'dist', 'main.mjs');

  it('exits with the real process exit code', async () => {
    if (!existsSync(bin)) {
      throw new Error(
        `${bin} is missing. Run 'pnpm --filter @accelint/indexer pre-build' first.`,
      );
    }

    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'src/a.ts': 'export const a = 1;',
    });
    const ok = spawnSync(process.execPath, [bin], { cwd: dir });
    const bad = spawnSync(process.execPath, [bin, join(dir, 'nope')], {
      cwd: dir,
    });

    expect(ok.status).toBe(0);
    expect(await readFile(join(dir, 'src/index.ts'), 'utf-8')).toContain(
      "export { a } from './a';",
    );
    expect(bad.status).toBe(1);
    expect(bad.stderr.toString()).toContain('nope');
  });
});

describe('run: barrels mode', () => {
  const nested = {
    'indexer.config.mjs': NONE_CONFIG,
    'src/ui/index.ts': "export { Button } from './button';",
    'src/ui/button.ts': 'export const Button = 1;',
    'src/hooks/index.tsx': "export { useA } from './use-a';",
  };

  it('collects specifiers of nested index files with --barrels --client', async () => {
    const dir = await makeProject(nested);

    const result = await cli(['--barrels', '--client'], dir);
    const lines = (await readFile(join(dir, 'src/index.ts'), 'utf-8')).split(
      '\n',
    );

    expect(result.code).toBe(0);
    expect(lines[0]).toBe("'use client';");
    expect(lines[2]).toBe('/**');
    expect(lines[3]).toContain('THIS IS A GENERATED FILE');
    expect(lines.filter((line) => line.startsWith('export '))).toEqual([
      "export { useA } from './hooks';",
      "export { Button } from './ui';",
    ]);
  });

  it('replaces the default include when one is given', async () => {
    const dir = await makeProject(nested);

    await cli(['--barrels', '--include', 'ui/index.ts'], dir);

    expect(
      statementsOf(await readFile(join(dir, 'src/index.ts'), 'utf-8')),
    ).toEqual(["export { Button } from './ui';"]);
  });

  it('applies exclude in barrels mode', async () => {
    const dir = await makeProject(nested);

    await cli(['--barrels', '--exclude', 'hooks/**'], dir);

    expect(
      statementsOf(await readFile(join(dir, 'src/index.ts'), 'utf-8')),
    ).toEqual(["export { Button } from './ui';"]);
  });

  it('keeps the directory argument after --barrels', async () => {
    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'packages/ntds/src/ui/index.ts': "export { A } from './a';",
    });

    const result = await cli(['--barrels', 'packages/ntds'], dir);

    expect(result.code).toBe(0);
    expect(
      await readFile(join(dir, 'packages/ntds/src/index.ts'), 'utf-8'),
    ).toContain("export { A } from './ui';");
  });

  it('writes a banner-only file when the index files yield no exports', async () => {
    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'src/array/concat/index.ts': 'export function concat() {}',
    });

    await cli(['--barrels'], dir);
    const text = await readFile(join(dir, 'src/index.ts'), 'utf-8');

    expect(text).toContain('THIS IS A GENERATED FILE');
    expect(statementsOf(text)).toEqual([]);
  });

  it('can be switched on from the config file', async () => {
    const dir = await makeProject({
      ...nested,
      'indexer.config.mjs':
        "export default { formatter: 'none', barrels: true };\n",
    });

    await cli([], dir);

    expect(
      statementsOf(await readFile(join(dir, 'src/index.ts'), 'utf-8')),
    ).toEqual([
      "export { useA } from './hooks';",
      "export { Button } from './ui';",
    ]);
  });
});

describe('run: dedupe', () => {
  const committed = 'export const keep = 1;\n';

  it('exits 1 naming both files and leaves the output untouched', async () => {
    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'src/index.ts': committed,
      'src/latlon/format.ts': 'export function format() {}',
      'src/mgrs/format.ts': 'export function format() {}',
    });

    const result = await cli([], dir);

    expect(result.code).toBe(1);
    expect(result.err).toContain("'format'");
    expect(result.err).toContain('src/latlon/format.ts');
    expect(result.err).toContain('src/mgrs/format.ts');
    expect(await readFile(join(dir, 'src/index.ts'), 'utf-8')).toBe(committed);
  });

  it('exits 1 for a value and a type of one name in different files', async () => {
    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'src/index.ts': committed,
      'src/a.ts': 'export const Token = 1;',
      'src/b.ts': 'export type Token = string;',
    });

    const result = await cli([], dir);

    expect(result.code).toBe(1);
    expect(result.err).toContain("'Token'");
    expect(result.err).toContain('src/a.ts');
    expect(result.err).toContain('src/b.ts');
    expect(await readFile(join(dir, 'src/index.ts'), 'utf-8')).toBe(committed);
  });

  it('lets the run succeed when the marker silences one file', async () => {
    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'src/a.ts': 'export const Token = 1;',
      'src/b.ts': '// __private-exports\nexport type Token = string;',
    });

    const result = await cli([], dir);

    expect(result.code).toBe(0);
    expect(
      statementsOf(await readFile(join(dir, 'src/index.ts'), 'utf-8')),
    ).toEqual(["export { Token } from './a';"]);
  });

  it('emits a const and a type of one name once, as a value', async () => {
    const dir = await makeProject({
      'indexer.config.mjs': NONE_CONFIG,
      'src/side.ts':
        "export const Side = { Port: 'port' } as const;\nexport type Side = (typeof Side)[keyof typeof Side];",
    });

    await cli([], dir);

    expect(
      statementsOf(await readFile(join(dir, 'src/index.ts'), 'utf-8')),
    ).toEqual(["export { Side } from './side';"]);
  });
});
