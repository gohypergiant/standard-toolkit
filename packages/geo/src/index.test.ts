// __private-exports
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

import { describe, expect, it } from 'vitest';
import { coordinateSystems, createCoordinate } from './coordinates/coordinate';
import { parseDecimalDegrees } from './coordinates/latlon/decimal-degrees/parser';
import { parseDegreesDecimalMinutes } from './coordinates/latlon/degrees-decimal-minutes/parser';
import { parseDegreesMinutesSeconds } from './coordinates/latlon/degrees-minutes-seconds/parser';
import { EXHAUSTIVE_ERRORS } from './coordinates/latlon/internal/exhaustive-errors';
import { parseMGRS } from './coordinates/mgrs/parser';
import { formatMgrsParts, toMgrsParts } from './coordinates/mgrs/parts';
import { parseUTM } from './coordinates/utm/parser';
import { formatUtmParts, toUtmParts } from './coordinates/utm/parts';
import type { Format } from './coordinates/latlon/internal';

const GRID_REGRESSION_CASES = [
  {
    label: 'normal coordinate',
    coordinate: [38.8977, -77.0365] as [number, number],
    mgrs: '18S UJ 23394 07395',
    utm: '18N 323394 4307396',
  },
  {
    label: 'southern interior [-72, -179]',
    coordinate: [-72, -179] as [number, number],
    mgrs: '01D DA 31030 09922',
    utm: '01S 431030 2009923',
  },
  {
    label: 'inclusive southern edge [-80, 0]',
    coordinate: [-80, 0] as [number, number],
    mgrs: '31C DM 41867 16915',
    utm: '31S 441868 1116915',
  },
  {
    label: 'inclusive Svalbard northing edge [84, 33]',
    coordinate: [84, 33] as [number, number],
    mgrs: '37X DP 30104 31736',
    utm: '37N 430105 9331737',
  },
  {
    label: 'inclusive Svalbard edge [84, 39]',
    coordinate: [84, 39] as [number, number],
    mgrs: '37X EP 00000 28093',
    utm: '37N 500000 9328094',
  },
] as const;

const SVALBARD_EXTENDED_ZONE_CASES = [
  [84, 9],
  [84, 20],
  [84, 33],
  [84, 39],
] as const;

