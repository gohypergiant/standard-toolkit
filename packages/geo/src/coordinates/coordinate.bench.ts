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

import { test } from 'vitest';
import { coordinateSystems, createCoordinate } from './coordinate';

test('coordinate parser: valid and rejected input', async ({ bench }) => {
  const cases = [
    {
      name: 'DD valid',
      parse: createCoordinate(coordinateSystems.dd, 'LATLON'),
      input: '45.25 N / 122.5 W',
    },
    {
      name: 'DD rejected one-bearing',
      parse: createCoordinate(coordinateSystems.dd, 'LATLON'),
      input: '45.25 N / -122.5',
    },
    {
      name: 'DDM valid',
      parse: createCoordinate(coordinateSystems.ddm, 'LATLON'),
      input: '45 15 N / 122 30 W',
    },
    {
      name: 'DDM rejected one-bearing',
      parse: createCoordinate(coordinateSystems.ddm, 'LATLON'),
      input: '45 15 N / -122 30',
    },
    {
      name: 'DMS valid',
      parse: createCoordinate(coordinateSystems.dms, 'LATLON'),
      input: '45 15 30 N / 122 30 15 W',
    },
    {
      name: 'DMS rejected one-bearing',
      parse: createCoordinate(coordinateSystems.dms, 'LATLON'),
      input: '45 15 30 N / -122 30 15',
    },
  ];
  const benches: ReturnType<typeof bench>[] = [];

  for (const { input, name, parse } of cases) {
    benches.push(bench(name, () => parse(input)));
  }

  await bench.compare(...benches);
});
