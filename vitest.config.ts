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

import { defineConfig } from 'vitest/config';

/**
 * Root Vitest config. Aggregates every workspace package that owns a
 * `vitest.config.*` into one run so reporting (and the UI) is unified.
 *
 * Projects are matched by config file rather than by directory so packages
 * without tests are not picked up as empty projects. Per-package options
 * (environment, plugins, setup files) stay in each package's own config;
 * `coverage` and `reporters` are root-only and are defined here.
 */
export default defineConfig({
  test: {
    projects: ['{apps,packages,tooling}/*/vitest.config.{js,ts}'],
    passWithNoTests: true,
    coverage: {
      provider: 'istanbul',
      reporter: ['json', 'json-summary', 'lcov', 'text'],
      reportsDirectory: './coverage',
      clean: true,
    },
  },
});
