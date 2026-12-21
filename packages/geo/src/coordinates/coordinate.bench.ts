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
import { parseMGRS } from './mgrs/parser';
import { toMgrsParts } from './mgrs/parts';
import { parseUTM } from './utm/parser';
import { toUtmParts } from './utm/parts';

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

test('MGRS/UTM conversion and parsing boundaries', async ({ bench }) => {
  const cases = [
    {
      name: 'normal',
      coordinate: [38.8977, -77.0365] as [number, number],
      mgrs: '18S UJ 23394 07395',
      utm: '18N 323394 4307396',
    },
    {
      name: '80°S',
      coordinate: [-80, 0] as [number, number],
      mgrs: '31C DM 41867 16915',
      utm: '31S 441868 1116915',
    },
    {
      name: '84°N',
      coordinate: [84, 0] as [number, number],
      mgrs: '31X DP 65005 29005',
      utm: '31N 465005 9329005',
    },
    {
      name: 'Svalbard [84, 39]',
      coordinate: [84, 39] as [number, number],
      mgrs: '37X EP 00000 28093',
      utm: '37N 500000 9328094',
    },
  ];
  const benches: ReturnType<typeof bench>[] = [];

  for (const { coordinate, mgrs, name, utm } of cases) {
    benches.push(
      bench(`MGRS parts ${name}`, () => toMgrsParts(coordinate)),
      bench(`UTM parts ${name}`, () => toUtmParts(coordinate)),
      bench(`MGRS parse ${name}`, () => parseMGRS('LATLON', mgrs)),
      bench(`UTM parse ${name}`, () => parseUTM('LATLON', utm)),
    );
  }

  await bench.compare(...benches);
});
