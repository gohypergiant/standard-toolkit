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

import { stat, writeFile } from 'node:fs/promises';
import { dirname, extname, relative, resolve } from 'node:path';
import { Command, CommanderError, Option } from 'commander';
import pkg from '../package.json' with { type: 'json' };
import { type Formatter, type IndexerConfig, loadConfig } from './config';
import { createEntryReader, dedupe } from './dedupe';
import { BARRELS_INCLUDE, DEFAULT_INCLUDE, discoverInputs } from './discover';
import { codeFileExports, type FileExports, toEntries } from './extract';
import { biome } from './formatters/biome';
import { none } from './formatters/none';
import { render } from './render';
import { aggregateExports, getFileTree } from './tree';

/** Output extensions of JavaScript files, which cannot contain type-only exports. */
const JS_OUTPUT_EXTENSIONS = new Set(['.js', '.jsx', '.mjs']);

/** Options for generating one barrel file. */
export type GenerateOptions = {
  /** Absolute path of the file to write */
  outputFile: string;
  /** Glob or globs, relative to the output file, of files to index */
  include: string | string[];
  /** Glob or globs, relative to the output file, of files to skip */
  exclude: string | string[];
  /** Text that replaces the generated notice */
  banner?: string;
  /** Emit a `'use client';` directive */
  client?: boolean;
  /** Collect names from the inputs' `export { }` specifiers */
  barrels?: boolean;
  /** Formats the generated text before it is written */
  formatter: Formatter;
  /** Directory the run targets, handed to the formatter */
  cwd: string;
};

/** The outcome of generating one barrel file. */
export type GenerateResult = {
  /** False when there were no inputs and nothing was written */
  written: boolean;
  /** Number of input files that were indexed */
  inputs: number;
};

/**
 * Generates one barrel file.
 *
 * @param options - Generation options.
 * @param options.outputFile - Absolute path of the file to write.
 * @param options.include - Globs, relative to the output file, of files to index.
 * @param options.exclude - Globs, relative to the output file, of files to skip.
 * @param options.banner - Text that replaces the generated notice.
 * @param options.client - Whether to emit a `'use client';` directive.
 * @param options.barrels - Whether to collect names from the inputs' `export { }` specifiers.
 * @param options.formatter - Formats the generated text before it is written.
 * @param options.cwd - Directory the run targets, handed to the formatter.
 * @returns Whether a file was written and how many inputs were indexed.
 * @throws {Error} If discovery, parsing, formatting or writing fails.
 *
 * @remarks
 * Every failure throws before the output file is touched: the text is
 * formatted in memory and written once.
 *
 * @example
 * ```typescript
 * const { written, inputs } = await generate({
 *   outputFile: '/pkg/src/index.ts',
 *   include: '**\/*.ts',
 *   exclude: [],
 *   formatter: none,
 *   cwd: '/pkg',
 * });
 * ```
 */
export async function generate(
  options: GenerateOptions,
): Promise<GenerateResult> {
  const {
    outputFile,
    include,
    exclude,
    banner,
    client,
    barrels,
    formatter,
    cwd,
  } = options;
  const outputDir = dirname(outputFile);
  const files = await discoverInputs({ outputFile, include, exclude });

  if (!files.length) {
    return { written: false, inputs: 0 };
  }

  const omitTypes = JS_OUTPUT_EXTENSIONS.has(extname(outputFile));
  const readEntries = createEntryReader();
  const inputs = await Promise.all(
    files.map(async (file) => {
      const filePath = resolve(outputDir, file);
      const entries = barrels
        ? await readEntries(filePath)
        : toEntries(await codeFileExports(filePath));

      // Type-only exports are not valid syntax in JavaScript output
      return {
        path: file,
        entries: omitTypes ? entries.filter(({ isType }) => !isType) : entries,
      };
    }),
  );
  const exports = await dedupe({ outputDir, cwd, inputs, readEntries });
  const statements = aggregateExports(
    getFileTree(
      inputs.map(({ path }, index) => ({
        path,
        exports: exports[index] as FileExports,
      })),
    ),
  );
  const text = await formatter({
    filePath: outputFile,
    text: render({ banner, client, statements }),
    cwd,
  });

  await writeFile(outputFile, text, 'utf-8');

  return { written: true, inputs: files.length };
}

/** The working directory and output streams used by the CLI. */
export type Io = {
  /** Directory relative paths and the default target resolve against */
  cwd: string;
  stdout: (text: string) => void;
  stderr: (text: string) => void;
};

/** Output file, relative to the target directory, when none is configured. */
const DEFAULT_OUTPUT = 'src/index.ts';

/**
 * Resolves the configured formatter to a formatter function.
 *
 * @param formatter - A formatter function, or the name `'biome'` or `'none'`; absent means Biome.
 * @returns The formatter function to use.
 */
function resolveFormatter(formatter: IndexerConfig['formatter']): Formatter {
  if (typeof formatter === 'function') {
    return formatter;
  }

  return formatter === 'none' ? none : biome;
}

/**
 * Throws unless the path is an existing directory.
 *
 * @param path - The path to check.
 */
