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

import baseConfig from '@accelint/prettier-config/config';

/**
 * @type {import("prettier").Config & import('prettier-plugin-tailwindcss').PluginOptions}}
 */
export default {
  ...baseConfig,
  tailwindAttributes: ['className', 'classNames', '@apply'],
  tailwindFunctions: ['clsx'],
  // Tailwind v4 entry point (resolved relative to this file). Points at the
  // design-foundation source rather than its `./styles` export, which is
  // build output (dist/index.css) and may not exist when formatting runs.
  tailwindStylesheet: '../design-foundation/src/index.css',
};
