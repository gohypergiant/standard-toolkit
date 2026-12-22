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
/* Geodesy Test Harness - latlon-spherical                            (c) Chris Veness 2014-2024  */
/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

import { afterAll, assert, beforeAll, describe, expect, test } from 'vitest';
import { getDmsSeparator, parseDms, setDmsSeparator } from './dms';
import LatLon from './latlon-spherical';

describe('latlon-spherical', () => {
  const R = 6371e3;

  let originalSeparator: string;

  beforeAll(() => {
    originalSeparator = getDmsSeparator();
    setDmsSeparator(''); // tests are easier without any DMS separator
  });

  afterAll(() => {
    setDmsSeparator(originalSeparator);
  });

  describe('@examples', () => {
    test('constructor', () => {
      expect(new LatLon(52.205, 0.119).toString()).toBe(
        '52.2050°N, 000.1190°E',
      );
    });
    test('should parse a numeric lat/lon pair', () => {
      expect(LatLon.parse(52.205, 0.119).toString()).toBe(
        '52.2050°N, 000.1190°E',
      );
    });
    test('parse p2', () => {
      expect(LatLon.parse('52.205', '0.119').toString()).toBe(
        '52.2050°N, 000.1190°E',
      );
    });
    test('parse p3', () => {
      expect(LatLon.parse('52.205, 0.119').toString()).toBe(
        '52.2050°N, 000.1190°E',
      );
    });
    test('parse p4', () => {
      expect(LatLon.parse('52°12′18.0″N', '000°07′08.4″E').toString()).toBe(
        '52.2050°N, 000.1190°E',
      );
    });
    test('parse p5', () => {
      expect(LatLon.parse('52°12′18.0″N, 000°07′08.4″E').toString()).toBe(
        '52.2050°N, 000.1190°E',
      );
    });
    test('parse p6', () => {
      expect(LatLon.parse({ lat: 52.205, lon: 0.119 }).toString()).toBe(
        '52.2050°N, 000.1190°E',
      );
    });
    test('parse p7', () => {
      expect(
        LatLon.parse({ lat: '52°12′18.0″N', lng: '000°07′08.4″E' }).toString(),
      ).toBe('52.2050°N, 000.1190°E');
    });
    test('parse p8', () => {
      expect(
        LatLon.parse({
          type: 'Point',
          coordinates: [0.119, 52.205],
        }).toString(),
      ).toBe('52.2050°N, 000.1190°E');
    });
    test('distanceTo d', () => {
      expect(
        new LatLon(52.205, 0.119)
          .distanceTo(new LatLon(48.857, 2.351))
          .toFixed(),
      ).toBe('404279');
    });
    test('distanceTo m', () => {
      expect(
        new LatLon(52.205, 0.119)
          .distanceTo(new LatLon(48.857, 2.351), 3959)
          .toFixed(1),
      ).toBe('251.2');
    });
    test('initialBearingTo', () => {
      expect(
        new LatLon(52.205, 0.119)
          .initialBearingTo(new LatLon(48.857, 2.351))
          .toFixed(1),
      ).toBe('156.2');
    });
    test('finalBearingTo', () => {
      expect(
        new LatLon(52.205, 0.119)
          .finalBearingTo(new LatLon(48.857, 2.351))
          .toFixed(1),
      ).toBe('157.9');
    });
    test('midpointTo', () => {
      expect(
        new LatLon(52.205, 0.119)
          .midpointTo(new LatLon(48.857, 2.351))
          .toString(),
      ).toBe('50.5363°N, 001.2746°E');
    });
    test('intermediatePointTo', () => {
      expect(
        new LatLon(52.205, 0.119)
          .intermediatePointTo(new LatLon(48.857, 2.351), 0.25)
          .toString(),
      ).toBe('51.3721°N, 000.7073°E');
    });
    test('destinationPoint', () => {
      expect(
        new LatLon(51.47788, -0.00147).destinationPoint(7794, 300.7).toString(),
      ).toBe('51.5136°N, 000.0983°W');
    });
    test('intersection', () => {
      expect(
        LatLon.intersection(
          new LatLon(51.8853, 0.2545),
          108.547,
          new LatLon(49.0034, 2.5735),
          32.435,
        )?.toString(),
      ).toBe('50.9078°N, 004.5084°E');
    });
    test('crossTrackDistanceTo', () => {
      expect(
        new LatLon(53.2611, -0.7972)
          .crossTrackDistanceTo(
            new LatLon(53.3206, -1.7297),
            new LatLon(53.1887, 0.1334),
          )
          .toFixed(1),
      ).toBe('-307.5');
    });
    test('alongTrackDistanceTo', () => {
      expect(
        new LatLon(53.2611, -0.7972)
          .alongTrackDistanceTo(
            new LatLon(53.3206, -1.7297),
            new LatLon(53.1887, 0.1334),
          )
          .toFixed(),
      ).toBe('62331');
    });
    test('rhumbDistanceTo', () => {
      expect(
        new LatLon(51.127, 1.338)
          .rhumbDistanceTo(new LatLon(50.964, 1.853))
          .toFixed(),
      ).toBe('40308');
    });
    test('rhumbBearingTo', () => {
      expect(
        new LatLon(51.127, 1.338)
          .rhumbBearingTo(new LatLon(50.964, 1.853))
          .toFixed(1),
      ).toBe('116.7');
    });
    test('rhumbDestinationPoint', () => {
      expect(
        new LatLon(51.127, 1.338)
          .rhumbDestinationPoint(40300, 116.7)
          .toString(),
      ).toBe('50.9642°N, 001.8530°E');
    });
    test('rhumbMidpointTo', () => {
      expect(
        new LatLon(51.127, 1.338)
          .rhumbMidpointTo(new LatLon(50.964, 1.853))
          .toString(),
      ).toBe('51.0455°N, 001.5957°E');
    });
    test('areaOf', () => {
      expect(
        LatLon.areaOf([
          new LatLon(0, 0),
          new LatLon(1, 0),
          new LatLon(0, 1),
        ]).toExponential(2),
      ).toBe('6.18e+9');
    });
    test('equals', () => {
      expect(new LatLon(52.205, 0.119).equals(new LatLon(52.205, 0.119))).toBe(
        true,
      );
    });
    const greenwich = new LatLon(51.47788, -0.00147);
    test('toString d', () => {
      expect(greenwich.toString()).toBe('51.4779°N, 000.0015°W');
    });
    test('toString dms', () => {
      expect(greenwich.toString('dms', 2)).toBe(
        '51°28′40.37″N, 000°00′05.29″W',
      );
    });
    test('toString lat,lon', () => {
      expect(greenwich.toString('n').split(',')).toEqual([
        '51.4779',
        '-0.0015',
      ]);
    });
  });

  describe('constructor with strings', () => {
    test('distanceTo d', () => {
      expect(
        // @ts-expect-error testing an invalid type
        new LatLon('52.205', '0.119')
          // @ts-expect-error testing an invalid type
          .distanceTo(new LatLon('48.857', '2.351'))
          .toFixed(),
      ).toBe('404279');
    });
  });

  describe('constructor fail', () => {
    test('non-numeric lat fail', () => {
      // @ts-expect-error testing an invalid type
      expect(() => new LatLon('x', 0)).toThrow(
        new TypeError('invalid lat ‘x’'),
      );
    });
    test('non-numeric lon fail', () => {
      // @ts-expect-error testing an invalid type
      expect(() => new LatLon(0, 'x')).toThrow(
        new TypeError('invalid lon ‘x’'),
      );
    });
  });

  describe('parse fail', () => {
    test('empty', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.parse()).toThrow(
        new TypeError('invalid (empty) point'),
      );
    });
    test('circular object reports the invalid point error, not a JSON error', () => {
      const circular: Record<string, unknown> = {};
      circular.self = circular;

      expect(() => LatLon.parse(circular as never)).toThrow(
        new TypeError('invalid point ‘[object Object]’'),
      );
    });
    test('single arg num', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.parse(1)).toThrow(new TypeError('invalid point ‘1’'));
    });
    test('invalid comma arg', () => {
      expect(() => LatLon.parse('cam', 'bridge')).toThrow(
        new TypeError('invalid point ‘cam,bridge’'),
      );
    });
    test('single arg str', () => {
      expect(() => LatLon.parse('cambridge')).toThrow(
        new TypeError('invalid point ‘cambridge’'),
      );
    });
    test('invalid object 1', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.parse({ y: 51.47788, x: -0.00147 })).toThrow(
        new TypeError('invalid point ‘{"y":51.47788,"x":-0.00147}’'),
      );
    });
    test('invalid object 2', () => {
      expect(() => LatLon.parse({ lat: 'y', lon: 'x' })).toThrow(
        new TypeError('invalid point ‘{"lat":"y","lon":"x"}’'),
      );
    });
    test('should reject a null first argument', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.parse(null)).toThrow(
        new TypeError('invalid (null) point'),
      );
    });
    test('null 2', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.parse(null, null)).toThrow(
        new TypeError('invalid (null) point'),
      );
    });
    test('null 3', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.parse(1.23, null)).toThrow(
        new TypeError('invalid (null) point'),
      );
    });
  });

  describe('getters/setters', () => {
    const latProps = ['lat', 'latitude'] as const;
    const lonProps = ['lon', 'lng', 'longitude'] as const;

    describe.each(latProps)('%s', (prop) => {
      test('set from DMS string', () => {
        const p = new LatLon(0, 0);
        // @ts-expect-error setter is typed as number but accepts DMS strings
        p[prop] = '52° 12′ 18″ N';
        expect(p.toString('dms')).toBe('52°12′18″N, 000°00′00″E');
      });
      test('set from number', () => {
        const p = new LatLon(0, 0);
        p[prop] = 52.205;
        expect(p[prop]).toBe(52.205);
      });
    });

    describe.each(lonProps)('%s', (prop) => {
      test('set from DMS string', () => {
        const p = new LatLon(0, 0);
        // @ts-expect-error setter is typed as number but accepts DMS strings
        p[prop] = '000° 07′ 08″ E';
        expect(p.toString('dms')).toBe('00°00′00″N, 000°07′08″E');
      });
      test('set from number', () => {
        const p = new LatLon(0, 0);
        p[prop] = 0.119;
        expect(p[prop]).toBe(0.119);
      });
    });

    test('metresToKm', () => {
      expect(1 / LatLon.metresToKm).toBe(1000);
    });
    test('metresToMiles', () => {
      expect(1 / LatLon.metresToMiles).toBe(1609.344);
    });
    test('metresToNauticalMiles', () => {
      expect(1 / LatLon.metresToNauticalMiles).toBe(1852);
    });
  });

  describe('setters (fail)', () => {
    describe.each(['lat', 'latitude', 'lon', 'lng', 'longitude'] as const)(
      '%s',
      (prop) => {
        test('should reject non-numeric text', () => {
          const p = new LatLon(0, 0);
          expect(() => {
            // @ts-expect-error testing an invalid type
            p[prop] = 'xxx';
          }).toThrow(new TypeError(`invalid ${prop} ‘xxx’`));
        });
        test('null', () => {
          const p = new LatLon(0, 0);
          expect(() => {
            // @ts-expect-error testing an invalid type
            p[prop] = null;
          }).toThrow(new TypeError(`invalid ${prop} ‘null’`));
        });
      },
    );
  });

  describe('toString', () => {
    const btTower = new LatLon(51.52147, -0.138833);
    test('default', () => {
      expect(btTower.toString()).toBe('51.5215°N, 000.1388°W');
    });
    test('d,6', () => {
      expect(btTower.toString('d', 6)).toBe('51.521470°N, 000.138833°W');
    });
    test('dm,4', () => {
      expect(btTower.toString('dm', 4)).toBe('51°31.2882′N, 000°08.3300′W');
    });
    test('dms,2', () => {
      expect(btTower.toString('dms', 2)).toBe('51°31′17.29″N, 000°08′19.80″W');
    });
    test('n', () => {
      expect(btTower.toString('n')).toBe('51.5215,-0.1388');
    });
    test('n,6', () => {
      expect(btTower.toString('n', 6)).toBe('51.521470,-0.138833');
    });
    test('should throw RangeError for an unknown format', () => {
      // @ts-expect-error testing an invalid type
      expect(() => btTower.toString('x', 6)).toThrow(
        new RangeError('invalid format ‘x’'),
      );
    });
    test.each(['D', 'DMS', '', 'toString', 'constructor'])(
      'should reject invalid format %j',
      (format) => {
        // @ts-expect-error testing an invalid type
        expect(() => btTower.toString(format)).toThrow(
          new RangeError(`invalid format ‘${format}’`),
        );
      },
    );
  });

  describe('alternate point formats', () => {
    const cambg = LatLon.parse({ lat: 52.205, lon: 0.119 });
    test('distance {lat,lon}', () => {
      expect(cambg.distanceTo({ lat: 48.857, lon: 2.351 }).toPrecision(4)).toBe(
        '4.043e+5',
      );
    });
    test('distance {lat,lng}', () => {
      expect(cambg.distanceTo({ lat: 48.857, lng: 2.351 }).toPrecision(4)).toBe(
        '4.043e+5',
      );
    });
    test('distance {latitude,longitude}', () => {
      expect(
        cambg.distanceTo({ latitude: 48.857, longitude: 2.351 }).toPrecision(4),
      ).toBe('4.043e+5');
    });
    test('distance GeoJSON', () => {
      expect(
        cambg
          .distanceTo({ type: 'Point', coordinates: [2.351, 48.857] })
          .toPrecision(4),
      ).toBe('4.043e+5');
    });
    test('distance {x,y} fails', () => {
      // @ts-expect-error testing an invalid type
      expect(() => cambg.distanceTo({ x: 48.857, y: 2.351 })).toThrow(
        new TypeError('invalid point ‘{"x":48.857,"y":2.351}’'),
      );
    });
    test('distance "d"', () => {
      expect(cambg.distanceTo('48.857, 2.351').toPrecision(4)).toBe('4.043e+5');
    });
    test('distance "dms"', () => {
      expect(
        cambg.distanceTo('48°51′25.2″N, 002°21′03.6″E').toPrecision(4),
      ).toBe('4.043e+5');
    });
    test('object (fail)', () => {
      // @ts-expect-error testing an invalid type
      expect(() => cambg.distanceTo({ x: 48.857, y: 2.351 })).toThrow(
        new TypeError('invalid point ‘{"x":48.857,"y":2.351}’'),
      );
    });
    test('string (fail)', () => {
      expect(() => cambg.distanceTo('paris')).toThrow(
        new TypeError('invalid point ‘paris’'),
      );
    });
  });

  describe('dist/brng/dest', () => {
    const cambg = new LatLon(52.205, 0.119);
    const paris = new LatLon(48.857, 2.351);
    test('should compute the great-circle distance', () => {
      expect(cambg.distanceTo(paris).toPrecision(4)).toBe('4.043e+5');
    });
    test('distance (miles)', () => {
      expect(cambg.distanceTo(paris, 3959).toPrecision(4)).toBe('251.2');
    });
    test('initial bearing', () => {
      expect(cambg.initialBearingTo(paris).toFixed(1)).toBe('156.2');
    });
    test('final bearing', () => {
      expect(cambg.finalBearingTo(paris).toFixed(1)).toBe('157.9');
    });
    test('initial brng coinc', () => {
      expect(cambg.initialBearingTo(cambg)).toBeNaN();
    });
    test('final brng coinc', () => {
      expect(cambg.finalBearingTo(cambg)).toBeNaN();
    });
    test('bearing (reverse)', () => {
      expect(paris.initialBearingTo(cambg).toFixed(1)).toBe('337.9');
    });
    test('midpoint', () => {
      expect(cambg.midpointTo(paris).toString()).toBe('50.5363°N, 001.2746°E');
    });
    test('int.point', () => {
      expect(cambg.intermediatePointTo(paris, 0.25).toString()).toBe(
        '51.3721°N, 000.7073°E',
      );
    });
    test('int.point coinc', () => {
      expect(cambg.intermediatePointTo(cambg, 0.25).toString()).toBe(
        '52.2050°N, 000.1190°E',
      );
    });
    const greenwich = new LatLon(51.47788, -0.00147);
    const dist = 7794;
    const brng = 300.7;
    test('destination', () => {
      expect(greenwich.destinationPoint(dist, brng).toString()).toBe(
        '51.5136°N, 000.0983°W',
      );
    });
    test('destination r', () => {
      expect(greenwich.destinationPoint(dist, brng, 6371e3).toString()).toBe(
        '51.5136°N, 000.0983°W',
      );
    });
  });

  describe('dist/brng/dest fails', () => {
    const cambg = new LatLon(52.205, 0.119);
    const paris = new LatLon(48.857, 2.351);
    test('distance (fail p, empty object)', () => {
      expect(() => cambg.distanceTo({})).toThrow(
        new TypeError('invalid point ‘{}’'),
      );
    });
    test('distance (fail p, string)', () => {
      expect(() => cambg.distanceTo('paris')).toThrow(
        new TypeError('invalid point ‘paris’'),
      );
    });
    test('distance (fail r)', () => {
      // @ts-expect-error testing an invalid type
      expect(() => cambg.distanceTo(paris, 'xxx')).toThrow(
        new TypeError('invalid radius ‘xxx’'),
      );
    });
    test('init brng (fail)', () => {
      expect(() => cambg.initialBearingTo('paris')).toThrow(
        new TypeError('invalid point ‘paris’'),
      );
    });
    test('final brng (fail)', () => {
      expect(() => cambg.finalBearingTo('paris')).toThrow(
        new TypeError('invalid point ‘paris’'),
      );
    });
    test('midpoint (fail)', () => {
      expect(() => cambg.midpointTo('paris')).toThrow(
        new TypeError('invalid point ‘paris’'),
      );
    });
    test('int.point (fail)', () => {
      expect(() => cambg.intermediatePointTo('paris', 0.5)).toThrow(
        new TypeError('invalid point ‘paris’'),
      );
    });
    test('dest’n (fail dist)', () => {
      // @ts-expect-error testing an invalid type
      expect(() => cambg.destinationPoint('far away', 0)).toThrow(
        new TypeError('invalid distance ‘far away’'),
      );
    });
    test('dest’n (fail brng)', () => {
      // @ts-expect-error testing an invalid type
      expect(() => cambg.destinationPoint(99, 'over there')).toThrow(
        new TypeError('invalid bearing ‘over there’'),
      );
    });
    test('dest’n (fail rad)', () => {
      // @ts-expect-error testing an invalid type
      expect(() => cambg.destinationPoint(99, 0, 'huge')).toThrow(
        new TypeError('invalid radius ‘huge’'),
      );
    });
  });

  describe('intersection', () => {
    const N = 0;
    const E = 90;
    const S = 180;
    const W = 270;
    test('toward 1,1 N,E nearest', () => {
      expect(
        LatLon.intersection(
          new LatLon(0, 1),
          N,
          new LatLon(1, 0),
          E,
        )?.toString(),
      ).toBe('00.9998°N, 001.0000°E');
    });
    test('toward 1,1 E,N nearest', () => {
      expect(
        LatLon.intersection(
          new LatLon(1, 0),
          E,
          new LatLon(0, 1),
          N,
        )?.toString(),
      ).toBe('00.9998°N, 001.0000°E');
    });
    test('toward 1,1 N,E antipodal', () => {
      expect(
        LatLon.intersection(new LatLon(2, 1), N, new LatLon(1, 0), E),
      ).toBeNull();
    });
    test('toward/away 1,1 N,W antipodal', () => {
      expect(
        LatLon.intersection(new LatLon(0, 1), N, new LatLon(1, 0), W),
      ).toBeNull();
    });
    test('toward/away 1,1 W,N antipodal', () => {
      expect(
        LatLon.intersection(new LatLon(1, 0), W, new LatLon(0, 1), N),
      ).toBeNull();
    });
    test('toward/away 1,1 S,E antipodal', () => {
      expect(
        LatLon.intersection(new LatLon(0, 1), S, new LatLon(1, 0), E),
      ).toBeNull();
    });
    test('toward/away 1,1 E,S antipodal', () => {
      expect(
        LatLon.intersection(new LatLon(1, 0), E, new LatLon(0, 1), S),
      ).toBeNull();
    });
    test('away 1,1 S,W antipodal', () => {
      expect(
        LatLon.intersection(
          new LatLon(0, 1),
          S,
          new LatLon(1, 0),
          W,
        )?.toString(),
      ).toBe('00.9998°S, 179.0000°W');
    });
    test('away 1,1 W,S antipodal', () => {
      expect(
        LatLon.intersection(
          new LatLon(1, 0),
          W,
          new LatLon(0, 1),
          S,
        )?.toString(),
      ).toBe('00.9998°S, 179.0000°W');
    });

    test('1E/90E N,E antipodal', () => {
      expect(
        LatLon.intersection(new LatLon(0, 1), N, new LatLon(1, 90), E),
      ).toBeNull();
    });
    test('1E/90E N,E nearest', () => {
      expect(
        LatLon.intersection(
          new LatLon(0, 1),
          N,
          new LatLon(1, 92),
          E,
        )?.toString(),
      ).toBe('00.0175°N, 179.0000°W');
    });

    test('brng+end 1a', () => {
      expect(() =>
        LatLon.intersection(
          new LatLon(1, 0),
          // @ts-expect-error testing an invalid type
          new LatLon(1, 3),
          new LatLon(2, 2),
          S,
        ),
      ).toThrow(new TypeError('invalid brng1 ‘01.0000°N, 003.0000°E’'));
    });
    test('brng+end 1b', () => {
      expect(() =>
        LatLon.intersection(
          new LatLon(2, 2),
          S,
          new LatLon(1, 0),
          // @ts-expect-error testing an invalid type
          new LatLon(1, 3),
        ),
      ).toThrow(new TypeError('invalid brng2 ‘01.0000°N, 003.0000°E’'));
    });

    test('coincident', () => {
      expect(
        LatLon.intersection(
          new LatLon(1, 1),
          N,
          new LatLon(1, 1),
          E,
        )?.toString(),
      ).toBe('01.0000°N, 001.0000°E');
    });

    const stn = new LatLon(51.8853, 0.2545);
    const cdg = new LatLon(49.0034, 2.5735);
    test('stn-cdg-bxl', () => {
      expect(LatLon.intersection(stn, 108.547, cdg, 32.435)?.toString()).toBe(
        '50.9078°N, 004.5084°E',
      );
    });

    test('bad point 1', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.intersection(false, N, new LatLon(1, 0), E)).toThrow(
        new TypeError('invalid point ‘false’'),
      );
    });
    test('bad point 2', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.intersection(new LatLon(0, 1), N, false, E)).toThrow(
        new TypeError('invalid point ‘false’'),
      );
    });
    test('int’n (fail 1)', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.intersection(null, 'n', null, 's')).toThrow(
        new TypeError('invalid (null) point'),
      );
    });
    test('int’n (fail 2)', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.intersection(stn, 'n', null, 's')).toThrow(
        new TypeError('invalid (null) point'),
      );
    });
    test('int’n (fail 3)', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.intersection(stn, 'n', cdg, 's')).toThrow(
        new TypeError('invalid brng1 ‘n’'),
      );
    });
    test('int’n (fail 4)', () => {
      // @ts-expect-error testing an invalid type
      expect(() => LatLon.intersection(stn, 0, cdg, 's')).toThrow(
        new TypeError('invalid brng2 ‘s’'),
      );
    });
    test('rounding errors', () => {
      expect(
        LatLon.intersection(
          new LatLon(51, 0),
          120,
          new LatLon(50, 0),
          60,
        )?.toString(),
      ).toBe('50.4921°N, 001.3612°E');
    });
    test('rounding: φ3 requires clamp #71', () => {
      expect(
        LatLon.intersection(
          new LatLon(-77.6966041375563, 18.28125),
          179.99999999999994,
          new LatLon(89, 180),
          180,
        )?.toString(),
      ).toBe('90.0000°S, 163.9902°W');
    });
  });

  describe('cross-track / along-track', () => {
    test('cross-track p', () => {
      expect(
        new LatLon(10, 1)
          .crossTrackDistanceTo(new LatLon(0, 0), new LatLon(0, 2))
          .toPrecision(4),
      ).toBe('-1.112e+6');
    });

    const bradwell = new LatLon(53.3206, -1.7297);
    const dunham = new LatLon(53.2611, -0.7972);
    const partney = new LatLon(53.1887, 0.1334);
    test('cross-track', () => {
      expect(
        dunham.crossTrackDistanceTo(bradwell, partney).toPrecision(4),
      ).toBe('-307.5');
    });
    test('cross-track (fail start)', () => {
      expect(() =>
        // @ts-expect-error testing an invalid type
        new LatLon(10, 1).crossTrackDistanceTo(null, new LatLon(0, 2)),
      ).toThrow(new TypeError('invalid (null) point'));
    });
    test('cross-track (fail end)', () => {
      expect(() =>
        // @ts-expect-error testing an invalid type
        new LatLon(10, 1).crossTrackDistanceTo(new LatLon(0, 0), null),
      ).toThrow(new TypeError('invalid (null) point'));
    });
    test('along-track', () => {
      expect(
        dunham.alongTrackDistanceTo(bradwell, partney).toPrecision(4),
      ).toBe('6.233e+4');
    });

    test('cross-track NE', () => {
      expect(
        new LatLon(1, 1)
          .crossTrackDistanceTo(new LatLon(0, 0), new LatLon(0, 2))
          .toPrecision(4),
      ).toBe('-1.112e+5');
    });
    test('cross-track SE', () => {
      expect(
        new LatLon(-1, 1)
          .crossTrackDistanceTo(new LatLon(0, 0), new LatLon(0, 2))
          .toPrecision(4),
      ).toBe('1.112e+5');
    });
    test('cross-track SW?', () => {
      expect(
        new LatLon(-1, -1)
          .crossTrackDistanceTo(new LatLon(0, 0), new LatLon(0, 2))
          .toPrecision(4),
      ).toBe('1.112e+5');
    });
    test('cross-track NW?', () => {
      expect(
        new LatLon(1, -1)
          .crossTrackDistanceTo(new LatLon(0, 0), new LatLon(0, 2))
          .toPrecision(4),
      ).toBe('-1.112e+5');
    });

    test('along-track NE', () => {
      expect(
        new LatLon(1, 1)
          .alongTrackDistanceTo(new LatLon(0, 0), new LatLon(0, 2))
          .toPrecision(4),
      ).toBe('1.112e+5');
    });
    test('along-track SE', () => {
      expect(
        new LatLon(-1, 1)
          .alongTrackDistanceTo(new LatLon(0, 0), new LatLon(0, 2))
          .toPrecision(4),
      ).toBe('1.112e+5');
    });
    test('along-track SW', () => {
      expect(
        new LatLon(-1, -1)
          .alongTrackDistanceTo(new LatLon(0, 0), new LatLon(0, 2))
          .toPrecision(4),
      ).toBe('-1.112e+5');
    });
    test('along-track NW', () => {
      expect(
        new LatLon(1, -1)
          .alongTrackDistanceTo(new LatLon(0, 0), new LatLon(0, 2))
          .toPrecision(4),
      ).toBe('-1.112e+5');
    });

    test('cross-track coinc', () => {
      expect(
        new LatLon(10, 0).crossTrackDistanceTo(
          new LatLon(10, 0),
          new LatLon(0, 2),
        ),
      ).toBe(0);
    });
    test('along-track coinc', () => {
      expect(
        new LatLon(10, 0).alongTrackDistanceTo(
          new LatLon(10, 0),
          new LatLon(0, 2),
        ),
      ).toBe(0);
    });
    test('cross-track (fail start, null)', () => {
      expect(() =>
        // @ts-expect-error testing an invalid type
        new LatLon(0, 0).crossTrackDistanceTo(null, 0),
      ).toThrow(new TypeError('invalid (null) point'));
    });
    test('cross-track (fail end, text)', () => {
      expect(() =>
        new LatLon(0, 0).crossTrackDistanceTo(new LatLon(0, 0), 'x'),
      ).toThrow(new TypeError('invalid point ‘x’'));
    });
    test('along-track (fail start, null)', () => {
      expect(() =>
        // @ts-expect-error testing an invalid type
        new LatLon(0, 0).alongTrackDistanceTo(null, 0),
      ).toThrow(new TypeError('invalid (null) point'));
    });
    test('along-track (fail end, text)', () => {
      expect(() =>
        new LatLon(0, 0).alongTrackDistanceTo(new LatLon(0, 0), 'x'),
      ).toThrow(new TypeError('invalid point ‘x’'));
    });
  });

  describe('maxLatitude / crossingParallels', () => {
    test('clairaut 0°', () => {
      expect(new LatLon(0, 0).maxLatitude(0)).toBe(90);
    });
    test('clairaut 1°', () => {
      expect(new LatLon(0, 0).maxLatitude(1)).toBe(89);
    });
    test('clairaut 90°', () => {
      expect(new LatLon(0, 0).maxLatitude(90)).toBe(0);
    });

    const parallels = LatLon.crossingParallels(
      new LatLon(0, 0),
      new LatLon(60, 30),
      30,
    );
    test('parallels 1', () => {
      assert(parallels, 'expected the great circle to reach 30°N');
      expect(new LatLon(30, parallels.lon1).toString('dms')).toBe(
        '30°00′00″N, 009°35′39″E',
      );
    });
    test('parallels 2', () => {
      assert(parallels, 'expected the great circle to reach 30°N');
      expect(new LatLon(30, parallels.lon2).toString('dms')).toBe(
        '30°00′00″N, 170°24′21″E',
      );
    });
    test('parallels -', () => {
      expect(
        LatLon.crossingParallels(new LatLon(0, 0), new LatLon(10, 60), 60),
      ).toBeNull();
    });
    test('parallels coinc', () => {
      expect(
        LatLon.crossingParallels(new LatLon(0, 0), new LatLon(0, 0), 0),
      ).toBeNull();
    });
  });

  describe('area (polygon-based)', () => {
    const polyTriangle = [new LatLon(1, 1), new LatLon(2, 1), new LatLon(1, 2)];
    const polyTriangleClosed = [...polyTriangle, new LatLon(1, 1)];
    const polySquareCw = [
      new LatLon(1, 1),
      new LatLon(2, 1),
      new LatLon(2, 2),
      new LatLon(1, 2),
    ];
    const polySquareCcw = [
      new LatLon(1, 1),
      new LatLon(1, 2),
      new LatLon(2, 2),
      new LatLon(2, 1),
    ];
    const polyOctant = [
      new LatLon(0, Number.EPSILON),
      new LatLon(90, 0),
      new LatLon(0, 90 - Number.EPSILON),
    ];
    const polyOctantS = [
      new LatLon(-Number.EPSILON, Number.EPSILON),
      new LatLon(90, 0),
      new LatLon(-Number.EPSILON, 90 - Number.EPSILON),
    ];
    const polyQuadrant = [
      new LatLon(Number.EPSILON, Number.EPSILON),
      new LatLon(90, Number.EPSILON),
      new LatLon(Number.EPSILON, 180 - Number.EPSILON),
      new LatLon(Number.EPSILON, 90),
    ];
    const polyHemiE = [
      new LatLon(Number.EPSILON, Number.EPSILON),
      new LatLon(90 - Number.EPSILON, 0),
      new LatLon(90 - Number.EPSILON, 180),
      new LatLon(Number.EPSILON, 180),
      new LatLon(-Number.EPSILON, 180),
      new LatLon(-90 + Number.EPSILON, 180),
      new LatLon(-90 + Number.EPSILON, 0),
      new LatLon(-Number.EPSILON, Number.EPSILON),
    ];
    const polyPole = [
      new LatLon(89, 0),
      new LatLon(89, 120),
      new LatLon(89, -120),
    ];
    const polyConcave = [
      new LatLon(1, 1),
      new LatLon(5, 1),
      new LatLon(5, 3),
      new LatLon(1, 3),
      new LatLon(3, 2),
    ];

    test('should compute the area of an open triangle', () => {
      expect(LatLon.areaOf(polyTriangle).toFixed(0)).toBe('6181527888');
    });
    test('triangle area radius', () => {
      expect(LatLon.areaOf(polyTriangle, 6371e3).toFixed(0)).toBe('6181527888');
    });
    test('triangle area closed', () => {
      expect(LatLon.areaOf(polyTriangleClosed).toFixed(0)).toBe('6181527888');
    });
    test('should give a closed square the same area as the open one', () => {
      expect(LatLon.areaOf([...polySquareCw, new LatLon(1, 1)])).toBe(
        LatLon.areaOf(polySquareCw),
      );
    });
    test('should scale area with the square of the radius', () => {
      expect(
        LatLon.areaOf(polyTriangle, 2 * 6371e3) / LatLon.areaOf(polyTriangle),
      ).toBeCloseTo(4, 10);
    });
    test('areaOf leaves a closed polygon unmodified', () => {
      const closed = [...polyTriangleClosed];
      LatLon.areaOf(closed);
      expect(closed).toEqual(polyTriangleClosed);
    });
    test('should give a south-pole polygon the mirrored north-pole area', () => {
      const polyPoleS = [
        new LatLon(-89, 0),
        new LatLon(-89, 120),
        new LatLon(-89, -120),
      ];
      expect(LatLon.areaOf(polyPoleS).toFixed(0)).toBe(
        LatLon.areaOf(polyPole).toFixed(0),
      );
    });
    test('should give a closed pole polygon the same area as the open one', () => {
      expect(LatLon.areaOf([...polyPole, new LatLon(89, 0)])).toBeCloseTo(
        LatLon.areaOf(polyPole),
        0,
      );
    });
    test('areaOf leaves an open polygon unmodified', () => {
      const poly = [new LatLon(1, 1), new LatLon(2, 1), new LatLon(1, 2)];
      const snapshot = [...poly];
      LatLon.areaOf(poly);
      expect(poly).toEqual(snapshot);
    });
    test('square cw area', () => {
      expect(LatLon.areaOf(polySquareCw).toFixed(0)).toBe('12360230987');
    });
    test('square ccw area', () => {
      expect(LatLon.areaOf(polySquareCcw).toFixed(0)).toBe('12360230987');
    });
    test('octant area', () => {
      expect(LatLon.areaOf(polyOctant).toFixed(1)).toBe(
        ((Math.PI * R * R) / 2).toFixed(1),
      );
    });
    test('super-octant area', () => {
      expect(LatLon.areaOf(polyOctantS).toFixed(1)).toBe(
        ((Math.PI * R * R) / 2).toFixed(1),
      );
    });
    test('quadrant area', () => {
      expect(LatLon.areaOf(polyQuadrant)).toBe(Math.PI * R * R);
    });
    test('hemisphere area', () => {
      expect(LatLon.areaOf(polyHemiE).toFixed(1)).toBe(
        (2 * Math.PI * R * R).toFixed(1),
      );
    });
    test('pole area', () => {
      expect(LatLon.areaOf(polyPole).toFixed(0)).toBe('16063139192');
    });
    test('concave area', () => {
      expect(LatLon.areaOf(polyConcave).toFixed(0)).toBe('74042699236');
    });
    test('empty polygon', () => {
      expect(() => LatLon.areaOf([])).toThrow(
        new TypeError('invalid polygon: no vertex at index 0'),
      );
    });
    test('single-point polygon', () => {
      const polySingle = [new LatLon(1, 1)];

      expect(() => LatLon.areaOf(polySingle)).toThrow(
        new TypeError('invalid polygon: no vertex at index 1'),
      );
      expect(polySingle).toHaveLength(1); // not left modified
    });
  });

  describe('Ed Williams', () => {
    // www.edwilliams.org/avform.htm
    const lax = new LatLon(parseDms('33° 57′N'), parseDms('118° 24′W'));
    const jfk = new LatLon(parseDms('40° 38′N'), parseDms('073° 47′W'));
    const r = (180 * 60) / Math.PI; // earth radius in nautical miles
    test('distance nm', () => {
      expect(lax.distanceTo(jfk, r).toPrecision(4)).toBe('2144');
    });
    test('bearing', () => {
      expect(lax.initialBearingTo(jfk).toPrecision(2)).toBe('66');
    });
    test('intermediate 100nm', () => {
      expect(lax.intermediatePointTo(jfk, 100 / 2144).toString('dm', 0)).toBe(
        '34°37′N, 116°33′W',
      );
    });
    const d = new LatLon(parseDms('34:30N'), parseDms('116:30W'));
    test('cross-track', () => {
      expect(d.crossTrackDistanceTo(lax, jfk, r).toPrecision(5)).toBe('7.4523');
    });
    test('along-track', () => {
      expect(d.alongTrackDistanceTo(lax, jfk, r).toPrecision(5)).toBe('99.588');
    });
    test('intermediate 0.4', () => {
      expect(lax.intermediatePointTo(jfk, 0.4).toString('dm', 3)).toBe(
        '38°40.167′N, 101°37.570′W',
      );
    });
    const reo = new LatLon(parseDms('42.600N'), parseDms('117.866W'));
    const bke = new LatLon(parseDms('44.840N'), parseDms('117.806W'));
    test('intersection', () => {
      expect(LatLon.intersection(reo, 51, bke, 137)?.toString('d', 3)).toBe(
        '43.572°N, 116.189°W',
      );
    });
  });

  describe('rhumb lines', () => {
    const dov = new LatLon(51.127, 1.338);
    const cal = new LatLon(50.964, 1.853);
    test('should compute the rhumb-line distance', () => {
      expect(dov.rhumbDistanceTo(cal).toPrecision(4)).toBe('4.031e+4');
    });
    test('distance r', () => {
      expect(dov.rhumbDistanceTo(cal, 6371e3).toPrecision(4)).toBe('4.031e+4');
    });
    test('dist E-W (Δψ < 10⁻¹²)', () => {
      expect(
        new LatLon(1, -1).rhumbDistanceTo(new LatLon(1, 1)).toPrecision(4),
      ).toBe('2.224e+5');
    });
    test('dist @ -90° (Δψ → ∞)', () => {
      expect(
        new LatLon(-90, 0).rhumbDistanceTo(new LatLon(0, 0)).toPrecision(4),
      ).toBe('1.001e+7');
    });
    test('distance dateline E-W', () => {
      expect(
        new LatLon(1, -179).rhumbDistanceTo(new LatLon(1, 179)).toFixed(6),
      ).toBe(new LatLon(1, 1).rhumbDistanceTo(new LatLon(1, -1)).toFixed(6));
    });
    test('distance dateline W-E is symmetric', () => {
      expect(
        new LatLon(1, 179).rhumbDistanceTo(new LatLon(1, -179)).toFixed(6),
      ).toBe(
        new LatLon(1, -179).rhumbDistanceTo(new LatLon(1, 179)).toFixed(6),
      );
    });
    test('distance err', () => {
      // @ts-expect-error testing an invalid type
      expect(() => dov.rhumbDistanceTo(false)).toThrow(
        new TypeError('invalid point ‘false’'),
      );
    });
    test('bearing', () => {
      expect(dov.rhumbBearingTo(cal).toFixed(1)).toBe('116.7');
    });
    test('bearing dateline W', () => {
      expect(new LatLon(1, -179).rhumbBearingTo(new LatLon(1, 179))).toBe(270);
    });
    test('bearing dateline E', () => {
      expect(new LatLon(1, 179).rhumbBearingTo(new LatLon(1, -179))).toBe(90);
    });
    test('bearing coincident', () => {
      expect(dov.rhumbBearingTo(dov)).toBeNaN();
    });
    test('bearing err', () => {
      // @ts-expect-error testing an invalid type
      expect(() => dov.rhumbBearingTo(false)).toThrow(
        new TypeError('invalid point ‘false’'),
      );
    });
    test('dest’n', () => {
      expect(dov.rhumbDestinationPoint(40310, 116.7).toString()).toBe(
        '50.9641°N, 001.8531°E',
      );
    });
    test('dest’n r', () => {
      expect(dov.rhumbDestinationPoint(40310, 116.7, 6371e3).toString()).toBe(
        '50.9641°N, 001.8531°E',
      );
    });
    test('dest’n E', () => {
      expect(
        new LatLon(1, 1).rhumbDestinationPoint(111178, 90).toString(),
      ).toBe('01.0000°N, 002.0000°E');
    });
    test('dest’n dateline E', () => {
      expect(
        new LatLon(1, 179).rhumbDestinationPoint(222356, 90).toString(),
      ).toBe('01.0000°N, 179.0000°W');
    });
    test('dest’n dateline W', () => {
      expect(
        new LatLon(1, -179).rhumbDestinationPoint(222356, 270).toString(),
      ).toBe('01.0000°N, 179.0000°E');
    });
    test('dest’n past the north pole normalises latitude', () => {
      const dest = new LatLon(80, 0).rhumbDestinationPoint(2_500_000, 0);
      const overshootDeg = 80 + (2_500_000 / 6371e3) * (180 / Math.PI);

      expect(dest.lat).toBeLessThanOrEqual(90);
      expect(dest.lat).toBeCloseTo(180 - overshootDeg, 6);
    });
    test('midpoint dateline E to W', () => {
      expect(
        new LatLon(1, 178).rhumbMidpointTo(new LatLon(1, -179)).toString(),
      ).toBe('01.0000°N, 179.5000°E');
    });
    test('midpoint', () => {
      expect(dov.rhumbMidpointTo(cal).toString()).toBe('51.0455°N, 001.5957°E');
    });
    test('midpoint dateline', () => {
      expect(
        new LatLon(1, -179).rhumbMidpointTo(new LatLon(1, 178)).toString(),
      ).toBe('01.0000°N, 179.5000°E');
    });
    test('midpoint err', () => {
      // @ts-expect-error testing an invalid type
      expect(() => dov.rhumbMidpointTo(false)).toThrow(
        new TypeError('invalid point ‘false’'),
      );
    });
  });

  describe('equals / toGeoJSON', () => {
    test('equals true', () => {
      expect(new LatLon(52.205, 0.119).equals(new LatLon(52.205, 0.119))).toBe(
        true,
      );
    });
    test('equals false', () => {
      expect(new LatLon(52.206, 0.119).equals(new LatLon(52.205, 0.119))).toBe(
        false,
      );
    });
    test('equals (fail)', () => {
      expect(() => new LatLon(52.205, 0.119).equals('cambg')).toThrow(
        new TypeError('invalid point ‘cambg’'),
      );
    });
    test('toGeoJSON', () => {
      expect(new LatLon(52.205, 0.119).toGeoJSON()).toEqual({
        type: 'Point',
        coordinates: [0.119, 52.205],
      });
    });
  });
});