async function assertDirectory(path: string): Promise<void> {
  const stats = await stat(path).catch(() => undefined);

  if (!stats?.isDirectory()) {
    throw new Error(`Target is not an existing directory: ${path}`);
  }
}

/**
 * Throws unless the directory that will hold the output file exists.
 *
 * @param path - The output file's directory.
 */
async function assertOutputDirectory(path: string): Promise<void> {
  const stats = await stat(path).catch(() => undefined);

  if (!stats?.isDirectory()) {
    throw new Error(
      `The directory for the 'output' option does not exist: ${path}`,
    );
  }
}

/**
 * Drops the `config` flag and any unset options so they cannot override the config file.
 *
 * @param options - The parsed CLI options.
 * @returns Only the options that were set, as indexer config.
 */
function stripUndefined(options: CliOptions): IndexerConfig {
  const { config: _config, ...flags } = options;

  return Object.fromEntries(
    Object.entries(flags).filter(([, value]) => value !== undefined),
  );
}

/** Options parsed from the command line: indexer config plus a config file path. */
type CliOptions = IndexerConfig & { config?: string };

/** Formatter names accepted by `--formatter`. */
const FORMATTER_NAMES = ['biome', 'none'];

/**
 * Accumulates a repeatable CLI option into a list.
 *
 * @param value - The newly parsed value.
 * @param previous - Values collected so far.
 * @returns The previous values followed by the new one.
 */
function collect(value: string, previous: string[] = []): string[] {
  return [...previous, value];
}

/**
 * Runs the index command for one directory and reports the result on stdout.
 *
 * @param dirArgument - Directory to index, resolved against `io.cwd`; defaults to `io.cwd`.
 * @param options - Parsed CLI options, which win over the config file.
 * @param io - Working directory and output streams.
 */
async function runCommand(
  dirArgument: string | undefined,
  options: CliOptions,
  io: Io,
): Promise<void> {
  const dir = resolve(io.cwd, dirArgument ?? '.');

  await assertDirectory(dir);

  const { config } = await loadConfig({
    dir,
    configPath: options.config,
    cwd: io.cwd,
  });
  // Flags win over the config file, and lists are replaced, not merged
  const merged = { ...config, ...stripUndefined(options) };
  const outputFile = resolve(dir, merged.output ?? DEFAULT_OUTPUT);

  await assertOutputDirectory(dirname(outputFile));

  const result = await generate({
    outputFile,
    include:
      merged.include ?? (merged.barrels ? BARRELS_INCLUDE : DEFAULT_INCLUDE),
    exclude: merged.exclude ?? [],
    banner: merged.banner,
    client: merged.client,
    barrels: merged.barrels,
    formatter: resolveFormatter(merged.formatter),
    cwd: dir,
  });

  io.stdout(
    result.written
      ? `Wrote ${relative(io.cwd, outputFile) || outputFile} from ${result.inputs} files\n`
      : `No files found for ${dir}. Nothing written.\n`,
  );
}

/**
 * Runs the CLI and returns the exit code.
 *
 * @param argv - Arguments after the program name.
 * @param io - Working directory and output streams.
 * @returns `0` on success, otherwise the exit code of the failure.
 *
 * @remarks
 * Never calls `process.exit`, and every failure ends in one diagnostic on stderr.
 *
 * @example
 * ```typescript
 * const code = await run(['packages/core', '--formatter', 'none'], {
 *   cwd: process.cwd(),
 *   stdout: (text) => process.stdout.write(text),
 *   stderr: (text) => process.stderr.write(text),
 * });
 * ```
 */
export async function run(argv: string[], io: Io): Promise<number> {
  const program = new Command('indexer')
    .description("Generate a package's root barrel file from its source files.")
    .version(pkg.version)
    .argument(
      '[dir]',
      'package directory to index (default: current directory)',
    )
    .option('--config <path>', 'path to a config file, bypassing the search')
    .option('--output <path>', 'output file, relative to the directory')
    .option(
      '--include <glob>',
      'glob relative to the output file (repeatable)',
      collect,
    )
    .option(
      '--exclude <glob>',
      'glob relative to the output file (repeatable)',
      collect,
    )
    .option('--banner <text>', 'text that replaces the generated notice')
    .option('--client', "emit a 'use client' directive")
    .option(
      '--barrels',
      "collect names from 'export { }' specifiers of index files",
    )
    .addOption(
      new Option('--formatter <name>', 'formatter for the output').choices(
        FORMATTER_NAMES,
      ),
    )
    .exitOverride()
    .configureOutput({
      writeOut: io.stdout,
      writeErr: io.stderr,
    })
    .action((dir: string | undefined, options: CliOptions) =>
      runCommand(dir, options, io),
    );

  try {
    await program.parseAsync(argv, { from: 'user' });

    return 0;
  } catch (error) {
    if (error instanceof CommanderError) {
      // Commander already wrote its own message to stderr
      return error.exitCode;
    }

    io.stderr(
      `indexer: ${error instanceof Error ? error.message : String(error)}\n`,
    );

    return 1;
  }
}