describe('creating a coordinate object', () => {
  it.each`
    system                    | format      | input                          | dd                                           | ddm                                         | dms                                               | mgrs                    | utm
    ${coordinateSystems.dd}   | ${'LONLAT'} | ${'12.3456 E / 67.8901 N'}     | ${'12.3456 E / 67.8901 N'}                   | ${'12 20.736 E / 67 53.406 N'}              | ${'12 20 44.16 E / 67 53 24.36 N'}                | ${'33W UR 88535 33004'} | ${'33N 388536 7533004'}
    ${coordinateSystems.ddm}  | ${'LATLON'} | ${'11 33.02 N / 3 1.2 W'}      | ${'3.02 W / 11.550333333 N'}                 | ${'3 1.2 W / 11 33.02 N'}                   | ${'3 1 12 W / 11 33 1.1999988 N'}                 | ${'30P VT 97819 76831'} | ${'30N 497819 1276831'}
    ${coordinateSystems.dms}  | ${'LATLON'} | ${'11 22 33.44 N / 3 2 1.1 W'} | ${'3.033638889 W / 11.375955556 N'}          | ${'3 2.01833334 W / 11 22.55733336 N'}      | ${'3 2 1.1 W / 11 22 33.44 N'}                    | ${'30P VT 96329 57549'} | ${'30N 496330 1257550'}
    ${coordinateSystems.mgrs} | ${'LATLON'} | ${'30U WB 85358 69660'}        | ${'1.7790080009934 W / 51.17199279600467 N'} | ${'1 46.7404800596 W / 51 10.3195677603 N'} | ${'1 46 44.4288035762 W / 51 10 19.1740656168 N'} | ${'30U WB 85358 69660'} | ${'30N 585358 5669660'}
  `(
    'should create a coordinate in the $system.name system using the $format format',
    ({ format, input, system, ...expected }) => {
      const create = createCoordinate(system, format);

      const coord = create(input);

      expect(coord.valid).toBe(true);

      // explicit system and explicit format; needed because both will honor
      // the values provided at time of instantiation without them here
      expect(coord.dd('LONLAT')).toBe(expected.dd);
      expect(coord.dd('LATLON')).toBe(
        expected.dd.split(' / ').reverse().join(' / '),
      );

      expect(coord.ddm('LONLAT')).toBe(expected.ddm);
      expect(coord.ddm('LATLON')).toBe(
        expected.ddm.split(' / ').reverse().join(' / '),
      );

      expect(coord.dms('LONLAT')).toBe(expected.dms);
      expect(coord.dms('LATLON')).toBe(
        expected.dms.split(' / ').reverse().join(' / '),
      );

      expect(coord.mgrs()).toBe(expected.mgrs);
      expect(coord.utm()).toBe(expected.utm);
    },
  );

  // MGRS/UTM are valid across the inclusive 80°S–84°N grid band, including
  // the exact latitude edges.
  it.each`
    label     | input           | mgrs                    | utm
    ${'84°N'} | ${'84 N / 0 E'} | ${'31X DP 65005 29005'} | ${'31N 465005 9329005'}
    ${'80°S'} | ${'80 S / 0 E'} | ${'31C DM 41867 16915'} | ${'31S 441868 1116915'}
  `(
    'converts the latitude boundary $label to MGRS/UTM without throwing',
    ({ input, mgrs, utm }) => {
      const coord = createCoordinate(coordinateSystems.dd, 'LATLON')(input);

      expect(coord.valid).toBe(true);
      expect(coord.mgrs()).toBe(mgrs);
      expect(coord.utm()).toBe(utm);
    },
  );

  const create = createCoordinate(coordinateSystems.dd, 'LATLON');

  describe('grid parts (toUtmParts / toMgrsParts)', () => {
    it('returns UTM parts for an in-band coordinate', () => {
      expect(toUtmParts([38.8977, -77.0365])).toStrictEqual({
        ok: true,
        value: {
          zone: 18,
          hemisphere: 'N',
          easting: 323394,
          northing: 4307396,
        },
      });
    });

    it('returns MGRS parts for an in-band coordinate', () => {
      expect(toMgrsParts([38.8977, -77.0365])).toStrictEqual({
        ok: true,
        value: {
          zone: 18,
          band: 'S',
          e100k: 'U',
          n100k: 'J',
          easting: 23394.296412,
          northing: 7395.63384,
        },
      });
    });

    it('retains latitude-first New York grid parts when swapped tuples are also projectable', () => {
      const newYork: [number, number] = [40.7128, -74.006];
      const swappedNewYork: [number, number] = [-74.006, 40.7128];
      const newYorkUtm = toUtmParts(newYork);
      const newYorkMgrs = toMgrsParts(newYork);
      const swappedUtm = toUtmParts(swappedNewYork);
      const swappedMgrs = toMgrsParts(swappedNewYork);

      expect(newYorkUtm).toStrictEqual({
        ok: true,
        value: {
          zone: 18,
          hemisphere: 'N',
          easting: 583959,
          northing: 4507351,
        },
      });
      expect(newYorkMgrs).toStrictEqual({
        ok: true,
        value: {
          zone: 18,
          band: 'T',
          e100k: 'W',
          n100k: 'L',
          easting: 83959.372324,
          northing: 7350.998243,
        },
      });
      expect(swappedUtm).toStrictEqual({
        ok: true,
        value: {
          zone: 37,
          hemisphere: 'S',
          easting: 552672,
          northing: 1786536,
        },
      });
      expect(swappedMgrs).toStrictEqual({
        ok: true,
        value: {
          zone: 37,
          band: 'C',
          e100k: 'E',
          n100k: 'T',
          easting: 52671.557671,
          northing: 86535.653529,
        },
      });

      if (
        !(newYorkUtm.ok && newYorkMgrs.ok && swappedUtm.ok && swappedMgrs.ok)
      ) {
        throw new Error('expected New York and its swapped tuple to project');
      }

      expect(formatUtmParts(newYorkUtm.value)).toBe('18N 583959 4507351');
      expect(formatMgrsParts(newYorkMgrs.value)).toBe('18T WL 83959 07350');
      expect(formatUtmParts(swappedUtm.value)).toBe('37S 552672 1786536');
      expect(formatMgrsParts(swappedMgrs.value)).toBe('37C ET 52671 86535');
    });

    it.each(GRID_REGRESSION_CASES)(
      'keeps direct parts and legacy rendering aligned for $label',
      ({ coordinate, mgrs, utm }) => {
        const mgrsParts = toMgrsParts(coordinate);
        const utmParts = toUtmParts(coordinate);
        const coord = createCoordinate(
          coordinateSystems.dd,
          'LATLON',
        )(coordinate);

        expect(mgrsParts.ok).toBe(true);
        expect(utmParts.ok).toBe(true);
        if (!(mgrsParts.ok && utmParts.ok)) {
          throw new Error('expected projectable grid parts');
        }
        expect(formatMgrsParts(mgrsParts.value)).toBe(mgrs);
        expect(formatUtmParts(utmParts.value)).toBe(utm);
        expect(coord.valid).toBe(true);
        expect(coord.mgrs()).toBe(mgrs);
        expect(coord.utm()).toBe(utm);
      },
    );

    it.each(GRID_REGRESSION_CASES)(
      'parses $label MGRS/UTM and creates a valid Coordinate',
      ({ mgrs, utm }) => {
        const [mgrsTokens, mgrsErrors] = parseMGRS('LATLON', mgrs);
        const [utmTokens, utmErrors] = parseUTM('LATLON', utm);
        const mgrsCoordinate = createCoordinate(
          coordinateSystems.mgrs,
          'LATLON',
        )(mgrs);
        const utmCoordinate = createCoordinate(
          coordinateSystems.utm,
          'LATLON',
        )(utm);

        expect(mgrsErrors).toEqual([]);
        expect(mgrsTokens).not.toHaveLength(0);
        expect(utmErrors).toEqual([]);
        expect(utmTokens).not.toHaveLength(0);
        expect(mgrsCoordinate.valid).toBe(true);
        expect(Number.isFinite(mgrsCoordinate.raw.LAT)).toBe(true);
        expect(Number.isFinite(mgrsCoordinate.raw.LON)).toBe(true);
        expect(utmCoordinate.valid).toBe(true);
        expect(Number.isFinite(utmCoordinate.raw.LAT)).toBe(true);
        expect(Number.isFinite(utmCoordinate.raw.LON)).toBe(true);
      },
    );

    it.each(SVALBARD_EXTENDED_ZONE_CASES)(
      'accepts the Svalbard extended zone [84, %i]',
      (lon) => {
        expect(toUtmParts([84, lon]).ok).toBe(true);
        expect(toMgrsParts([84, lon]).ok).toBe(true);
      },
    );

    it.each`
      label                       | coordinate
      ${'past 84°N'}              | ${[84.0001, 0]}
      ${'past 80°S'}              | ${[-80.0001, 0]}
      ${'the +180° antimeridian'} | ${[0, 180]}
    `(
      'rejects $label as out-of-range while retaining a valid Coordinate',
      ({ coordinate }) => {
        expect(toUtmParts(coordinate)).toStrictEqual({
          ok: false,
          reason: 'out-of-range',
        });
        expect(toMgrsParts(coordinate)).toStrictEqual({
          ok: false,
          reason: 'out-of-range',
        });

        const coord = createCoordinate(
          coordinateSystems.dd,
          'LATLON',
        )(coordinate);
        expect(coord.valid).toBe(true);
        expect(coord.mgrs).toThrow(RangeError);
        expect(coord.utm).toThrow(RangeError);
      },
    );

    it('rejects non-finite input as out-of-range', () => {
      expect(toUtmParts([Number.NaN, 0]).ok).toBe(false);
      expect(toMgrsParts([0, Number.POSITIVE_INFINITY]).ok).toBe(false);
    });

    // At exactly +180° the UTM zone formula yields the nonexistent zone 61,
    // which geodesy throws on; the guard converts that to a typed result
    // instead of an exception.
    it('rejects the +180° antimeridian as out-of-range', () => {
      expect(toUtmParts([0, 180])).toStrictEqual({
        ok: false,
        reason: 'out-of-range',
      });
      expect(toMgrsParts([0, 180])).toStrictEqual({
        ok: false,
        reason: 'out-of-range',
      });
    });

    // Only +180° is excluded; -180° and longitudes just short of +180° still
    // project normally, so existing output for those is unchanged.
    it.each`
      label                  | lon
      ${'-180° (west edge)'} | ${-180}
      ${'just under +180°'}  | ${179.999}
    `('keeps $label a valid grid reference and Coordinate', ({ lon }) => {
      expect(toUtmParts([0, lon]).ok).toBe(true);
      expect(toMgrsParts([0, lon]).ok).toBe(true);

      const coord = createCoordinate(coordinateSystems.dd, 'LATLON')([0, lon]);
      expect(coord.valid).toBe(true);
      expect(coord.mgrs).not.toThrow();
      expect(coord.utm).not.toThrow();
    });
  });

  it('should NOT create a coordinate; invalid coordinate input', () => {
    const coord = create('');

    expect(coord.valid).toBe(false);
  });

  it('should NOT create a coordinate; conflict between bearings and format', () => {
    const coord = create('1 E / 2 N');

    expect(coord.valid).toBe(false);
    expect(coord.errors).toEqual([
      '[ERROR] Mismatched formats: "LATLON" expected, "LONLAT" found.',
    ]);
  });

  it('should NOT create a coordinate; invalid format, expecting Decimal Degrees', () => {
    const coord = create('1 2 3 N / 5 6 7 W'); // too many numbers for DD

    expect(coord.valid).toBe(false);
    expect(coord.errors).toEqual(['[ERROR] Invalid coordinate value.']);
  });

  describe('one-sided hemisphere notation', () => {
    it.each`
      system                   | format      | side       | input
      ${coordinateSystems.dd}  | ${'LATLON'} | ${'left'}  | ${'45 N / -122'}
      ${coordinateSystems.dd}  | ${'LATLON'} | ${'right'} | ${'45 / 122 W'}
      ${coordinateSystems.dd}  | ${'LONLAT'} | ${'left'}  | ${'-122 W / 45'}
      ${coordinateSystems.dd}  | ${'LONLAT'} | ${'right'} | ${'-122 / 45 N'}
      ${coordinateSystems.ddm} | ${'LATLON'} | ${'left'}  | ${'45 15 N / -122 30'}
      ${coordinateSystems.ddm} | ${'LATLON'} | ${'right'} | ${'45 15 / 122 30 W'}
      ${coordinateSystems.ddm} | ${'LONLAT'} | ${'left'}  | ${'-122 30 W / 45 15'}
      ${coordinateSystems.ddm} | ${'LONLAT'} | ${'right'} | ${'-122 30 / 45 15 N'}
      ${coordinateSystems.dms} | ${'LATLON'} | ${'left'}  | ${'45 15 30 N / -122 30 15'}
      ${coordinateSystems.dms} | ${'LATLON'} | ${'right'} | ${'45 15 30 / 122 30 15 W'}
      ${coordinateSystems.dms} | ${'LONLAT'} | ${'left'}  | ${'-122 30 15 W / 45 15 30'}
      ${coordinateSystems.dms} | ${'LONLAT'} | ${'right'} | ${'-122 30 15 / 45 15 30 N'}
    `(
      '$system.name rejects a $side-only bearing in $format order',
      ({ format, input, system }) => {
        const coord = createCoordinate(system, format)(input);

        expect(coord.valid).toBe(false);
        expect(coord.errors.length).toBeGreaterThan(0);
        expect(coord.raw).toEqual({});
        expect(coord.dd()).toBe('');
        expect(coord.ddm()).toBe('');
        expect(coord.dms()).toBe('');
        expect(coord.mgrs()).toBe('');
        expect(coord.utm()).toBe('');
      },
    );

    it.each`
      system                   | format      | input                         | raw
      ${coordinateSystems.dd}  | ${'LATLON'} | ${'45 N / 122 W'}             | ${{ LAT: 45, LON: -122 }}
      ${coordinateSystems.dd}  | ${'LONLAT'} | ${'122 W / 45 N'}             | ${{ LAT: 45, LON: -122 }}
      ${coordinateSystems.dd}  | ${'LATLON'} | ${'45 / -122'}                | ${{ LAT: 45, LON: -122 }}
      ${coordinateSystems.dd}  | ${'LONLAT'} | ${'-122 / 45'}                | ${{ LAT: 45, LON: -122 }}
      ${coordinateSystems.ddm} | ${'LATLON'} | ${'45 15 N / 122 30 W'}       | ${{ LAT: 45.25, LON: -122.5 }}
      ${coordinateSystems.ddm} | ${'LONLAT'} | ${'122 30 W / 45 15 N'}       | ${{ LAT: 45.25, LON: -122.5 }}
      ${coordinateSystems.ddm} | ${'LATLON'} | ${'45 15 / -122 30'}          | ${{ LAT: 45.25, LON: -122.5 }}
      ${coordinateSystems.ddm} | ${'LONLAT'} | ${'-122 30 / 45 15'}          | ${{ LAT: 45.25, LON: -122.5 }}
      ${coordinateSystems.dms} | ${'LATLON'} | ${'45 15 30 N / 122 30 15 W'} | ${{ LAT: 45.258333333, LON: -122.504166667 }}
      ${coordinateSystems.dms} | ${'LONLAT'} | ${'122 30 15 W / 45 15 30 N'} | ${{ LAT: 45.258333333, LON: -122.504166667 }}
      ${coordinateSystems.dms} | ${'LATLON'} | ${'45 15 30 / -122 30 15'}    | ${{ LAT: 45.258333333, LON: -122.504166667 }}
      ${coordinateSystems.dms} | ${'LONLAT'} | ${'-122 30 15 / 45 15 30'}    | ${{ LAT: 45.258333333, LON: -122.504166667 }}
    `(
      '$system.name retains complete and signed-only input in $format order',
      ({ format, input, raw, system }) => {
        const coord = createCoordinate(system, format)(input);

        expect(coord.errors).toEqual([]);
        expect(coord.valid).toBe(true);
        expect(coord.raw).toEqual(raw);
      },
    );
  });
});

