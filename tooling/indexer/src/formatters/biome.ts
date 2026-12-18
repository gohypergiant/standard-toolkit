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

import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import type { Formatter } from '../config';

const BIOME_SPECIFIER = '@biomejs/biome/bin/biome';

const MISSING_MESSAGE =
  "Cannot format with Biome: '@biomejs/biome' could not be resolved from the target directory. Install it, or set the formatter to 'none'.";

/** Resolves the consumer's own Biome, starting from the target directory */
function resolveBiomeBin(cwd: string): string {
  try {
    return createRequire(join(cwd, 'noop.js')).resolve(BIOME_SPECIFIER);
  } catch (error) {
    throw new Error(MISSING_MESSAGE, { cause: error });
  }
}

/**
 * Formats the text in memory by piping it through `biome check` in stdin mode.
 * The linter is off, so only formatting and import organizing apply.
 */
export const biome: Formatter = ({ filePath, text, cwd }) =>
  new Promise<string>((resolve, reject) => {
    // Throwing inside the executor rejects the promise
    const bin = resolveBiomeBin(cwd);
    const child = spawn(
      process.execPath,
      [
        bin,
        'check',
        `--stdin-file-path=${filePath}`,
        '--linter-enabled=false',
        '--write',
      ],
      { cwd, stdio: ['pipe', 'pipe', 'pipe'] },
    );
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];

    child.stdout.on('data', (chunk: Buffer) => stdout.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => stderr.push(chunk));
    child.on('error', (error) =>
      reject(new Error(`Failed to start Biome: ${error.message}`)),
    );
    child.on('close', (code) => {
      if (code === 0) {
        resolve(Buffer.concat(stdout).toString('utf-8'));

        return;
      }

      const details = Buffer.concat(stderr).toString('utf-8').trim();

      reject(
        new Error(
          `Biome failed with exit code ${code} while formatting ${filePath}. ${details}`,
        ),
      );
    });
    // A closed pipe surfaces through the exit code
    child.stdin.on('error', () => undefined);
    child.stdin.end(text);
  });
