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

import { describe, expect, it } from 'vitest';
import Mgrs, { LatLon, Utm } from './mgrs';

describe('utm/mgrs', () => {
  const test = it; // just an alias

  // useful for manual checks: www.rcn.montana.edu/resources/converter.aspx

  describe('@examples UTM', () => {
    test('constructor', () => {
      expect(new Utm(31, 'N', 448251, 5411932).toString()).toBe(
        '31 N 448251 5411932',
      );
    });

    test('toLatLon', () => {
      expect(
        new Utm(31, 'N', 448251.795, 5411932.678).toLatLon().toString(),
      ).toBe('48.8582° N, 002.2945° E');
    });

    test('parse', () => {
      expect(Utm.parse('31 N 448251 5411932').toString()).toBe(
        '31 N 448251 5411932',
      );
    });

    test('toString', () => {
      // @ts-expect-error testing an invalid type accepted at runtime
      expect(new Utm('31', 'N', 448251, 5411932).toString(4)).toBe(
        '31 N 448251.0000 5411932.0000',
      );
    });

    test('README', () => {
      expect(
        Utm.parse('48 N 377298.745 1483034.794').toLatLon().toUtm().toString(3),
      ).toBe('48 N 377298.745 1483034.794');
    });
  });

  describe('@examples MGRS', () => {
    test('constructor', () => {
      expect(new Mgrs(31, 'U', 'D', 'Q', 48251, 11932).toString()).toBe(
        '31U DQ 48251 11932',
      );
    });

    test('toUtm', () => {
      expect(Mgrs.parse('31U DQ 48251 11932').toUtm().toString()).toBe(
        '31 N 448251 5411932',
      );
    });

    test('parse', () => {
      expect(Mgrs.parse('31U DQ 48251 11932').toString()).toBe(
        '31U DQ 48251 11932',
      );
    });

    test('parse military-style', () => {
      expect(Mgrs.parse('31UDQ4825111932').toString()).toBe(
        '31U DQ 48251 11932',
      );
    });
  });

  describe('@examples LatLon', () => {
    test('toUtm', () => {
      expect(new LatLon(48.8582, 2.2945).toUtm().toString()).toBe(
        '31 N 448252 5411933',
      );
    });
  });

  describe('UTM constructor fail', () => {
    test('zone fail', () => {
      const createUtm = () => new Utm(0, 'N', 0, 0);
      expect(createUtm).toThrow(RangeError);
      expect(createUtm).toThrow('invalid UTM zone ‘0’');
    });

    test('zone fail', () => {
      const createUtm = () => new Utm(61, 'N', 0, 0);
      expect(createUtm).toThrow(RangeError);
      expect(createUtm).toThrow('invalid UTM zone ‘61’');
    });

    test('zone fail', () => {
      const createUtm = () => new Utm(1.5, 'N', 0, 0);
      expect(createUtm).toThrow(RangeError);
      expect(createUtm).toThrow('invalid UTM zone ‘1.5’');
    });

    test('hemisphere fail', () => {
      // @ts-expect-error testing an invalid type
      const createUtm = () => new Utm(1, 'E', 0, 0);
      expect(createUtm).toThrow(RangeError);
      expect(createUtm).toThrow('invalid UTM hemisphere ‘E’');
    });

    test('easting fail', () => {
      const createUtm = () => new Utm(1, 'N', 1001e3, 0);
      expect(createUtm).toThrow(RangeError);
      expect(createUtm).toThrow('invalid UTM easting ‘1001000’');
    });

    test('northing N fail above the Svalbard-capable range', () => {
      const createUtm = () => new Utm(1, 'N', 0, 9331738);
      expect(createUtm).toThrow(RangeError);
      expect(createUtm).toThrow('invalid UTM northing ‘9331738’');
    });

    test('northing S fail', () => {
      const createUtm = () => new Utm(1, 'S', 0, 1116e3);
      expect(createUtm).toThrow(RangeError);
      expect(createUtm).toThrow('invalid UTM northing ‘1116000’');
    });
  });

  describe('MGRS constructor fail', () => {
    test('bad zone', () => {
      const createMgrs = () => new Mgrs(0, 'C', 'A', 'A', 0, 0);
      expect(createMgrs).toThrow(RangeError);
      expect(createMgrs).toThrow('invalid MGRS zone ‘0’');
    });

    test('bad zone', () => {
      const createMgrs = () => new Mgrs(1.5, 'C', 'A', 'A', 0, 0);
      expect(createMgrs).toThrow(RangeError);
      expect(createMgrs).toThrow('invalid MGRS zone ‘1.5’');
    });

    test('bad band', () => {
      const createMgrs = () => new Mgrs(1, 'A', 'A', 'A', 0, 0);
      expect(createMgrs).toThrow(RangeError);
      expect(createMgrs).toThrow('invalid MGRS band ‘A’');
    });

    test('bad grid sq easting', () => {
      const createMgrs = () => new Mgrs(1, 'C', 'I', 'A', 0, 0);
      expect(createMgrs).toThrow(RangeError);
      expect(createMgrs).toThrow(
        'invalid MGRS 100km grid square column ‘I’ for zone 1',
      );
    });

    test('bad grid sq northing', () => {
      const createMgrs = () => new Mgrs(1, 'C', 'A', 'I', 0, 0);
      expect(createMgrs).toThrow(RangeError);
      expect(createMgrs).toThrow('invalid MGRS 100km grid square row ‘I’');
    });

    test('invalid grid sq e', () => {
      const createMgrs = () => new Mgrs(2, 'C', 'A', 'A', 0, 0);
      expect(createMgrs).toThrow(RangeError);
      expect(createMgrs).toThrow(
        'invalid MGRS 100km grid square column ‘A’ for zone 2',
      );
    });

    test('bad easting', () => {
      // @ts-expect-error testing an invalid type
      const createMgrs = () => new Mgrs(1, 'C', 'A', 'A', 'x', 0);
      expect(createMgrs).toThrow(RangeError);
      expect(createMgrs).toThrow('invalid MGRS easting ‘x’');
    });

    test('big easting', () => {
      const createMgrs = () => new Mgrs(1, 'C', 'A', 'A', 999999, 0);
      expect(createMgrs).toThrow(RangeError);
      expect(createMgrs).toThrow('invalid MGRS easting ‘999999’');
    });

    test('bad northing', () => {
      // @ts-expect-error testing an invalid type
      const createMgrs = () => new Mgrs(1, 'C', 'A', 'A', 0, 'x');
      expect(createMgrs).toThrow(RangeError);
      expect(createMgrs).toThrow('invalid MGRS northing ‘x’');
    });

    test('big northing', () => {
      const createMgrs = () => new Mgrs(1, 'C', 'A', 'A', 0, 999999);
      expect(createMgrs).toThrow(RangeError);
      expect(createMgrs).toThrow('invalid MGRS northing ‘999999’');
    });

    test('too far north', () => {
      // @ts-expect-error testing an invalid type
      const createMgrs = () => new Mgrs(1, 'C', 'A', 'A', 0, 'x');
      expect(createMgrs).toThrow(RangeError);
      expect(createMgrs).toThrow('invalid MGRS northing ‘x’');
    });

    test('bad multiples', () => {
      const createMgrs = () => new Mgrs(1, 'A', 'A', 'I', 0, 0);
      expect(createMgrs).toThrow(RangeError);
      expect(createMgrs).toThrow(
        'invalid MGRS band ‘A’, invalid MGRS 100km grid square row ‘I’',
      );
    });
  });

  describe('UTM parse', () => {
    test('parse fail', () => {
      const parseUtm = () => Utm.parse('Cambridge');
      expect(parseUtm).toThrow(Error);
      expect(parseUtm).toThrow('invalid UTM coordinate ‘Cambridge’');
    });

    test.each([
      '1e1 N 500000 4000000',
      '0x12 N 500000 4000000',
      '1.0 N 500000 4000000',
    ])('rejects a zone that is not one or two digits: %s', (utmCoord) => {
      const parseUtm = () => Utm.parse(utmCoord);

      expect(parseUtm).toThrow(`invalid UTM coordinate ‘${utmCoord}’`);
    });
  });

  describe('MGRS fractional metres', () => {
    test('constructor keeps fractional easting and northing below 100 km', () => {
      const mgrs = new Mgrs(31, 'U', 'D', 'Q', 99999.5, 99999.5);

      expect(mgrs.easting).toBe(99999.5);
      expect(mgrs.northing).toBe(99999.5);
      expect(mgrs.toString()).toBe('31U DQ 99999 99999');
    });

    test('constructor rejects easting or northing of 100 km or more', () => {
      const createMgrs = () => new Mgrs(31, 'U', 'D', 'Q', 100000, 0);

      expect(createMgrs).toThrow('invalid MGRS easting ‘100000’');
    });
  });

  describe('toString', () => {
    test('toString fail', () => {
      const mgrsToString = () => new Mgrs(1, 'C', 'A', 'A', 0, 0).toString(3);
      expect(mgrsToString).toThrow(Error);
      expect(mgrsToString).toThrow('invalid precision ‘3’');
    });
  });

  describe('MGRS parse', () => {
    // note Wikipedia considers 4Q & 4Q FJ to be valid MGRS values; this library expects easting & northing;
    test('Wikipedia 4Q FJ 1 6', () => {
      expect(Mgrs.parse('4Q FJ 1 6').toString(2)).toBe('04Q FJ 1 6');
    });

    test('Wikipedia 4Q FJ 12 67', () => {
      expect(Mgrs.parse('4Q FJ 12 67').toString(4)).toBe('04Q FJ 12 67');
    });

    test('Wikipedia 4Q FJ 123 678', () => {
      expect(Mgrs.parse('4Q FJ 123 678').toString(6)).toBe('04Q FJ 123 678');
    });

    test('Wikipedia 4Q FJ 1234 6789', () => {
      expect(Mgrs.parse('4Q FJ 1234 6789').toString(8)).toBe(
        '04Q FJ 1234 6789',
      );
    });

    test('Wikipedia 4Q FJ 12345 67890', () => {
      expect(Mgrs.parse('4Q FJ 12345 67890').toString(10)).toBe(
        '04Q FJ 12345 67890',
      );
    });

    // Defense Mapping Agency Technical Manual 8358.1: Datums, Ellipsoids, Grids, and Grid Reference Systems 3-4
    test('DMA 18SUU80', () => {
      expect(Mgrs.parse('18SUU80').toString(2)).toBe('18S UU 8 0');
    });

    test('DMA 18SUU8401', () => {
      expect(Mgrs.parse('18SUU8401').toString(4)).toBe('18S UU 84 01');
    });

    test('DMA 18SUU8360140', () => {
      expect(Mgrs.parse('18SUU836014').toString(6)).toBe('18S UU 836 014');
    });

    test('parse fail 1', () => {
      // @ts-expect-error testing an invalid type
      const parseMgrs = () => Mgrs.parse(null);
      expect(parseMgrs).toThrow(Error);
      expect(parseMgrs).toThrow('invalid MGRS grid reference ‘null’');
    });

    test('parse fail 2', () => {
      const parseMgrs = () => Mgrs.parse('Cambridge');
      expect(parseMgrs).toThrow(Error);
      expect(parseMgrs).toThrow('invalid MGRS grid reference ‘Cambridge’');
    });

    test('parse fail 3', () => {
      const parseMgrs = () => Mgrs.parse('New York');
      expect(parseMgrs).toThrow(Error);
      expect(parseMgrs).toThrow('invalid MGRS grid reference ‘New York’');
    });

    test.each([
      ['trailing characters', '31UDQ4825111932ZZZ'],
      ['leading characters', 'ZZZ31UDQ4825111932'],
      ['more than 10 digits', '31UDQ482511193212345'],
    ])('rejects a compact reference with %s', (_label, mgrsGridRef) => {
      const parseMgrs = () => Mgrs.parse(mgrsGridRef);

      expect(parseMgrs).toThrow(`invalid MGRS grid reference ‘${mgrsGridRef}’`);
    });

    test('accepts a compact reference with surrounding whitespace', () => {
      expect(Mgrs.parse(' 31UDQ4825111932 ').toString()).toBe(
        '31U DQ 48251 11932',
      );
    });
  });

  describe('latitude/longitude -> UTM', () => {
    test('0,0', () => {
      expect(new LatLon(0, 0).toUtm().toString(6)).toBe(
        '31 N 166021.443081 0.000000',
      );
    });

    test('1,1', () => {
      expect(new LatLon(1, 1).toUtm().toString(5)).toBe(
        '31 N 277438.26352 110597.97252',
      );
    });

    test('-1,-1', () => {
      expect(new LatLon(-1, -1).toUtm().toString(5)).toBe(
        '30 S 722561.73648 9889402.02748',
      );
    });

    test('1,1 Z31', () => {
      expect(new LatLon(1, 1).toUtm(30).toString(5)).toBe(
        '30 N 945396.68398 110801.83255',
      );
    });

    test('eiffel tower', () => {
      expect(new LatLon(48.8583, 2.2945).toUtm().toString(3)).toBe(
        '31 N 448251.898 5411943.794',
      );
    });

    test('sidney o/h', () => {
      expect(new LatLon(-33.857, 151.215).toUtm().toString(3)).toBe(
        '56 S 334873.199 6252266.092',
      );
    });

    test('white house', () => {
      expect(new LatLon(38.8977, -77.0365).toUtm().toString(3)).toBe(
        '18 N 323394.296 4307395.634',
      );
    });

    test('rio christ', () => {
      expect(new LatLon(-22.9519, -43.2106).toUtm().toString(3)).toBe(
        '23 S 683466.254 7460687.433',
      );
    });

    test('bergen', () => {
      expect(new LatLon(60.39135, 5.3249).toUtm().toString(2)).toBe(
        '32 N 297508.41 6700645.30',
      );
    });

    test('bergen convergence', () => {
      expect(new LatLon(60.39135, 5.3249).toUtm().convergence).toBe(
        -3.19628144,
      );
    });

    test('bergen scale', () => {
      expect(new LatLon(60.39135, 5.3249).toUtm().scale).toBe(1.000102473211);
    });
  });

  describe('UTM -> latitude/longitude', () => {
    test('0,0', () => {
      expect(
        Utm.parse('31 N 166021.443081 0.000000').toLatLon().toString(),
      ).toBe(new LatLon(0, 0).toString());
    });

    test('1,1', () => {
      expect(
        Utm.parse('31 N 277438.263521 110597.972524').toLatLon().toString(),
      ).toBe(new LatLon(1, 1).toString());
    });

    test('-1,-1', () => {
      expect(
        Utm.parse('30 S 722561.736479 9889402.027476').toLatLon().toString(),
      ).toBe(new LatLon(-1, -1).toString());
    });

    test('eiffel tower', () => {
      expect(
        Utm.parse('31 N 448251.898 5411943.794').toLatLon().toString(),
      ).toBe(new LatLon(48.8583, 2.2945).toString());
    });

    test('sidney o/h', () => {
      expect(
        Utm.parse('56 S 334873.199 6252266.092').toLatLon().toString(),
      ).toBe(new LatLon(-33.857, 151.215).toString());
    });

    test('white house', () => {
      expect(
        Utm.parse('18 N 323394.296 4307395.634').toLatLon().toString(),
      ).toBe(new LatLon(38.8977, -77.0365).toString());
    });

    test('rio christ', () => {
      expect(
        Utm.parse('23 S 683466.254 7460687.433').toLatLon().toString(),
      ).toBe(new LatLon(-22.9519, -43.2106).toString());
    });

    test('bergen', () => {
      expect(
        Utm.parse('32 N 297508.410 6700645.296').toLatLon().toString(),
      ).toBe(new LatLon(60.39135, 5.3249).toString());
    });

    test('bergen convergence', () => {
      expect(
        Utm.parse('32 N 297508.410 6700645.296').toLatLon().convergence,
      ).toBe(-3.196281443);
    });

    test('bergen scale', () => {
      expect(Utm.parse('32 N 297508.410 6700645.296').toLatLon().scale).toBe(
        1.000102473212,
      );
    });
  });

  describe('UTM -> MGRS', () => {
    test('0,0', () => {
      expect(Utm.parse('31 N 166021.443081 0.000000').toMgrs().toString()).toBe(
        '31N AA 66021 00000',
      );
    });

    test('1,1', () => {
      expect(
        Utm.parse('31 N 277438.263521 110597.972524').toMgrs().toString(),
      ).toBe('31N BB 77438 10597');
    });

    test('-1,-1', () => {
      expect(
        Utm.parse('30 S 722561.736479 9889402.027476').toMgrs().toString(),
      ).toBe('30M YD 22561 89402');
    });

    test('eiffel tower', () => {
      expect(Utm.parse('31 N 448251.898 5411943.794').toMgrs().toString()).toBe(
        '31U DQ 48251 11943',
      );
    });

    test('sidney o/h', () => {
      expect(Utm.parse('56 S 334873.199 6252266.092').toMgrs().toString()).toBe(
        '56H LH 34873 52266',
      );
    });

    test('white house', () => {
      expect(Utm.parse('18 N 323394.296 4307395.634').toMgrs().toString()).toBe(
        '18S UJ 23394 07395',
      );
    });

    test('rio christ', () => {
      expect(Utm.parse('23 S 683466.254 7460687.433').toMgrs().toString()).toBe(
        '23K PQ 83466 60687',
      );
    });

    test('bergen', () => {
      expect(Utm.parse('32 N 297508.410 6700645.296').toMgrs().toString()).toBe(
        '32V KN 97508 00645',
      );
    });
  });

  describe('MGRS -> UTM', () => {
    test('0,0', () => {
      expect(Mgrs.parse('31N AA 66021 00000').toUtm().toString()).toBe(
        '31 N 166021 0',
      );
    });

    test('1,1', () => {
      expect(Mgrs.parse('31N BB 77438 10597').toUtm().toString()).toBe(
        '31 N 277438 110597',
      );
    });

    test('-1,-1', () => {
      expect(Mgrs.parse('30M YD 22561 89402').toUtm().toString()).toBe(
        '30 S 722561 9889402',
      );
    });

    test('eiffel tower', () => {
      expect(Mgrs.parse('31U DQ 48251 11943').toUtm().toString()).toBe(
        '31 N 448251 5411943',
      );
    });

    test('sidney o/h', () => {
      expect(Mgrs.parse('56H LH 34873 52266').toUtm().toString()).toBe(
        '56 S 334873 6252266',
      );
    });

    test('white house', () => {
      expect(Mgrs.parse('18S UJ 23394 07395').toUtm().toString()).toBe(
        '18 N 323394 4307395',
      );
    });

    test('rio christ', () => {
      expect(Mgrs.parse('23K PQ 83466 60687').toUtm().toString()).toBe(
        '23 S 683466 7460687',
      );
    });

    test('bergen', () => {
      expect(Mgrs.parse('32V KN 97508 00645').toUtm().toString()).toBe(
        '32 N 297508 6700645',
      );
    });

    // forgiving parsing of 100km squares spanning bands
    test('01P ≡ UTM 01Q', () => {
      expect(Mgrs.parse('01P ET 00000 68935').toUtm().toString()).toBe(
        '01 N 500000 1768935',
      );
    });

    test('01Q ≡ UTM 01P', () => {
      expect(Mgrs.parse('01Q ET 00000 68935').toUtm().toString()).toBe(
        '01 N 500000 1768935',
      );
    });

    // use correct latitude band base northing [#73]
    test('nBand @ 3°', () => {
      expect(Utm.parse('31 N 500000 7097014').toMgrs().toUtm().toString()).toBe(
        '31 N 500000 7097014',
      );
    });
  });

  describe('round-tripping', () => {
    test('David Smith (CCS) N-0°', () => {
      expect(
        new LatLon(64, 0).toUtm().toMgrs().toUtm().toLatLon().toString(),
      ).toBe('64.0000° N, 000.0000° W');
    });

    test('David Smith (CCS) N-3°', () => {
      expect(
        new LatLon(64, 3).toUtm().toMgrs().toUtm().toLatLon().toString(),
      ).toBe('64.0000° N, 003.0000° E');
    });

    test('David Smith (CCS) S-0°', () => {
      expect(
        new LatLon(-64, 0).toUtm().toMgrs().toUtm().toLatLon().toString(),
      ).toBe('64.0000° S, 000.0000° W');
    });

    test('David Smith (CCS) S-3°', () => {
      expect(
        new LatLon(-64, 3).toUtm().toMgrs().toUtm().toLatLon().toString(),
      ).toBe('64.0000° S, 003.0000° E');
    });

    test('Rounding error @ 80°S', () => {
      expect(
        new LatLon(-80, 0).toUtm().toMgrs().toUtm().toLatLon().toString(),
      ).toBe('80.0000° S, 000.0000° W');
    });
  });

  describe('ED50 conversion', () => {
    const helmertturm = new Utm(
      33,
      'N',
      368381.402,
      5805291.614,
      LatLon.datums.ED50,
    ); // epsg.io/23033
    const llED50 = helmertturm.toLatLon();
    const llWGS84 = llED50.convertDatum(LatLon.datums.WGS84);
    // TODO: no llWGS84.toUtm()!

    test('helmertturm ED50', () => {
      expect(llED50.toString('dms', 3)).toBe(
        '52° 22′ 51.446″ N, 013° 03′ 58.741″ E',
      );
    });

    test('helmertturm WGS84', () => {
      expect(llWGS84.toString('dms', 3)).toBe(
        '52° 22′ 48.931″ N, 013° 03′ 54.824″ E',
      );
    });
  });

  describe('IBM coordconvert', () => {
    // https://www.ibm.com/developerworks/library/j-coordconvert/#listing7 (note UTM/MGRS confusion; UTM is rounded, MGRS is truncated; UPS not included)
    test('#01 UTM->LL', () => {
      expect(Utm.parse('31 N 166021 0').toLatLon().toString()).toBe(
        '00.0000° N, 000.0000° W',
      );
    });

    test('#02 UTM->LL', () => {
      expect(Utm.parse('30 N 808084 14385').toLatLon().toString()).toBe(
        '00.1300° N, 000.2324° W',
      );
    });

    test('#03 UTM->LL', () => {
      expect(Utm.parse('34 S 683473 4942631').toLatLon().toString()).toBe(
        '45.6456° S, 023.3545° E',
      );
    });

    test('#04 UTM->LL', () => {
      expect(Utm.parse('25 S 404859 8588690').toLatLon().toString()).toBe(
        '12.7650° S, 033.8765° W',
      );
    });

    test('#09 UTM->LL', () => {
      expect(Utm.parse('08 N 453580 2594272').toLatLon().toString()).toBe(
        '23.4578° N, 135.4545° W',
      );
    });

    test('#10 UTM->LL', () => {
      expect(Utm.parse('57 N 450793 8586116').toLatLon().toString()).toBe(
        '77.3450° N, 156.9876° E',
      );
    });

    test('#01 LL->UTM', () => {
      expect(new LatLon(0.0, 0.0).toUtm().toString()).toBe('31 N 166021 0');
    });

    test('#01 LL->MGRS', () => {
      expect(new LatLon(0.0, 0.0).toUtm().toMgrs().toString()).toBe(
        '31N AA 66021 00000',
      );
    });

    test('#02 LL->UTM', () => {
      expect(new LatLon(0.13, -0.2324).toUtm().toString()).toBe(
        '30 N 808084 14386',
      );
    });

    test('#02 LL->MGRS', () => {
      expect(new LatLon(0.13, -0.2324).toUtm().toMgrs().toString()).toBe(
        '30N ZF 08084 14385',
      );
    });

    test('#03 LL->UTM', () => {
      expect(new LatLon(-45.6456, 23.3545).toUtm().toString()).toBe(
        '34 S 683474 4942631',
      );
    });

    test('#03 LL->MGRS', () => {
      expect(new LatLon(-45.6456, 23.3545).toUtm().toMgrs().toString()).toBe(
        '34G FQ 83473 42631',
      );
    });

    test('#04 LL->UTM', () => {
      expect(new LatLon(-12.765, -33.8765).toUtm().toString()).toBe(
        '25 S 404859 8588691',
      );
    });

    test('#04 LL->MGRS', () => {
      expect(new LatLon(-12.765, -33.8765).toUtm().toMgrs().toString()).toBe(
        '25L DF 04859 88691',
      );
    });

    test('#09 LL->UTM', () => {
      expect(new LatLon(23.4578, -135.4545).toUtm().toString()).toBe(
        '08 N 453580 2594273',
      );
    });

    test('#09 LL->MGRS', () => {
      expect(new LatLon(23.4578, -135.4545).toUtm().toMgrs().toString()).toBe(
        '08Q ML 53580 94272',
      );
    });

    test('#10 LL->UTM', () => {
      expect(new LatLon(77.345, 156.9876).toUtm().toString()).toBe(
        '57 N 450794 8586116',
      );
    });

    test('#10 LL->MGRS', () => {
      expect(new LatLon(77.345, 156.9876).toUtm().toMgrs().toString()).toBe(
        '57X VF 50793 86116',
      );
    });
  });

  describe('MGRS varying resolution', () => {
    test('MGRS 4-digit -> UTM', () => {
      expect(Mgrs.parse('12S TC 52 86').toUtm().toString()).toBe(
        '12 N 252000 3786000',
      );
    });

    test('MGRS 10-digit -> UTM', () => {
      expect(Mgrs.parse('12S TC 52000 86000').toUtm().toString()).toBe(
        '12 N 252000 3786000',
      );
    });

    test('MGRS 10-digit+decimals', () => {
      expect(Mgrs.parse('12S TC 52000.123 86000.123').toUtm().toString(3)).toBe(
        '12 N 252000.123 3786000.123',
      );
    });

    test('MGRS truncate', () => {
      expect(Mgrs.parse('12S TC 52999.999 86999.999').toString(6)).toBe(
        '12S TC 529 869',
      );
    });

    test('MGRS-UTM keeps fractional metres, which UTM rounds', () => {
      expect(Mgrs.parse('12S TC 52999.999 86999.999').toUtm().toString()).toBe(
        '12 N 253000 3787000',
      );
    });
  });

  describe('UTM fail', () => {
    test('zone fail', () => {
      const toUtm = () => new LatLon(85, 0).toUtm();
      expect(toUtm).toThrow(RangeError);
      expect(toUtm).toThrow('latitude ‘85’ outside UTM limits');
    });
  });

  describe('Norway/Svalbard adjustment', () => {
    test('Norway 31->32', () => {
      expect(new LatLon(60, 4).toUtm().zone).toBe(32);
    });

    test('Svalbard 32->31', () => {
      expect(new LatLon(75, 8).toUtm().zone).toBe(31);
    });

    test('Svalbard 32->33', () => {
      expect(new LatLon(75, 10).toUtm().zone).toBe(33);
    });

    test('Svalbard 34->33', () => {
      expect(new LatLon(75, 20).toUtm().zone).toBe(33);
    });

    test('Svalbard 34->35', () => {
      expect(new LatLon(75, 22).toUtm().zone).toBe(35);
    });

    test('Svalbard 36->35', () => {
      expect(new LatLon(75, 32).toUtm().zone).toBe(35);
    });

    test('Svalbard 36->37', () => {
      expect(new LatLon(75, 34).toUtm().zone).toBe(37);
    });
  });
});
