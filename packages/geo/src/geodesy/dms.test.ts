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

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fromLocale, toDms, toLocale } from './dms';
import {
  compassPoint,
  getDmsSeparator,
  parseDms,
  setDmsSeparator,
  toBrng,
  toLat,
  toLon,
  wrap90,
  wrap180,
  wrap360,
} from './latlon-ellipsoidal';
import { parseDms as parseDmsFromDatum } from './latlon-ellipsoidal-datum';
import { parseDms as parseDmsFromMgrs } from './mgrs';
import { parseDms as parseDmsFromUtm } from './utm';

describe('DMS standalone functions', () => {
  it('parses hemisphere-suffixed coordinates with parseDms', () => {
    const result = parseDms('51° 28′ 40.37″ N');

    expect(result).toBeCloseTo(51.47788055555556, 10);
  });

  it('formats latitude and longitude with standalone functions', () => {
    const separator = getDmsSeparator();

    expect(toLat(-3.62, 'dms')).toBe(
      `03°${separator}37′${separator}12″${separator}S`,
    );
    expect(toLon(-3.62, 'dms')).toBe(
      `003°${separator}37′${separator}12″${separator}W`,
    );
  });

  it('updates the separator with setDmsSeparator', () => {
    const originalSeparator = getDmsSeparator();

    try {
      setDmsSeparator(' ');

      expect(toBrng(-3.62, 'dms')).toBe('356° 22′ 48″');
    } finally {
      setDmsSeparator(originalSeparator);
    }
  });

  it('re-exports parseDms through the legacy geodesy entrypoints', () => {
    const input = '000° 00′ 05.29″ W';

    expect(parseDmsFromDatum(input)).toBeCloseTo(-0.0014694444444444444, 12);
    expect(parseDmsFromUtm(input)).toBeCloseTo(-0.0014694444444444444, 12);
    expect(parseDmsFromMgrs(input)).toBeCloseTo(-0.0014694444444444444, 12);
  });

  it('wraps latitude, longitude, and bearing ranges', () => {
    expect(wrap90(91)).toBe(89);
    expect(wrap180(181)).toBe(-179);
    expect(wrap360(-1)).toBe(359);
  });

  it('returns compass points at different precisions', () => {
    expect(compassPoint(24)).toBe('NNE');
    expect(compassPoint(24, 1)).toBe('N');
  });
});

