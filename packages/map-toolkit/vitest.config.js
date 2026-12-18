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

import path from 'node:path';
import baseConfig from '@accelint/vitest-config/dom';
import { defineProject, mergeConfig } from 'vitest/config';
import { mockPrettyTerminal } from '../../scripts/vitest/pretty-terminal.js';

export default mergeConfig(
  mergeConfig(baseConfig, mockPrettyTerminal),
  defineProject({
    plugins: [],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    test: {
      globals: true,
      setupFiles: './src/test/setup.ts',
      environment: 'jsdom',
      server: {
        deps: {
          inline: ['@deckgl-fiber-renderer'],
        },
      },
    },
  }),
);
