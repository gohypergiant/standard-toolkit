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

import * as Icon from '@accelint/icons';
import { isValidElement } from 'react';
import { describe, expect, it } from 'vitest';
import catalog from './catalog';

describe('icon catalog', () => {
  const listed = new Set(
    Object.values(catalog).flatMap(({ icons }) =>
      icons.map(({ icon }) => (isValidElement(icon) ? icon.type : undefined)),
    ),
  );

  it('lists every icon exported by @accelint/icons', () => {
    const missing = Object.entries(Icon)
      .filter(([, component]) => !listed.has(component))
      .map(([name]) => name);

    expect(missing).toEqual([]);
  });
});
