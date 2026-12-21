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
import { fileURLToPath } from 'node:url';
import remarkGfm from 'remark-gfm';
import type { StorybookConfig } from '@storybook/react-vite';

/**
 * Resolves the entry file of a package. Needed in projects that use Yarn PnP
 * or are set up within a monorepo.
 */
function resolveEntry(specifier: string): string {
  return fileURLToPath(import.meta.resolve(specifier));
}

/**
 * Resolves the absolute directory of a package.
 */
function getAbsolutePath(packageName: string): string {
  return dirname(resolveEntry(`${packageName}/package.json`));
}
const config: StorybookConfig = {
  managerHead: (head) => `
    ${head}
    <link rel="stylesheet" href="./manager.css" />
  `,
  previewHead: (head) => `
    ${head}
    <script src="./js_cols.min.js"></script>
  `,
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  addons: [
    getAbsolutePath('@storybook/addon-themes'),
    {
      name: getAbsolutePath('@storybook/addon-docs'),
      options: {
        mdxPluginOptions: {
          mdxCompileOptions: {
            remarkPlugins: [remarkGfm],
          },
        },
      },
    },
  ],
  framework: {
    name: getAbsolutePath('@storybook/react-vite'),
    options: {},
  },
  viteFinal: async (config) => ({
    ...config,
    resolve: {
      ...config.resolve,
      alias: {
        ...config.resolve?.alias,
        '@': resolve(import.meta.dirname, '../src'),
      },
    },
  }),
  staticDirs: ['./assets'],
};

export default config;
