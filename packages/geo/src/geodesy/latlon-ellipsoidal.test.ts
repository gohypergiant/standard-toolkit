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

/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */
/* Geodesy Test Harness - latlon-ellipsoidal                          (c) Chris Veness 2014-2024  */
/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

import { describe, expect, it } from 'vitest';
import LatLon, { Cartesian } from './latlon-ellipsoidal';

describe('latlon-ellipsoidal', () => {
  const test = it; // just an alias

  describe('constructor', () => {
    test('@example', () => {
      expect(new LatLon(51.47788, -0.00147, 17).toString('d', 4, 2)).toBe(
        '51.4779° N, 000.0015° W +17.00m',
      );
    });
    test('non-numeric lat fail', () => {
      // @ts-expect-error testing an invalid type
      expect(() => new LatLon('x', 0, 0)).toThrow(TypeError);
    });
    test('non-numeric lon fail', () => {
      // @ts-expect-error testing an invalid type
      expect(() => new LatLon(0, 'x', 0)).toThrow(TypeError);
    });
    test('non-numeric height fail', () => {
      // @ts-expect-error testing an invalid type
      expect(() => new LatLon(0, 0, 'x')).toThrow(TypeError);
    });
  });

  describe('parse', () => {
    test('@example p1', () => {
      expect(LatLon.parse(51.47788, -0.00147).toString()).toBe(
        '51.4779° N, 000.0015° W',
      );
    });
    test('@example p2', () => {
      expect(LatLon.parse('51° 28′ 40″ N, 000° 00′ 05″ W', 17).toString()).toBe(
        '51.4778° N, 000.0014° W',
      );
    });
    test('@example p3', () => {
      expect(LatLon.parse({ lat: 52.205, lon: 0.119 }, 17).toString()).toBe(
        '52.2050° N, 000.1190° E',
      );
    });
    test('@example p4', () => {
      expect(
        LatLon.parse({ lat: 52.205, lon: 0.119, height: 17 }).toString(),
      ).toBe('52.2050° N, 000.1190° E');
    });
    test('numeric lat, long', () => {
      expect(LatLon.parse(51.47788, -0.00147).toString()).toBe(
        '51.4779° N, 000.0015° W',
      );
    });
    test('numeric lat, long, h', () => {
      expect(LatLon.parse(51.47788, -0.00147, 99).toString('d', 4, 0)).toBe(
        '51.4779° N, 000.0015° W +99m',
      );
    });
    test('string lat, long d', () => {
      expect(LatLon.parse('51.47788', '-0.00147').toString()).toBe(
        '51.4779° N, 000.0015° W',
      );
    });
    test('string lat, long d, h', () => {
      expect(
        LatLon.parse('51.47788', '-0.00147', '99').toString('d', 4, 0),
      ).toBe('51.4779° N, 000.0015° W +99m');
    });
    test('string lat, long dm', () => {
      expect(LatLon.parse('51° 28.67′ N, 000° 00.09′ E').toString('dm')).toBe(
        '51° 28.67′ N, 000° 00.09′ E',
      );
    });
    test('string lat, long dm, h', () => {
      expect(
        LatLon.parse('51° 28.67′ N, 000° 00.09′ E', '99').toString('dm', 2, 0),
      ).toBe('51° 28.67′ N, 000° 00.09′ E +99m');
    });
    test('string lat, long dms', () => {
      expect(
        LatLon.parse('51° 28′ 40″ N, 000° 00′ 05″ E').toString('dms'),
      ).toBe('51° 28′ 40″ N, 000° 00′ 05″ E');
    });
    test('string lat, long dms, h', () => {
      expect(
        LatLon.parse('51° 28′ 40″ N, 000° 00′ 05″ E', '99').toString(
          'dms',
          0,
          0,
        ),
      ).toBe('51° 28′ 40″ N, 000° 00′ 05″ E +99m');
    });
    test('comma-separated', () => {
      expect(LatLon.parse('51.47788, -0.00147').toString()).toBe(
        '51.4779° N, 000.0015° W',
      );
    });
    test('comma-separated, h', () => {
      expect(LatLon.parse('51.47788, -0.00147', 99).toString('d', 4, 0)).toBe(
        '51.4779° N, 000.0015° W +99m',
      );
    });
    test('comma-separated, h-str', () => {
      expect(LatLon.parse('51.47788, -0.00147', '99').toString('d', 4, 0)).toBe(
        '51.4779° N, 000.0015° W +99m',
      );
    });
    test('{ lat, lon }', () => {
      expect(LatLon.parse({ lat: 51.47788, lon: -0.00147 }).toString()).toBe(
        '51.4779° N, 000.0015° W',
      );
    });
    test('{ lat, lon }, h', () => {
      expect(
        LatLon.parse({ lat: 51.47788, lon: -0.00147 }, 99).toString('d', 4, 0),
      ).toBe('51.4779° N, 000.0015° W +99m');
    });
    test('{ "lat", "lon" }', () => {
      expect(
        LatLon.parse({ lat: '51.47788', lon: '-0.00147' }).toString(),
      ).toBe('51.4779° N, 000.0015° W');
    });
    test('{ "lat", "lon" }, h', () => {
      expect(
        LatLon.parse({ lat: '51.47788', lon: '-0.00147' }, 99).toString(
          'd',
          4,
          0,
        ),
      ).toBe('51.4779° N, 000.0015° W +99m');
    });
    test('{ lat, lng }', () => {
      expect(LatLon.parse({ lat: 51.47788, lng: -0.00147 }).toString()).toBe(
        '51.4779° N, 000.0015° W',
      );
    });
    test('{ lat, lng }, h', () => {
      expect(
        LatLon.parse({ lat: 51.47788, lng: -0.00147 }, 99).toString('d', 4, 0),
      ).toBe('51.4779° N, 000.0015° W +99m');
    });
    test('{ lat, lon, h }', () => {
      expect(
        LatLon.parse({ lat: 51.47788, lon: -0.00147, height: 99 }).toString(
          'd',
          4,
          0,
        ),
      ).toBe('51.4779° N, 000.0015° W +99m');
    });
    test('{ latitude, longitude }', () => {
      expect(
        LatLon.parse({ latitude: 51.47788, longitude: -0.00147 }).toString(),
      ).toBe('51.4779° N, 000.0015° W');
    });
    test('{ latitude, longitude }, h', () => {
      expect(
        LatLon.parse({ latitude: 51.47788, longitude: -0.00147 }, 99).toString(
          'd',
          4,
          0,
        ),
      ).toBe('51.4779° N, 000.0015° W +99m');
    });
    test('GeoJSON', () => {
      expect(
        LatLon.parse({
          type: 'Point',
          coordinates: [-0.00147, 51.47788],
        }).toString(),
      ).toBe('51.4779° N, 000.0015° W');
    });
    test('GeoJSON w/h', () => {
      expect(
        LatLon.parse({
          type: 'Point',
          coordinates: [-0.00147, 51.47788, 99],
        }).toString(),
      ).toBe('51.4779° N, 000.0015° W');
    });
    test('GeoJSON, h', () => {
      expect(
        LatLon.parse(
          { type: 'Point', coordinates: [-0.00147, 51.47788] },
          99,
        ).toString(),
      ).toBe('51.4779° N, 000.0015° W');
    });
  });

  describe('parse fail', () => {
    test('empty', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.parse()).toThrow(TypeError);
    });
    test('single arg num', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.parse(1)).toThrow(TypeError);
    });
    test('single arg str', () => {
      expect(() => LatLon.parse('London')).toThrow(TypeError);
    });
    test('single arg str + h', () => {
      expect(() => LatLon.parse('London', 99)).toThrow(TypeError);
    });
    test('invalid comma arg', () => {
      expect(() => LatLon.parse('London,UK')).toThrow(TypeError);
    });
    test('invalid comma arg + h', () => {
      expect(() => LatLon.parse('London,UK', 99)).toThrow(TypeError);
    });
    test('empty object', () => {
      expect(() => LatLon.parse({})).toThrow(TypeError);
    });
    test('invalid object 1', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.parse({ y: 51.47788, x: -0.00147 })).toThrow(
        TypeError,
      );
    });
    test('invalid object 2', () => {
      expect(() => LatLon.parse({ lat: 'y', lon: 'x' })).toThrow(TypeError);
    });
    test('invalid lat,lon', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.parse(null, null)).toThrow(TypeError);
    });
  });

  describe('toString', () => {
    test('default', () => {
      expect(new LatLon(1, -2).toString()).toBe('01.0000° N, 002.0000° W');
    });
    test('d', () => {
      expect(new LatLon(1, -2).toString('d')).toBe('01.0000° N, 002.0000° W');
    });
    test('dm', () => {
      expect(new LatLon(1, -2).toString('dm')).toBe(
        '01° 00.00′ N, 002° 00.00′ W',
      );
    });
    test('dms', () => {
      expect(new LatLon(1, -2).toString('dms')).toBe(
        '01° 00′ 00″ N, 002° 00′ 00″ W',
      );
    });
    test('d,6', () => {
      expect(new LatLon(1, -2).toString('d', 6)).toBe(
        '01.000000° N, 002.000000° W',
      );
    });
    test('dm,4', () => {
      expect(new LatLon(1, -2).toString('dm', 4)).toBe(
        '01° 00.0000′ N, 002° 00.0000′ W',
      );
    });
    test('dms,2', () => {
      expect(new LatLon(1, -2).toString('dms', 2)).toBe(
        '01° 00′ 00.00″ N, 002° 00′ 00.00″ W',
      );
    });
    test('d,6,2', () => {
      expect(new LatLon(1, -2).toString('d', 6, 2)).toBe(
        '01.000000° N, 002.000000° W +0.00m',
      );
    });
    test('dm,4,2', () => {
      expect(new LatLon(1, -2).toString('dm', 4, 2)).toBe(
        '01° 00.0000′ N, 002° 00.0000′ W +0.00m',
      );
    });
    test('dms,2,2', () => {
      expect(new LatLon(1, -2).toString('dms', 2, 2)).toBe(
        '01° 00′ 00.00″ N, 002° 00′ 00.00″ W +0.00m',
      );
    });
    test('d6+m', () => {
      expect(new LatLon(1, -2, 99).toString('d', 6, 2)).toBe(
        '01.000000° N, 002.000000° W +99.00m',
      );
    });
    test('dm4+m', () => {
      expect(new LatLon(1, -2, 99).toString('dm', 4, 2)).toBe(
        '01° 00.0000′ N, 002° 00.0000′ W +99.00m',
      );
    });
    test('dms2+m', () => {
      expect(new LatLon(1, -2, 99).toString('dms', 2, 2)).toBe(
        '01° 00′ 00.00″ N, 002° 00′ 00.00″ W +99.00m',
      );
    });
    test('d6-m', () => {
      expect(new LatLon(1, -2, -99).toString('d', 6, 2)).toBe(
        '01.000000° N, 002.000000° W -99.00m',
      );
    });
    test('dm4-m', () => {
      expect(new LatLon(1, -2, -99).toString('dm', 4, 2)).toBe(
        '01° 00.0000′ N, 002° 00.0000′ W -99.00m',
      );
    });
    test('dms2-m', () => {
      expect(new LatLon(1, -2, -99).toString('dms', 2, 2)).toBe(
        '01° 00′ 00.00″ N, 002° 00′ 00.00″ W -99.00m',
      );
    });
    test('n', () => {
      expect(new LatLon(1, -2).toString('n')).toBe('1.0000, -2.0000');
    });
    test('n,6', () => {
      expect(new LatLon(1, -2).toString('n', 6)).toBe('1.000000, -2.000000');
    });
    test('n,6,0', () => {
      expect(new LatLon(1, -2).toString('n', 6, 0)).toBe(
        '1.000000, -2.000000 +0m',
      );
    });
    test('n,6,2', () => {
      expect(new LatLon(1, -2).toString('n', 6, 2)).toBe(
        '1.000000, -2.000000 +0.00m',
      );
    });
    test('n,6,2+h', () => {
      expect(new LatLon(1, -2, 99).toString('n', 6, 2)).toBe(
        '1.000000, -2.000000 +99.00m',
      );
    });
    test('n,6,2-h', () => {
      expect(new LatLon(1, -2, -99).toString('n', 6, 2)).toBe(
        '1.000000, -2.000000 -99.00m',
      );
    });
  });

  describe('getters/setters', () => {
    const p = new LatLon(51.47788, -0.00147, 99);
    test('get lat', () => {
      expect(p.lat).toBe(51.47788);
    });
    test('get latitude', () => {
      expect(p.latitude).toBe(51.47788);
    });
    test('get lon', () => {
      expect(p.lon).toBe(-0.00147);
    });
    test('get lng', () => {
      expect(p.lng).toBe(-0.00147);
    });
    test('get longitude', () => {
      expect(p.longitude).toBe(-0.00147);
    });
    test('get height', () => {
      expect(p.height).toBe(99);
    });
    test('set lat', () => {
      p.lat = 48.8584;
      expect(p.lat).toBe(48.8584);
    });
    test('set latitude', () => {
      p.latitude = 48.8584;
      expect(p.latitude).toBe(48.8584);
    });
    test('set lon', () => {
      p.lon = 2.2945;
      expect(p.lon).toBe(2.2945);
    });
    test('set lng', () => {
      p.lng = 2.2945;
      expect(p.lng).toBe(2.2945);
    });
    test('set longitude', () => {
      p.longitude = 2.2945;
      expect(p.longitude).toBe(2.2945);
    });
    test('set height', () => {
      p.height = 9;
      expect(p.height).toBe(9);
    });
    test('get ellipsoids', () => {
      expect(LatLon.ellipsoids).toEqual({
        WGS84: { a: 6378137, b: 6356752.314245, f: 1 / 298.257223563 },
      });
    });
    test('set lat fail text', () => {
      expect(() => {
        p.lat = 'x';
      }).toThrow(TypeError);
    });
    test('set lat fail null', () => {
      expect(() => {
        p.lat = null;
      }).toThrow(TypeError);
    });
    test('set latitude fail text', () => {
      expect(() => {
        p.latitude = 'x';
      }).toThrow(TypeError);
    });
    test('set latitude fail null', () => {
      expect(() => {
        p.latitude = null;
      }).toThrow(TypeError);
    });
    test('set lon fail text', () => {
      expect(() => {
        // @ts-expect-error testing an invalid type
        p.lon = 'x';
      }).toThrow(TypeError);
    });
    test('set lon fail null', () => {
      expect(() => {
        // @ts-expect-error testing an invalid type
        p.lon = null;
      }).toThrow(TypeError);
    });
    test('set lng fail text', () => {
      expect(() => {
        // @ts-expect-error testing an invalid type
        p.lng = 'x';
      }).toThrow(TypeError);
    });
    test('set lng fail null', () => {
      expect(() => {
        // @ts-expect-error testing an invalid type
        p.lng = null;
      }).toThrow(TypeError);
    });
    test('set longitude fail text', () => {
      expect(() => {
        // @ts-expect-error testing an invalid type
        p.longitude = 'x';
      }).toThrow(TypeError);
    });
    test('set longitude fail null', () => {
      expect(() => {
        // @ts-expect-error testing an invalid type

        p.longitude = null;
      }).toThrow(TypeError);
    });
    test('set height fail text', () => {
      expect(() => {
        // @ts-expect-error testing an invalid type
        p.height = 'x';
      }).toThrow(TypeError);
    });
    test('set height fail null', () => {
      expect(() => {
        // @ts-expect-error testing an invalid type
        p.height = null;
      }).toThrow(TypeError);
    });
  });

  describe('equals', () => {
    const p1 = new LatLon(51.47788, -0.00147);
    const p2 = new LatLon(51.47788, -0.00147);
    test('JS equals', () => {
      expect(p1).not.toBe(p2);
    });
    test('LL equals', () => {
      expect(p1.equals(p2)).toBe(true);
    });
    test('LL neq lat', () => {
      expect(p1.equals(new LatLon(0, -0.00147))).toBe(false);
    });
    test('LL neq lon', () => {
      expect(p1.equals(new LatLon(51.47788, 0))).toBe(false);
    });
    test('LL neq h', () => {
      expect(p1.equals(new LatLon(51.47788, -0.00147, 99))).toBe(false);
    });
    test('equals fail', () => {
      // @ts-expect-error testing an invalid type
      expect(() => p1.equals(null)).toThrow(TypeError);
    });
  });

  describe('cartesian', () => {
    const p = new LatLon(45, 45);
    test('toCartesian', () => {
      expect(p.toCartesian().toString()).toBe('[3194419,3194419,4487348]');
    });
    const c = new Cartesian(3194419, 3194419, 4487348);
    test('toLatLon', () => {
      expect(c.toLatLon().toString()).toBe('45.0000° N, 045.0000° E');
    });
    test('toLatLon w/ ellipse', () => {
      expect(c.toLatLon(LatLon.datums.WGS84.ellipsoid).toString()).toBe(
        '45.0000° N, 045.0000° E',
      );
    });
    test('toLatLon fail (null)', () => {
      // @ts-expect-error testing an invalid type
      expect(() => c.toLatLon(null)).toThrow(TypeError);
    });
    test('toLatLon fail (str)', () => {
      // @ts-expect-error testing an invalid type
      expect(() => c.toLatLon('WGS84')).toThrow(TypeError);
    });
  });
});
