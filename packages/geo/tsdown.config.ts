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

import { defineConfig } from 'tsdown';
import { getBanner } from '../../scripts/license.js';

export default defineConfig({
  plugins: [],
  tsconfig: 'tsconfig.dist.json',
  entry: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.{d,stories,test,test-d,bench}.{ts,tsx}',
    // Only these geodesy modules are public entry points. Every other file in the folder is
    // the private port of the `geodesy` library and must not become a package export.
    '!src/geodesy/!(index|bearing|distance|great-circle-points|midpoint|to-spherical-points).ts',
    '!**/__fixtures__',
  ],
  clean: true,
  dts: true,
  format: 'esm',
  sourcemap: true,
  unbundle: true,
  treeshake: true,
  platform: 'neutral',
  minify: false,
  exports: true,
  // Ships the MIT license for the code ported from Chris Veness's `geodesy` library.
  copy: [{ from: 'licenses/geodesy.LICENSE', to: 'dist' }],
  // NOTE: our license header is currently not formatted correctly to support https://rolldown.rs/options/output#legalcomments
  outputOptions: {
    banner: getBanner(),
  },
});