describe.each`
  system   | parser
  ${'DD'}  | ${parseDecimalDegrees}
  ${'DDM'} | ${parseDegreesDecimalMinutes}
  ${'DMS'} | ${parseDegreesMinutesSeconds}
`('exhastive error checks for %s', ({ parser, system }) => {
  describe.each(['LATLON', 'LONLAT'] as [Format, Format])(
    'exhaustive errors for DD %s',
    (format) => {
      it.each(
        EXHAUSTIVE_ERRORS[system as keyof typeof EXHAUSTIVE_ERRORS][format],
      )('%s', (input) => {
        expect(parser(format, input)[1].length).toBeGreaterThan(0);
      });
    },
  );
});

describe('magnitudes below 1e-6 (JavaScript exponential notation)', () => {
  // `String(1e-7)` is '1e-7'; the lexer and round-trip renderers must keep
  // plain decimal notation so these parse and format like any other value.
  const create = createCoordinate(coordinateSystems.dd, 'LATLON');

  it.each`
    input                          | lat             | lon
    ${'0.0000001 N / 0 E'}         | ${0.0000001}    | ${0}
    ${'0.0000005 S / 0.0000001 W'} | ${-0.0000005}   | ${-0.0000001}
    ${'0.0000001234 N / 180 W'}    | ${0.0000001234} | ${-180}
  `('parses $input', ({ input, lat, lon }) => {
    const coord = create(input);

    expect(coord.errors).toEqual([]);
    expect(coord.valid).toBe(true);
    expect(coord.raw).toEqual({ LAT: lat, LON: lon });
  });

  it.each`
    tuple                      | dd                             | ddm                             | dms
    ${[0.0000001, 0]}          | ${'0.0000001 N / 0 E'}         | ${'0 0.000006 N / 0 0 E'}       | ${'0 0 0.00036 N / 0 0 0 E'}
    ${[-0.0000005, 0.0000001]} | ${'0.0000005 S / 0.0000001 E'} | ${'0 0.00003 S / 0 0.000006 E'} | ${'0 0 0.0018 S / 0 0 0.00036 E'}
  `('formats $tuple in plain notation', ({ tuple, dd, ddm, dms }) => {
    const coord = create(tuple);

    expect(coord.dd()).toBe(dd);
    expect(coord.ddm()).toBe(ddm);
    expect(coord.dms()).toBe(dms);
  });

  it.each`
    system   | parse
    ${'dd'}  | ${(value: string) => createCoordinate(coordinateSystems.dd, 'LATLON')(value)}
    ${'ddm'} | ${(value: string) => createCoordinate(coordinateSystems.ddm, 'LATLON')(value)}
    ${'dms'} | ${(value: string) => createCoordinate(coordinateSystems.dms, 'LATLON')(value)}
  `('survives a $system format → parse round-trip', ({ system, parse }) => {
    const original = create([0.0000001, -0.0000005]);
    const formatted = original[system as 'dd' | 'ddm' | 'dms']();
    const reparsed = parse(formatted);

    expect(reparsed.valid).toBe(true);
    expect(reparsed.raw).toEqual({ LAT: 0.0000001, LON: -0.0000005 });
  });
});

