// __private-exports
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
import {
  _identifyErrors,
  _identifyPieces,
  parseDegreesDecimalMinutes,
} from './parser';

describe('DDM identifyPieces', () => {
  it('returns undefined for empty array', () => {
    expect(_identifyPieces([])).toBeUndefined();
  });

  it('returns undefined for array exceeding max length', () => {
    expect(_identifyPieces(['45', '30.5', 'N', 'extra'])).toBeUndefined();
  });

  it('propagates undefined accumulator from prior iteration', () => {
    // Force acc to become undefined: fill deg and min, then add a non-matching
    // token that exhausts available keys
    const result = _identifyPieces(['45', '30.5', '99']);
    // All three slots (deg, min) are filled by first two; third has no key -> undefined
    expect(result).toBeUndefined();
  });

  it('assigns deg, min, and bear correctly', () => {
    expect(_identifyPieces(['45', '30.5', 'N'])).toEqual({
      bear: 'N',
      deg: '45',
      min: '30.5',
    });
  });

  it('assigns single token as deg', () => {
    expect(_identifyPieces(['45'])).toEqual({ bear: '', deg: '45', min: '' });
  });

  it('assigns two tokens as deg and min', () => {
    expect(_identifyPieces(['45', '30.5'])).toEqual({
      bear: '',
      deg: '45',
      min: '30.5',
    });
  });
});

describe('DDM identifyErrors', () => {
  const latlon = _identifyErrors('LATLON');

  it('returns error for undefined arg', () => {
    const [tokens, errors] = latlon(undefined, 0);
    expect(tokens).toEqual([]);
    expect(errors).toEqual(['Invalid coordinate value.']);
  });

  it.each([
    [{ bear: '', deg: '-45', min: '30.5' }, 0, ['45', '30.5', 'S']],
    [{ bear: '', deg: '45', min: '30.5' }, 0, ['45', '30.5', 'N']],
    [{ bear: '', deg: '-75', min: '20.3' }, 1, ['75', '20.3', 'W']],
  ])(
    'assigns a bearing when none is given: %j at index %i',
    (input, i, expected) => {
      const [tokens, errors] = latlon(input, i);
      expect(errors).toEqual([]);
      expect(tokens).toEqual(expected);
    },
  );

  it('defaults deg and min to 0 when nullish', () => {
    // Arrange
    const input = { bear: 'N' } as unknown as NonNullable<
      Parameters<typeof latlon>[0]
    >;

    // Act
    const [tokens, errors] = latlon(input, 0);

    // Assert
    expect(errors).toEqual([]);
    expect(tokens).toEqual(['0', '0', 'N']);
  });

  it('defaults empty minutes to zero', () => {
    // Arrange
    const input = { bear: 'N', deg: '45', min: '' };

    // Act
    const [tokens, errors] = latlon(input, 0);

    // Assert
    expect(errors).toEqual([]);
    expect(tokens).toEqual(['45', '0', 'N']);
  });

  it.each([
    ['91', 0, 'Degrees value (91) exceeds max value (90).'],
    ['181', 1, 'Degrees value (181) exceeds max value (180).'],
    ['45.5', 0, 'Degrees value (45.5) must not include decimal value.'],
    ['abc', 0, 'Degrees value (abc) is not a valid number.'],
  ])('rejects degrees %s at index %i', (deg, i, message) => {
    const [tokens, errors] = latlon({ bear: 'N', deg, min: '0' }, i);
    expect(tokens).toEqual([]);
    expect(errors).toContain(message);
  });

  it('rejects minutes of 60 or more', () => {
    const [tokens, errors] = latlon({ bear: 'N', deg: '45', min: '60' }, 0);
    expect(tokens).toEqual([]);
    expect(errors).toEqual([
      'Minutes value (60) exceeds max value (59.999999999).',
    ]);
  });

  it('rejects a seconds indicator', () => {
    const [tokens, errors] = latlon({ bear: 'N', deg: '45', min: '30"' }, 0);
    expect(tokens).toEqual([]);
    expect(errors).toEqual([
      'Seconds indicator (") not valid in Degree Decimal Minutes.',
    ]);
  });

  it('collects every error when several checks fail', () => {
    const [tokens, errors] = latlon({ bear: 'N', deg: '91', min: '30"' }, 0);
    expect(tokens).toEqual([]);
    expect(errors).toEqual([
      'Degrees value (91) exceeds max value (90).',
      'Seconds indicator (") not valid in Degree Decimal Minutes.',
    ]);
  });

  it('collects degrees and minutes errors together', () => {
    const [tokens, errors] = latlon({ bear: 'N', deg: '91', min: '60' }, 0);
    expect(tokens).toEqual([]);
    expect(errors).toEqual([
      'Degrees value (91) exceeds max value (90).',
      'Minutes value (60) exceeds max value (59.999999999).',
    ]);
  });

  it.each([
    ['90', '0', ['90', '0', 'N']],
    ['45', '59.999999999', ['45', '59.999999999', 'N']],
  ])('accepts the boundary value deg %s min %s', (deg, min, expected) => {
    const [tokens, errors] = latlon({ bear: 'N', deg, min }, 0);
    expect(errors).toEqual([]);
    expect(tokens).toEqual(expected);
  });

  it('rejects a negative decimal degrees value after the sign is stripped', () => {
    const [tokens, errors] = latlon({ bear: '', deg: '-45.5', min: '1' }, 0);
    expect(tokens).toEqual([]);
    expect(errors).toEqual([
      'Degrees value (45.5) must not include decimal value.',
    ]);
  });

  it('rejects a negative out-of-range degrees value', () => {
    const [tokens, errors] = latlon({ bear: '', deg: '-91', min: '1' }, 0);
    expect(tokens).toEqual([]);
    expect(errors).toEqual(['Degrees value (91) exceeds max value (90).']);
  });

  it('rejects negative minutes', () => {
    const [tokens, errors] = latlon({ bear: 'N', deg: '45', min: '-5' }, 0);
    expect(tokens).toEqual([]);
    expect(errors).toEqual(['Minutes value (-5) must be positive.']);
  });

  it('lets a negative sign override an explicit bearing', () => {
    const [tokens, errors] = latlon({ bear: 'N', deg: '-45', min: '30.5' }, 0);
    expect(errors).toEqual([]);
    expect(tokens).toEqual(['45', '30.5', 'S']);
  });
});

