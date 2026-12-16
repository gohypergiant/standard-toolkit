/*
 * Copyright 2024 Hypergiant Galactic Systems Inc. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

import { fileURLToPath } from 'node:url';

const PRETTY_TERMINAL = '@loglayer/transport-simple-pretty-terminal';
const VIRTUAL_ID = 'virtual:accelint-pretty-terminal-path';
const RESOLVED_VIRTUAL_ID = `\0${VIRTUAL_ID}`;

/**
 * Resolves the real path of the pretty terminal transport from the consuming
 * project (directly, or via `@accelint/logger`) so the setup file can mock it
 * by the same id the module graph uses. Exposes `null` when it isn't reachable.
 */
function prettyTerminalPath() {
  let root = process.cwd();

  return {
    name: 'accelint:pretty-terminal-path',
    configResolved(config) {
      root = config.root;
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_VIRTUAL_ID : undefined;
    },
    async load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) {
        return;
      }

      const importer = `${root}/package.json`;
      let resolved = await this.resolve(PRETTY_TERMINAL, importer, {
        skipSelf: true,
      });

      if (!resolved) {
        const logger = await this.resolve('@accelint/logger', importer, {
          skipSelf: true,
        });

        resolved = logger
          ? await this.resolve(PRETTY_TERMINAL, logger.id, { skipSelf: true })
          : null;
      }

      return `export const transportPath = ${JSON.stringify(resolved?.id ?? null)};`;
    },
  };
}

/**
 * Vitest project fragment that mocks `@loglayer/transport-simple-pretty-terminal`
 * (slow to import, rarely relevant to tests). Repo-private on purpose: it is not
 * part of the published `@accelint/vitest-config`.
 *
 * Merge it into a workspace's `defineProject` config. Opt out per test with
 * `vi.unmock('@loglayer/transport-simple-pretty-terminal')`.
 */
export const mockPrettyTerminal = {
  plugins: [prettyTerminalPath()],
  test: {
    setupFiles: [
      fileURLToPath(new URL('./pretty-terminal.setup.ts', import.meta.url)),
    ],
  },
};
