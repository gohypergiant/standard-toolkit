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

import { describe, expect, test } from 'vitest';
import LatLon, { Cartesian } from './latlon-ellipsoidal-datum';
import type { Datum } from './types';

describe('latlon-ellipsoidal-datum', () => {
  describe('@examples', () => {
    test('constructor', () => {
      expect(
        new LatLon(53.3444, -6.2577, 17, LatLon.datums.Irl1975).toString(),
      ).toBe('53.3444° N, 006.2577° W');
    });

    test('ellipsoids', () => {
      expect(Object.keys(LatLon.ellipsoids)).toContain('Airy1830');
    });

    test('datums', () => {
      expect(Object.keys(LatLon.datums)).toContain('OSGB36');
    });

    test('parse', () => {
      expect(
        LatLon.parse('51.47736, 0.0000', 0, LatLon.datums.OSGB36).toString(),
      ).toBe('51.4774° N, 000.0000° E');
    });

    test('convertDatum', () => {
      expect(
        new LatLon(51.47788, -0.00147)
          .convertDatum(LatLon.datums.OSGB36)
          .toString(),
      ).toBe('51.4774° N, 000.0001° E');
    });

    test('Cartesian.toLatLon', () => {
      expect(
        new Cartesian(4027893.924, 307041.993, 4919474.294)
          .toLatLon()
          .convertDatum(LatLon.datums.OSGB36)
          .toString(),
      ).toBe('50.7971° N, 004.3612° E');
    });
  });

  describe('valid datum', () => {
    test('constructor', () => {
      const invalidDatum = null as unknown as Datum;
      const createPoint = () => new LatLon(0, 0, 0, invalidDatum);
      expect(createPoint).toThrow(TypeError);
      expect(createPoint).toThrow('unrecognised datum ‘null’');
    });

    test('parse', () => {
      const invalidDatum = null as unknown as Datum;
      const parsePoint = () => LatLon.parse('0, 0', 0, invalidDatum);
      expect(parsePoint).toThrow(TypeError);
      expect(parsePoint).toThrow('unrecognised datum ‘null’');
    });
  });

  describe('getter', () => {
    test('ellipsoid getter', () => {
      expect(LatLon.ellipsoids).toHaveProperty('WGS84');
    });
  });

  describe('convert datum (Greenwich)', () => {
    test('convert WGS84 -> OSGB36', () => {
      const greenwichWGS84 = new LatLon(51.47788, -0.00147);
      const greenwichOSGB36 = greenwichWGS84.convertDatum(LatLon.datums.OSGB36);

      expect(greenwichOSGB36.toString('d', 6)).toBe(
        '51.477364° N, 000.000150° E',
      );
    });

    test('convert round-trip', () => {
      const greenwichWGS84 = new LatLon(51.47788, -0.00147);
      const greenwichOSGB36 = greenwichWGS84.convertDatum(LatLon.datums.OSGB36);

      expect(
        greenwichOSGB36.convertDatum(LatLon.datums.WGS84).toString('d', 5),
      ).toBe('51.47788° N, 000.00147° W');
    });

    test('convert fails', () => {
      const invalidDatum = null as unknown as Datum;
      const convertDatum = () => new LatLon(51, 0).convertDatum(invalidDatum);
      expect(convertDatum).toThrow(TypeError);
      expect(convertDatum).toThrow('unrecognised datum ‘null’');
    });
  });

  describe('convert datum (Petroleum Operations Notices)', () => {
    test('convert WGS84 -> OSGB36', () => {
      expect(
        new LatLon(53, 1, 50)
          .convertDatum(LatLon.datums.OSGB36)
          .toString('dms', 3, 2),
      ).toBe('52° 59′ 58.719″ N, 001° 00′ 06.490″ E +3.99m');
    });

    test('convert WGS84 -> ED50', () => {
      expect(
        new LatLon(53, 1, 50)
          .convertDatum(LatLon.datums.ED50)
          .toString('dms', 3, 2),
      ).toBe('53° 00′ 02.887″ N, 001° 00′ 05.101″ E +2.72m');
    });

    test('convert round-trip', () => {
      expect(
        new LatLon(53, 1, 50)
          .convertDatum(LatLon.datums.OSGB36)
          .convertDatum(LatLon.datums.ED50)
          .convertDatum(LatLon.datums.WGS84)
          .toString('d', 4, 1),
      ).toBe('53.0000° N, 001.0000° E +50.0m');
    });
  });

  describe('equals', () => {
    const p1 = new LatLon(51.47788, -0.00147, 1, LatLon.datums.WGS84);
    const p2 = new LatLon(51.47788, -0.00147, 1, LatLon.datums.WGS84);

    test('JS equals', () => {
      expect(p1).not.toBe(p2);
    });

    test('LL equals', () => {
      expect(p1.equals(p2)).toBe(true);
    });

    test('LL neq (lat)', () => {
      expect(p1.equals(new LatLon(0, -0.00147, 1, LatLon.datums.WGS84))).toBe(
        false,
      );
    });

    test('LL neq (lon)', () => {
      expect(p1.equals(new LatLon(51.47788, 0, 1, LatLon.datums.WGS84))).toBe(
        false,
      );
    });

    test('LL neq (height)', () => {
      expect(
        p1.equals(new LatLon(51.47788, -0.00147, 99, LatLon.datums.WGS84)),
      ).toBe(false);
    });

    test('LL neq (datum)', () => {
      expect(
        p1.equals(new LatLon(51.47788, -0.00147, 1, LatLon.datums.Irl1975)),
      ).toBe(false);
    });

    test('equals (fail)', () => {
      const invalidPoint = null as unknown as LatLon;
      const equals = () => p1.equals(invalidPoint);
      expect(equals).toThrow(TypeError);
      expect(equals).toThrow('invalid point ‘null’');
    });
  });

  describe('cartesian', () => {
    const p = LatLon.parse('45N, 45E');

    test('toCartesian', () => {
      expect(p.toCartesian().toString()).toBe('[3194419,3194419,4487348]');
    });

    test('toLatLon', () => {
      const c = new Cartesian(3194419, 3194419, 4487348);
      expect(c.toLatLon().toString()).toBe('45.0000° N, 045.0000° E');
    });

    test('toLatLon fail', () => {
      const c = new Cartesian(3194419, 3194419, 4487348);

      // @ts-expect-error testing an invalid type
      const toLatLon = () => c.toLatLon('xx');
      expect(toLatLon).toThrow(TypeError);
      expect(toLatLon).toThrow('unrecognised datum ‘xx’');
    });
  });
});