describe('parseDegreesDecimalMinutes', () => {
  it('parses LATLON', () => {
    const [tokens, errors] = parseDegreesDecimalMinutes(
      'LATLON',
      "45° 30.0' N / 122° 15.0' W",
    );
    expect(errors).toEqual([]);
    expect(tokens).toEqual(['45', '30', 'N', '/', '122', '15', 'W']);
  });

  it('parses LONLAT', () => {
    const [tokens, errors] = parseDegreesDecimalMinutes(
      'LONLAT',
      "122° 15.0' W / 45° 30.0' N",
    );
    expect(errors).toEqual([]);
    expect(tokens).toEqual(['122', '15', 'W', '/', '45', '30', 'N']);
  });

  it('returns errors for out-of-range latitude', () => {
    const [tokens, errors] = parseDegreesDecimalMinutes(
      'LATLON',
      "91° 0.0' N / 122° 15.0' W",
    );
    expect(tokens).toEqual([]);
    expect(errors).toEqual([
      '[ERROR] Degrees value (91°) exceeds max value (90).',
    ]);
  });

  it('rejects a seconds indicator', () => {
    const [tokens, errors] = parseDegreesDecimalMinutes(
      'LATLON',
      `45° 30.0" N / 122° 15.0' W`,
    );
    expect(tokens).toEqual([]);
    expect(errors).toEqual([
      '[ERROR] Seconds indicator (") not valid in Degree Decimal Minutes.',
    ]);
  });

  it('applies negative signs without bearings as S and W', () => {
    const [tokens, errors] = parseDegreesDecimalMinutes(
      'LATLON',
      "-45° 30.0' / -122° 15.0'",
    );
    expect(errors).toEqual([]);
    expect(tokens).toEqual(['45', '30', 'S', '/', '122', '15', 'W']);
  });
});