describe('raw coordinate parsing', () => {
  describe('Decimal Degrees', () => {
    it.each`
      input                              | format      | tokens                               | errors
      ${'+27.5916 , -099.4523'}          | ${'LATLON'} | ${'27.5916 N / 99.4523 W'}           | ${[]}
      ${'-45.123456 , 75.654321'}        | ${'LATLON'} | ${'45.123456 S / 75.654321 E'}       | ${[]}
      ${'+45.0 , -75.0'}                 | ${'LATLON'} | ${'45 N / 75 W'}                     | ${[]}
      ${'90.0 , 180.0'}                  | ${'LATLON'} | ${'90 N / 180 E'}                    | ${[]}
      ${'-90.0 , +180.0'}                | ${'LATLON'} | ${'90 S / 180 E'}                    | ${[]}
      ${'+0.0 , -0.0'}                   | ${'LATLON'} | ${'0 N / 0 W'}                       | ${[]}
      ${'+27.123456789 , -99.987654321'} | ${'LATLON'} | ${'27.123456789 N / 99.987654321 W'} | ${[]}
      ${'+45.0  ,  -75.0'}               | ${'LATLON'} | ${'45 N / 75 W'}                     | ${[]}
      ${'180 , 90'}                      | ${'LONLAT'} | ${'180 E / 90 N'}                    | ${[]}
      ${'180 , 91'}                      | ${'LONLAT'} | ${''}                                | ${['[ERROR] Degrees value (91) exceeds max value (90).']}
      ${'181 , 90'}                      | ${'LONLAT'} | ${''}                                | ${['[ERROR] Degrees value (181) exceeds max value (180).']}
      ${'-33 / 22 / 3'}                  | ${'LATLON'} | ${''}                                | ${['[ERROR] Invalid coordinate value.']}
      ${'1 N / 2 E'}                     | ${'LONLAT'} | ${''}                                | ${['[ERROR] Mismatched formats: "LONLAT" expected, "LATLON" found.']}
      ${'-45.5 75.3'}                    | ${'LATLON'} | ${'45.5 S / 75.3 E'}                 | ${[]}
      ${'-45.5 -75.3'}                   | ${'LATLON'} | ${'45.5 S / 75.3 W'}                 | ${[]}
    `('$format, $input', ({ format, input, ...expected }) => {
      const [tokens, errors] = parseDecimalDegrees(format, input);

      expect(errors).toStrictEqual(expected.errors);
      expect(tokens).toStrictEqual(expected.tokens.split(' ').filter(Boolean));
    });
  });

  describe('Degrees Decimal Minutes', () => {
    it.each`
      input                             | format      | tokens                         | errors
      ${`40° 46.302' N, 79° 56.207' W`} | ${'LATLON'} | ${'40 46.302 N / 79 56.207 W'} | ${[]}
      ${`90° 0' S, 180° 0' W`}          | ${'LATLON'} | ${'90 0 S / 180 0 W'}          | ${[]}
      ${`0° 0' N 0° 0' E`}              | ${'LATLON'} | ${'0 0 N / 0 0 E'}             | ${[]}
      ${`0° 0' N, 0° 0' E`}             | ${'LATLON'} | ${'0 0 N / 0 0 E'}             | ${[]}
      ${`15° 45' S, 75° 45' E`}         | ${'LATLON'} | ${'15 45 S / 75 45 E'}         | ${[]}
      ${`40°46.302'N,79°58'W`}          | ${'LATLON'} | ${'40 46.302 N / 79 58 W'}     | ${[]}
      ${`40° 26' N, 79° 56.2' W`}       | ${'LATLON'} | ${'40 26 N / 79 56.2 W'}       | ${[]}
      ${`40°26'N,79°58'W`}              | ${'LATLON'} | ${'40 26 N / 79 58 W'}         | ${[]}
      ${`40° 26' W , 79° 58' N`}        | ${'LONLAT'} | ${'40 26 W / 79 58 N'}         | ${[]}
      ${`12   ° 56 '  , 12° 56'`}       | ${'LATLON'} | ${'12 56 N / 12 56 E'}         | ${[]}
      ${`12   ° 56 '      12° 56'`}     | ${'LATLON'} | ${'12 56 N / 12 56 E'}         | ${[]}
      ${'12   ° 56       12° 56'}       | ${'LATLON'} | ${'12 56 N / 12 56 E'}         | ${[]}
      ${`89° 59.999" N, 179° 59.999"`}  | ${'LATLON'} | ${''}                          | ${['[ERROR] Incomplete hemisphere notation.']}
      ${`1° 2" 3°`}                     | ${'LONLAT'} | ${''}                          | ${['[ERROR] Seconds indicator (") not valid in Degree Decimal Minutes.']}
      ${`12   ° 56 '      12 56'`}      | ${'LATLON'} | ${''}                          | ${['[ERROR] Ambiguous grouping of numbers with no divider.']}
      ${`12   ° 56 '      12 56 `}      | ${'LATLON'} | ${''}                          | ${['[ERROR] Ambiguous grouping of numbers with no divider.']}
      ${`9° 8' 9 8 `}                   | ${'LATLON'} | ${''}                          | ${['[ERROR] Ambiguous grouping of numbers with no divider.']}
      ${`9° -8' 9° 8 `}                 | ${'LATLON'} | ${''}                          | ${['[ERROR] Negative value for non-degrees value found.']}
      ${'-40 26 / 79 58'}               | ${'LATLON'} | ${'40 26 S / 79 58 E'}         | ${[]}
      ${'-40 26 / -79 58'}              | ${'LATLON'} | ${'40 26 S / 79 58 W'}         | ${[]}
    `('$format, $input', ({ format, input, ...expected }) => {
      const [tokens, errors] = parseDegreesDecimalMinutes(format, input);

      expect(errors).toStrictEqual(expected.errors);
      expect(tokens).toStrictEqual(expected.tokens.split(' ').filter(Boolean));
    });
  });

  describe('Degrees Minutes Seconds', () => {
    it.each`
      input                                            | format      | tokens                               | errors
      ${'1 N 1'}                                       | ${'LATLON'} | ${''}                                | ${['[ERROR] Incomplete hemisphere notation.']}
      ${'1 E 1'}                                       | ${'LONLAT'} | ${''}                                | ${['[ERROR] Incomplete hemisphere notation.']}
      ${`40° 26' 46.302" N, 79° 58' 56.207" W`}        | ${'LATLON'} | ${'40 26 46.302 N / 79 58 56.207 W'} | ${[]}
      ${`90° 0' 0" S, 180° 0' 0" W`}                   | ${'LATLON'} | ${'90 0 0 S / 180 0 0 W'}            | ${[]}
      ${`0° 0' 0" N 0° 0' 0" E`}                       | ${'LATLON'} | ${'0 0 0 N / 0 0 0 E'}               | ${[]}
      ${`0° 0' 0" N, 0° 0' 0" E`}                      | ${'LATLON'} | ${'0 0 0 N / 0 0 0 E'}               | ${[]}
      ${`15° 45' 30" S, 75° 45' 10" E`}                | ${'LATLON'} | ${'15 45 30 S / 75 45 10 E'}         | ${[]}
      ${`89° 59' 59.999" N, 179° 59' 59.999"`}         | ${'LATLON'} | ${''}                                | ${['[ERROR] Incomplete hemisphere notation.']}
      ${` + 89  ° 59   59.999 " N, 179° 59 59.999"  `} | ${'LATLON'} | ${''}                                | ${['[ERROR] Incomplete hemisphere notation.']}
      ${`40°26'46.302"N,79°58'56.207"W`}               | ${'LATLON'} | ${'40 26 46.302 N / 79 58 56.207 W'} | ${[]}
      ${`40° 26' 46.3" N, 79° 58' 56.2" W`}            | ${'LATLON'} | ${'40 26 46.3 N / 79 58 56.2 W'}     | ${[]}
      ${`40°26'46"N,79°58'56"W`}                       | ${'LATLON'} | ${'40 26 46 N / 79 58 56 W'}         | ${[]}
      ${`40° 26' 46.302" W , 79° 58' 56.207" N`}       | ${'LONLAT'} | ${'40 26 46.302 W / 79 58 56.207 N'} | ${[]}
      ${`12   ° 56 "  , 12° 56"`}                      | ${'LATLON'} | ${'12 0 56 N / 12 0 56 E'}           | ${[]}
      ${`12   ° 56 "      12° 56"`}                    | ${'LATLON'} | ${'12 0 56 N / 12 0 56 E'}           | ${[]}
      ${'12   ° 56       12° 56'}                      | ${'LATLON'} | ${'12 56 0 N / 12 56 0 E'}           | ${[]}
      ${`1° 2" 3°`}                                    | ${'LONLAT'} | ${'1 0 2 E / 3 0 0 N'}               | ${[]}
      ${`40° 26' 46.302" N 79° 58' 56.207" W`}         | ${'LATLON'} | ${'40 26 46.302 N / 79 58 56.207 W'} | ${[]}
      ${`12   ° 56 "      12 56"`}                     | ${'LATLON'} | ${'12 0 56 N / 12 0 56 E'}           | ${[]}
      ${`12   ° 56 "      12 56 `}                     | ${'LATLON'} | ${'12 0 56 N / 12 56 0 E'}           | ${[]}
      ${`9° 8" 9 8 `}                                  | ${'LATLON'} | ${'9 0 8 N / 9 8 0 E'}               | ${[]}
      ${`9° 8' 9 8 `}                                  | ${'LATLON'} | ${''}                                | ${['[ERROR] Ambiguous grouping of numbers with no divider.']}
      ${`91° 0' 0" N, 79° 58' 56" W`}                  | ${'LATLON'} | ${''}                                | ${['[ERROR] Degrees value (91°) exceeds max value (90).']}
      ${`45° 60' 0" N, 75° 45' 10" W`}                 | ${'LATLON'} | ${''}                                | ${["[ERROR] Minutes value (60') exceeds max value (59)."]}
      ${`45° 30' 61" N, 75° 45' 0" W`}                 | ${'LATLON'} | ${''}                                | ${['[ERROR] Seconds value (61") exceeds max value (59.999999999).']}
      ${`45°0'0"N, 181° 0' 0" W`}                      | ${'LATLON'} | ${''}                                | ${['[ERROR] Degrees value (181°) exceeds max value (180).']}
      ${`40.1° 26' 46" N, 79° 58' 56" W`}              | ${'LATLON'} | ${''}                                | ${['[ERROR] Degrees value (40.1°) must not include decimal value.']}
      ${`+40° 26' 46.302" N, -79° 58' 56.207" E`}      | ${'LATLON'} | ${''}                                | ${['[ERROR] Bearing (E) conflicts with negative number (-79°).']}
      ${`45° -10' 10" N, 75° 30' 10" W`}               | ${'LATLON'} | ${''}                                | ${['[ERROR] Negative value for non-degrees value found.']}
      ${`45° -10' 10" N, 75° 30' 10" W`}               | ${'LONLAT'} | ${''}                                | ${['[ERROR] Negative value for non-degrees value found.']}
      ${`45° -10' 10" N, 75° 30' 10" W extra stuff`}   | ${'LATLON'} | ${''}                                | ${['[ERROR] Too many bearings.']}
      ${`45° -10' 10" N, 75° 30' 10" W 213`}           | ${'LATLON'} | ${''}                                | ${['[ERROR] Too many numbers.']}
      ${`45° 10' 10" E, 75° 30' 10" N`}                | ${'LATLON'} | ${''}                                | ${['[ERROR] Mismatched formats: "LATLON" expected, "LONLAT" found.']}
      ${'-40 26 46 / 79 58 56'}                        | ${'LATLON'} | ${'40 26 46 S / 79 58 56 E'}         | ${[]}
      ${'-40 26 46 / -79 58 56'}                       | ${'LATLON'} | ${'40 26 46 S / 79 58 56 W'}         | ${[]}
    `('$format, $input', ({ format, input, ...expected }) => {
      const [tokens, errors] = parseDegreesMinutesSeconds(format, input);

      expect(errors).toStrictEqual(expected.errors);
      expect(tokens).toStrictEqual(expected.tokens.split(' ').filter(Boolean));
    });
  });

  describe('Military Grid Reference System', () => {
    it.each`
      input                   | format      | tokens                                       | errors
      ${'30U WB 85358 69660'} | ${'LATLON'} | ${'51.17199279600467 N / 1.7790080009934 W'} | ${[]}
    `('$input -> $tokens', ({ format, input, ...expected }) => {
      const [tokens, errors] = parseMGRS(format, input);

      expect(errors).toStrictEqual(expected.errors);
      expect(tokens).toStrictEqual(expected.tokens.split(' ').filter(Boolean));
    });

    it.each`
      input         | error
      ${''}         | ${'No input provided'}
      ${'-1'}       | ${'Invalid UTM zone number (-1) found in grid zone designation'}
      ${'99'}       | ${'Invalid UTM zone number (99) found in grid zone designation'}
      ${'30I'}      | ${'Invalid Latitude band letter (I) found in grid zone designation'}
      ${'30O'}      | ${'Invalid Latitude band letter (O) found in grid zone designation'}
      ${'30K OI'}   | ${'Invalid 100K m square identification (OI) found'}
      ${'30X 0 0'}  | ${'Invalid numerical location (0,0) found'}
      ${'30X HH 0'} | ${'Invalid numerical location (0,) found'}
    `('$input -> $error', ({ input, ...expected }) => {
      const [tokens, errors] = parseMGRS('LATLON', input);

      expect(errors).toStrictEqual(
        expected.error
          ? [`[ERROR] ${expected.error}; expected format DDZ AA DDD DDD.`]
          : [],
      );
      expect(tokens).toStrictEqual([]);
    });

    it('rejects a long run of digits without catastrophic backtracking', () => {
      const input = `30U WB ${'9'.repeat(50_000)}x`;

      const start = performance.now();
      const [tokens] = parseMGRS('LATLON', input);
      const elapsed = performance.now() - start;

      expect(tokens).toStrictEqual([]);
      expect(elapsed).toBeLessThan(500);
    });
  });

  describe('Universal Transverse Mercator', () => {
    it.each`
      input                    | format      | tokens                                         | errors
      ${'30 N 585358 5669660'} | ${'LATLON'} | ${'51.17199279600467 N / 1.7790080009934 W'}   | ${[]}
      ${'18 N 585628 4511322'} | ${'LATLON'} | ${'40.74839601188732 N / 73.98570490632135 W'} | ${[]}
    `('$input -> $tokens', ({ format, input, ...expected }) => {
      const [tokens, errors] = parseUTM(format, input);

      expect(errors).toStrictEqual(expected.errors);
      expect(tokens).toStrictEqual(expected.tokens.split(' ').filter(Boolean));
    });

    it.each`
      input       | error
      ${''}       | ${'Invalid Zone number () found'}
      ${'-1'}     | ${'Invalid Zone number (-1) found'}
      ${'99'}     | ${'Invalid Zone number (99) found'}
      ${'30U'}    | ${'Invalid Latitude band letter (U) found'}
      ${'30 N'}   | ${'Invalid Easting number () found'}
      ${'30 N 0'} | ${'Invalid Northing number () found'}
    `('$input -> $error', ({ input, ...expected }) => {
      const [tokens, errors] = parseUTM('LATLON', input);

      expect(errors).toStrictEqual(
        expected.error
          ? [`[ERROR] ${expected.error}; expected format ZZ N|S DDD DDD.`]
          : [],
      );
      expect(tokens).toStrictEqual([]);
    });

    it('rejects a long run of digits without catastrophic backtracking', () => {
      const input = `30 N ${'9'.repeat(50_000)}x`;

      const start = performance.now();
      const [tokens] = parseUTM('LATLON', input);
      const elapsed = performance.now() - start;

      expect(tokens).toStrictEqual([]);
      expect(elapsed).toBeLessThan(500);
    });
  });
});

describe('createCoordinate', () => {
  describe('default parameters', () => {
    it('should use DD system and LATLON format when no args provided', () => {
      const create = createCoordinate();
      const coord = create('45.5 N / 90.5 W');
      expect(coord.valid).toBe(true);
      expect(coord.dd()).toBe('45.5 N / 90.5 W');
    });
  });

  describe('raw property', () => {
    it('should expose raw LAT/LON values in decimal degrees', () => {
      const create = createCoordinate(coordinateSystems.dd, 'LATLON');
      const coord = create('45.5 N / 90.5 W');
      expect(coord.raw).toEqual({ LAT: 45.5, LON: -90.5 });
    });

    it('should have correct raw values regardless of input format', () => {
      const create = createCoordinate(coordinateSystems.dd, 'LONLAT');
      const coord = create('90.5 W / 45.5 N');
      expect(coord.raw).toEqual({ LAT: 45.5, LON: -90.5 });
    });

    it('should be empty object for invalid coordinate', () => {
      const create = createCoordinate();
      const coord = create('invalid');
      expect(coord.raw).toEqual({});
    });
  });

  describe('utm formatter', () => {
    it('should format valid coordinate as UTM', () => {
      const create = createCoordinate(coordinateSystems.dd, 'LATLON');
      const coord = create('51.5074 N / 0.1278 W');
      expect(coord.utm()).toBe('30N 699316 5710164');
    });
  });

  describe('utm system as input', () => {
    const create = createCoordinate(coordinateSystems.utm, 'LATLON');

    it('should parse UTM input and convert to other formats', () => {
      const coord = create('30 N 585358 5669660');
      expect(coord.valid).toBe(true);
      expect(coord.dd()).toBe('51.17199279600467 N / 1.7790080009934 W');
    });
  });

  describe('edge cases - boundary values', () => {
    const create = createCoordinate(coordinateSystems.dd, 'LATLON');

    it('should accept exact latitude boundaries', () => {
      expect(create('90 N / 0 E').valid).toBe(true);
      expect(create('90 S / 0 E').valid).toBe(true);
    });

    it('should accept exact longitude boundaries', () => {
      expect(create('0 N / 180 E').valid).toBe(true);
      expect(create('0 N / 180 W').valid).toBe(true);
    });
  });
});

describe('string Coordinate numeric validity', () => {
  it.each`
    format      | input             | ddm                   | raw
    ${'LATLON'} | ${'45 N / 122 W'} | ${'45 0 N / 122 0 W'} | ${{ LAT: 45, LON: -122 }}
    ${'LONLAT'} | ${'122 W / 45 N'} | ${'122 0 W / 45 0 N'} | ${{ LAT: 45, LON: -122 }}
  `(
    'treats degrees-only DDM as zero minutes in $format order',
    ({ format, input, ddm, raw }) => {
      // Arrange
      const create = createCoordinate(coordinateSystems.ddm, format);

      // Act
      const coord = create(input);

      // Assert
      expect(coord.valid).toBe(true);
      expect(coord.raw).toEqual(raw);
      expect(coord.ddm(format)).toBe(ddm);
    },
  );

  it.each`
    system                   | format      | input                     | error
    ${coordinateSystems.ddm} | ${'LATLON'} | ${'90 30 N / 122 15 W'}   | ${'[ERROR] Latitude value (90.5) is outside valid range (-90 to 90).'}
    ${coordinateSystems.dms} | ${'LONLAT'} | ${'180 0 1 W / 45 0 0 N'} | ${'[ERROR] Longitude value (-180.000277778) is outside valid range (-180 to 180).'}
  `(
    'rejects aggregate range overflow after $system.name conversion',
    ({ system, format, input, error }) => {
      // Arrange
      const create = createCoordinate(system, format);

      // Act
      const coord = create(input);

      // Assert
      expect(coord.valid).toBe(false);
      expect(coord.errors).toEqual([error]);
      expect(coord.raw).toEqual({});
      expect(coord.dd()).toBe('');
      expect(coord.ddm()).toBe('');
      expect(coord.dms()).toBe('');
      expect(coord.mgrs()).toBe('');
      expect(coord.utm()).toBe('');
    },
  );

  it.each`
    input          | raw
    ${'-90 / 180'} | ${{ LAT: -90, LON: 180 }}
    ${'90 / -180'} | ${{ LAT: 90, LON: -180 }}
  `('accepts finite inclusive axis boundaries for $input', ({ input, raw }) => {
    // Arrange
    const create = createCoordinate(coordinateSystems.dd, 'LATLON');

    // Act
    const coord = create(input);

    // Assert
    expect(coord.valid).toBe(true);
    expect(coord.raw).toEqual(raw);
  });

  it('keeps signed decimal input valid', () => {
    // Arrange
    const create = createCoordinate(coordinateSystems.dd, 'LATLON');

    // Act
    const coord = create('+27.5916 , -099.4523');

    // Assert
    expect(coord.valid).toBe(true);
    expect(coord.raw).toEqual({ LAT: 27.5916, LON: -99.4523 });
  });

  it.each`
    system                    | input                    | raw
    ${coordinateSystems.mgrs} | ${'30U WB 85358 69660'}  | ${{ LAT: 51.17199279600467, LON: -1.7790080009934 }}
    ${coordinateSystems.utm}  | ${'30 N 585358 5669660'} | ${{ LAT: 51.17199279600467, LON: -1.7790080009934 }}
  `('keeps valid $system.name strings valid', ({ system, input, raw }) => {
    // Arrange
    const create = createCoordinate(system, 'LATLON');

    // Act
    const coord = create(input);

    // Assert
    expect(coord.valid).toBe(true);
    expect(coord.raw).toEqual(raw);
  });
});

describe('createCoordinate with non-string inputs', () => {
  const create = createCoordinate(coordinateSystems.dd, 'LATLON');
  const createLonLat = createCoordinate(coordinateSystems.dd, 'LONLAT');

  describe('tuple input', () => {
    it('should accept [lat, lon] tuple with LATLON format', () => {
      const coord = create([40.7128, -74.006]);
      expect(coord.valid).toBe(true);
      expect(coord.raw).toEqual({ LAT: 40.7128, LON: -74.006 });
    });

    it('should accept [lon, lat] tuple with LONLAT format', () => {
      const coord = createLonLat([-74.006, 40.7128]);
      expect(coord.valid).toBe(true);
      expect(coord.raw).toEqual({ LAT: 40.7128, LON: -74.006 });
    });

    it('should reject tuple with latitude above 90', () => {
      const coord = create([91, 0]);
      expect(coord.valid).toBe(false);
      expect(coord.errors).toContain(
        '[ERROR] Latitude value (91) is outside valid range (-90 to 90).',
      );
    });

    it('should reject tuple with latitude below -90', () => {
      const coord = create([-91, 0]);
      expect(coord.valid).toBe(false);
      expect(coord.errors).toContain(
        '[ERROR] Latitude value (-91) is outside valid range (-90 to 90).',
      );
    });

    it('should reject tuple with longitude above 180', () => {
      const coord = create([0, 181]);
      expect(coord.valid).toBe(false);
      expect(coord.errors).toContain(
        '[ERROR] Longitude value (181) is outside valid range (-180 to 180).',
      );
    });

    it('should reject tuple with longitude below -180', () => {
      const coord = create([0, -181]);
      expect(coord.valid).toBe(false);
      expect(coord.errors).toContain(
        '[ERROR] Longitude value (-181) is outside valid range (-180 to 180).',
      );
    });

    it('should accept exact negative boundaries', () => {
      const coord = create([-90, -180]);
      expect(coord.valid).toBe(true);
      expect(coord.raw).toEqual({ LAT: -90, LON: -180 });
    });

    it('should reject tuple with NaN latitude', () => {
      const coord = create([Number.NaN, 0]);
      expect(coord.valid).toBe(false);
      expect(coord.errors).toContain(
        '[ERROR] Invalid latitude value (NaN); expected a finite number.',
      );
    });

    it('should reject tuple with NaN longitude', () => {
      const coord = create([0, Number.NaN]);
      expect(coord.valid).toBe(false);
      expect(coord.errors).toContain(
        '[ERROR] Invalid longitude value (NaN); expected a finite number.',
      );
    });

    it('should reject tuple with Infinity latitude', () => {
      const coord = create([Number.POSITIVE_INFINITY, 0]);
      expect(coord.valid).toBe(false);
      expect(coord.errors).toContain(
        '[ERROR] Invalid latitude value (Infinity); expected a finite number.',
      );
    });

    it('should reject tuple with Infinity longitude', () => {
      const coord = create([0, Number.POSITIVE_INFINITY]);
      expect(coord.valid).toBe(false);
      expect(coord.errors).toContain(
        '[ERROR] Invalid longitude value (Infinity); expected a finite number.',
      );
    });

    it('should reject tuple with negative Infinity', () => {
      const coord = create([
        Number.NEGATIVE_INFINITY,
        Number.NEGATIVE_INFINITY,
      ]);
      expect(coord.valid).toBe(false);
      expect(coord.errors).toContain(
        '[ERROR] Invalid latitude value (-Infinity); expected a finite number.',
      );
      expect(coord.errors).toContain(
        '[ERROR] Invalid longitude value (-Infinity); expected a finite number.',
      );
    });

    it('should accept readonly tuple', () => {
      const tuple = [40.7128, -74.006] as const;
      const coord = create(tuple);
      expect(coord.valid).toBe(true);
    });
  });

  describe('object input (case-insensitive keys)', () => {
    it('should accept { lat, lon } object', () => {
      const coord = create({ lat: 40.7128, lon: -74.006 });
      expect(coord.valid).toBe(true);
      expect(coord.raw).toEqual({ LAT: 40.7128, LON: -74.006 });
    });

    it('should accept { LAT, LON } object', () => {
      const coord = create({ LAT: 40.7128, LON: -74.006 });
      expect(coord.valid).toBe(true);
    });

    it('should accept { Lat, Lon } object (mixed case)', () => {
      const coord = create({ Lat: 40.7128, Lon: -74.006 });
      expect(coord.valid).toBe(true);
    });

    it('should accept { latitude, longitude } object', () => {
      const coord = create({ latitude: 40.7128, longitude: -74.006 });
      expect(coord.valid).toBe(true);
    });

    it('should accept { LATITUDE, LONGITUDE } object', () => {
      const coord = create({ LATITUDE: 40.7128, LONGITUDE: -74.006 });
      expect(coord.valid).toBe(true);
    });

    it('should reject object with unrecognized keys', () => {
      // biome-ignore lint/suspicious/noExplicitAny: testing invalid input
      const coord = create({ x: 40, y: -74 } as any);
      expect(coord.valid).toBe(false);
    });

    it('should reject object with latitude out of range', () => {
      const coord = create({ lat: 100, lon: 0 });
      expect(coord.valid).toBe(false);
      expect(coord.errors).toContain(
        '[ERROR] Latitude value (100) is outside valid range (-90 to 90).',
      );
    });

    it('should reject object with NaN latitude', () => {
      const coord = create({ lat: Number.NaN, lon: 0 });
      expect(coord.valid).toBe(false);
      expect(coord.errors).toContain(
        '[ERROR] Invalid latitude value (NaN); expected a finite number.',
      );
    });

    it('should reject object with NaN longitude', () => {
      const coord = create({ lat: 0, lon: Number.NaN });
      expect(coord.valid).toBe(false);
      expect(coord.errors).toContain(
        '[ERROR] Invalid longitude value (NaN); expected a finite number.',
      );
    });

    it('should reject object with Infinity values', () => {
      const coord = create({
        lat: Number.POSITIVE_INFINITY,
        lon: Number.NEGATIVE_INFINITY,
      });
      expect(coord.valid).toBe(false);
      expect(coord.errors).toContain(
        '[ERROR] Invalid latitude value (Infinity); expected a finite number.',
      );
      expect(coord.errors).toContain(
        '[ERROR] Invalid longitude value (-Infinity); expected a finite number.',
      );
    });

    it('object input ignores initFormat (keys are explicit)', () => {
      const coord = createLonLat({ lat: 40.7128, lon: -74.006 });
      expect(coord.raw).toEqual({ LAT: 40.7128, LON: -74.006 });
    });
  });

  describe('formatters work with numeric input', () => {
    const coord = create([51.5074, -0.1278]);

    it('should format as DD', () => {
      expect(coord.dd()).toBe('51.5074 N / 0.1278 W');
    });

    it('should format as DDM', () => {
      expect(coord.ddm()).toBe('51 30.444 N / 0 7.668 W');
    });

    it('should format as DMS', () => {
      expect(coord.dms()).toBe('51 30 26.64 N / 0 7 40.08 W');
    });

    it('should format as MGRS', () => {
      expect(coord.mgrs()).toBe('30U XC 99316 10163');
    });

    it('should format as UTM', () => {
      expect(coord.utm()).toBe('30N 699316 5710164');
    });

    it('should respect format parameter', () => {
      expect(coord.dd('LONLAT')).toBe('0.1278 W / 51.5074 N');
    });
  });

  describe('invalid input types', () => {
    it('should reject null', () => {
      // biome-ignore lint/suspicious/noExplicitAny: testing invalid input
      const coord = create(null as any);
      expect(coord.valid).toBe(false);
    });

    it('should reject undefined', () => {
      // biome-ignore lint/suspicious/noExplicitAny: testing invalid input
      const coord = create(undefined as any);
      expect(coord.valid).toBe(false);
    });

    it('should reject single number', () => {
      // biome-ignore lint/suspicious/noExplicitAny: testing invalid input
      const coord = create(42 as any);
      expect(coord.valid).toBe(false);
    });

    it('should reject array with wrong length', () => {
      // biome-ignore lint/suspicious/noExplicitAny: testing invalid input
      const coord = create([1, 2, 3] as any);
      expect(coord.valid).toBe(false);
    });
  });
});