describe('DMS comprehensive tests', () => {
  let originalSeparator: string;

  beforeEach(() => {
    originalSeparator = getDmsSeparator();
    setDmsSeparator('');
  });

  afterEach(() => {
    setDmsSeparator(originalSeparator);
  });

  describe('0° values', () => {
    it('parses 0.0°', () => {
      const result = parseDms('0.0°');

      expect(result).toBe(0);
    });

    it('outputs 000.0000°', () => {
      const result = toDms(0);

      expect(result).toBe('000.0000°');
    });

    it('parses 0°', () => {
      const result = parseDms('0°');

      expect(result).toBe(0);
    });

    it('outputs 000°', () => {
      const result = toDms(0, 'd', 0);

      expect(result).toBe('000°');
    });

    it('parses 000 00 00', () => {
      const result = parseDms('000 00 00 ');

      expect(result).toBe(0);
    });

    it('parses 000°00′00″', () => {
      const result = parseDms('000°00′00″');

      expect(result).toBe(0);
    });

    it('outputs 000°00′00″', () => {
      const result = toDms(0, 'dms');

      expect(result).toBe('000°00′00″');
    });

    it('parses 000°00′00.0″', () => {
      const result = parseDms('000°00′00.0″');

      expect(result).toBe(0);
    });

    it('outputs 000°00′00.00″', () => {
      const result = toDms(0, 'dms', 2);

      expect(result).toBe('000°00′00.00″');
    });

    it('parses numeric 0', () => {
      const result = parseDms(0);

      expect(result).toBe(0);
    });
  });

  describe('parse variations', () => {
    const variations = [
      '45.76260',
      '45.76260 ',
      '45.76260°',
      '45°45.756′',
      '45° 45.756′',
      '45 45.756',
      '45°45′45.36″',
      '45º45\'45.36"',
      '45°45\'45.36"',
      '45 45 45.36 ',
      '45° 45′ 45.36″',
      '45º 45\' 45.36"',
      '45° 45\' 45.36"',
    ];

    it.each(variations)('parses variation: %s', (variation) => {
      const result = parseDms(variation);

      expect(result).toBe(45.7626);
    });

    it.each(variations)('parses negative variation: -%s', (variation) => {
      const result = parseDms(`-${variation}`);

      expect(result).toBe(-45.7626);
    });

    it.each(variations)('parses with N suffix: %sN', (variation) => {
      const result = parseDms(`${variation}N`);

      expect(result).toBe(45.7626);
    });

    it.each(variations)('parses with S suffix: %sS', (variation) => {
      const result = parseDms(`${variation}S`);

      expect(result).toBe(-45.7626);
    });

    it.each(variations)('parses with E suffix: %sE', (variation) => {
      const result = parseDms(`${variation}E`);

      expect(result).toBe(45.7626);
    });

    it.each(variations)('parses with W suffix: %sW', (variation) => {
      const result = parseDms(`${variation}W`);

      expect(result).toBe(-45.7626);
    });

    it.each(variations)('parses with space N suffix: %s N', (variation) => {
      const result = parseDms(`${variation} N`);

      expect(result).toBe(45.7626);
    });

    it.each(variations)('parses with space S suffix: %s S', (variation) => {
      const result = parseDms(`${variation} S`);

      expect(result).toBe(-45.7626);
    });

    it.each(variations)('parses with space E suffix: %s E', (variation) => {
      const result = parseDms(`${variation} E`);

      expect(result).toBe(45.7626);
    });

    it.each(variations)('parses with space W suffix: %s W', (variation) => {
      const result = parseDms(`${variation} W`);

      expect(result).toBe(-45.7626);
    });

    it('parses with whitespace before and after', () => {
      const result = parseDms(' 45°45′45.36″ ');

      expect(result).toBe(45.7626);
    });
  });

  describe('parse out-of-range (should be normalised externally)', () => {
    it('parses 185', () => {
      const result = parseDms('185');

      expect(result).toBe(185);
    });

    it('parses 365', () => {
      const result = parseDms('365');

      expect(result).toBe(365);
    });

    it('parses -185', () => {
      const result = parseDms('-185');

      expect(result).toBe(-185);
    });

    it('parses -365', () => {
      const result = parseDms('-365');

      expect(result).toBe(-365);
    });
  });

  describe('output variations', () => {
    it('outputs default format', () => {
      const result = toDms(9.1525);

      expect(result).toBe('009.1525°');
    });

    it('outputs d format', () => {
      const result = toDms(9.1525, 'd');

      expect(result).toBe('009.1525°');
    });

    it('outputs dm format', () => {
      const result = toDms(9.1525, 'dm');

      expect(result).toBe('009°09.15′');
    });

    it('outputs dms format', () => {
      const result = toDms(9.1525, 'dms');

      expect(result).toBe('009°09′09″');
    });

    it('outputs d format with 6 decimal places', () => {
      const result = toDms(9.1525, 'd', 6);

      expect(result).toBe('009.152500°');
    });

    it('outputs dm format with 4 decimal places', () => {
      const result = toDms(9.1525, 'dm', 4);

      expect(result).toBe('009°09.1500′');
    });

    it('outputs dms format with 2 decimal places', () => {
      const result = toDms(9.1525, 'dms', 2);

      expect(result).toBe('009°09′09.00″');
    });

    it('outputs invalid format as default', () => {
      // @ts-expect-error Testing invalid format
      const result = toDms(9.1525, 'x');

      expect(result).toBe('009.1525°');
    });

    it('outputs invalid format with precision as default', () => {
      // @ts-expect-error Testing invalid format
      const result = toDms(9.1525, 'x', 6);

      expect(result).toBe('009.152500°');
    });
  });

  describe('compass points', () => {
    it('returns N for 1°', () => {
      const result = compassPoint(1);

      expect(result).toBe('N');
    });

    it('returns N for 0°', () => {
      const result = compassPoint(0);

      expect(result).toBe('N');
    });

    it('returns N for -1°', () => {
      const result = compassPoint(-1);

      expect(result).toBe('N');
    });

    it('returns N for 359°', () => {
      const result = compassPoint(359);

      expect(result).toBe('N');
    });

    it('returns NNE for 24°', () => {
      const result = compassPoint(24);

      expect(result).toBe('NNE');
    });

    it('returns N for 24° with precision 1', () => {
      const result = compassPoint(24, 1);

      expect(result).toBe('N');
    });

    it('returns NE for 24° with precision 2', () => {
      const result = compassPoint(24, 2);

      expect(result).toBe('NE');
    });

    it('returns NNE for 24° with precision 3', () => {
      const result = compassPoint(24, 3);

      expect(result).toBe('NNE');
    });

    it('returns SW for 226°', () => {
      const result = compassPoint(226);

      expect(result).toBe('SW');
    });

    it('returns W for 226° with precision 1', () => {
      const result = compassPoint(226, 1);

      expect(result).toBe('W');
    });

    it('returns SW for 226° with precision 2', () => {
      const result = compassPoint(226, 2);

      expect(result).toBe('SW');
    });

    it('returns SW for 226° with precision 3', () => {
      const result = compassPoint(226, 3);

      expect(result).toBe('SW');
    });

    it('returns WSW for 237°', () => {
      const result = compassPoint(237);

      expect(result).toBe('WSW');
    });

    it('returns W for 237° with precision 1', () => {
      const result = compassPoint(237, 1);

      expect(result).toBe('W');
    });

    it('returns SW for 237° with precision 2', () => {
      const result = compassPoint(237, 2);

      expect(result).toBe('SW');
    });

    it('returns WSW for 237° with precision 3', () => {
      const result = compassPoint(237, 3);

      expect(result).toBe('WSW');
    });

    it('throws RangeError for invalid precision', () => {
      expect(() => {
        // @ts-expect-error Testing invalid precision
        compassPoint(0, 0);
      }).toThrow(RangeError);
    });
  });

  describe('misc formatting', () => {
    it('formats latitude as number', () => {
      const result = toLat(51.2, 'dms');

      expect(result).toBe('51°12′00″N');
    });

    it('formats latitude with rounding up (dm)', () => {
      const result = toLat(51.19999999999999, 'dm');

      expect(result).toBe('51°12.00′N');
    });

    it('formats latitude with rounding up (dms)', () => {
      const result = toLat(51.19999999999999, 'dms');

      expect(result).toBe('51°12′00″N');
    });

    it('formats longitude as number', () => {
      const result = toLon(0.33, 'dms');

      expect(result).toBe('000°19′48″E');
    });

    it('formats toDms with rounding up (d)', () => {
      const result = toDms(51.99999999999999, 'd');

      expect(result).toBe('052.0000°');
    });

    it('formats toDms with rounding up (dm)', () => {
      const result = toDms(51.99999999999999, 'dm');

      expect(result).toBe('052°00.00′');
    });

    it('formats toDms with rounding up (dms)', () => {
      const result = toDms(51.99999999999999, 'dms');

      expect(result).toBe('052°00′00″');
    });

    it('formats toDms with rounding edge case (d)', () => {
      const result = toDms(51.19999999999999, 'd');

      expect(result).toBe('051.2000°');
    });

    it('formats toDms with rounding edge case (dm)', () => {
      const result = toDms(51.19999999999999, 'dm');

      expect(result).toBe('051°12.00′');
    });

    it('formats toDms with rounding edge case (dms)', () => {
      const result = toDms(51.19999999999999, 'dms');

      expect(result).toBe('051°12′00″');
    });

    it('formats bearing as number', () => {
      const result = toBrng(1);

      expect(result).toBe('001.0000°');
    });

    it('converts to locale format', () => {
      const result = toLocale('123,456.789');

      expect(result).toBe('123,456.789');
    });

    it('converts from locale format (simple)', () => {
      const result = fromLocale('51°28′40.12″N');

      expect(result).toBe('51°28′40.12″N');
    });

    it('converts from locale format (coordinate pair)', () => {
      const result = fromLocale('51°28′40.12″N, 000°00′05.31″W');

      expect(result).toBe('51°28′40.12″N, 000°00′05.31″W');
    });
  });

  describe('parse failures', () => {
    it('returns NaN for too many parts', () => {
      const result = parseDms('0 0 0 0');

      expect(Number.isNaN(result)).toBe(true);
    });

    it('returns NaN for invalid string', () => {
      const result = parseDms('xxx');

      expect(Number.isNaN(result)).toBe(true);
    });

    it('returns NaN for empty string', () => {
      const result = parseDms('');

      expect(Number.isNaN(result)).toBe(true);
    });

    it('returns NaN for null', () => {
      const result = parseDms(null as unknown as string);

      expect(Number.isNaN(result)).toBe(true);
    });

    it('returns NaN for object', () => {
      const result = parseDms({ a: 1 } as unknown as string);

      expect(Number.isNaN(result)).toBe(true);
    });

    it('returns NaN for true', () => {
      const result = parseDms(true as unknown as string);

      expect(Number.isNaN(result)).toBe(true);
    });

    it('returns NaN for false', () => {
      const result = parseDms(false as unknown as string);

      expect(Number.isNaN(result)).toBe(true);
    });
  });

  describe('convert failures', () => {
    it('returns null for Infinity', () => {
      const result = toDms(1 / 0);

      expect(result).toBeNull();
    });
  });

  describe('wrap360', () => {
    const testCases: [string, number, number][] = [
      ['-450°', -450, 270],
      ['-405°', -405, 315],
      ['-360°', -360, 0],
      ['-315°', -315, 45],
      ['-270°', -270, 90],
      ['-225°', -225, 135],
      ['-180°', -180, 180],
      ['-135°', -135, 225],
      [' -90°', -90, 270],
      [' -45°', -45, 315],
      ['   0°', 0, 0],
      ['  45°', 45, 45],
      ['  90°', 90, 90],
      [' 135°', 135, 135],
      [' 180°', 180, 180],
      [' 225°', 225, 225],
      [' 270°', 270, 270],
      [' 315°', 315, 315],
      [' 360°', 360, 0],
      [' 405°', 405, 45],
      [' 450°', 450, 90],
    ];

    it.each(testCases)('wraps %s to %i', (_label, input, expected) => {
      const result = wrap360(input);

      expect(result).toBe(expected);
    });
  });

  describe('wrap180', () => {
    const testCases: [string, number, number][] = [
      ['-450°', -450, -90],
      ['-405°', -405, -45],
      ['-360°', -360, 0],
      ['-315°', -315, 45],
      ['-270°', -270, 90],
      ['-225°', -225, 135],
      ['-180°', -180, -180],
      ['-135°', -135, -135],
      [' -90°', -90, -90],
      [' -45°', -45, -45],
      ['   0°', 0, 0],
      ['  45°', 45, 45],
      ['  90°', 90, 90],
      [' 135°', 135, 135],
      [' 180°', 180, 180],
      [' 225°', 225, -135],
      [' 270°', 270, -90],
      [' 315°', 315, -45],
      [' 360°', 360, 0],
      [' 405°', 405, 45],
      [' 450°', 450, 90],
    ];

    it.each(testCases)('wraps %s to %i', (_label, input, expected) => {
      const result = wrap180(input);

      expect(result).toBe(expected);
    });
  });

  describe('wrap90', () => {
    const testCases: [string, number, number][] = [
      ['-450°', -450, -90],
      ['-405°', -405, -45],
      ['-360°', -360, 0],
      ['-315°', -315, 45],
      ['-270°', -270, 90],
      ['-225°', -225, 45],
      ['-180°', -180, 0],
      ['-135°', -135, -45],
      [' -90°', -90, -90],
      [' -45°', -45, -45],
      ['   0°', 0, 0],
      ['  45°', 45, 45],
      ['  90°', 90, 90],
      [' 135°', 135, 45],
      [' 180°', 180, 0],
      [' 225°', 225, -45],
      [' 270°', 270, -90],
      [' 315°', 315, -45],
      [' 360°', 360, 0],
      [' 405°', 405, 45],
      [' 450°', 450, 90],
    ];

    it.each(testCases)('wraps %s to %i', (_label, input, expected) => {
      const result = wrap90(input);

      expect(result).toBe(expected);
    });
  });
});
