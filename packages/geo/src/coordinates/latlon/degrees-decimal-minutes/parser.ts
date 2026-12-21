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

import { fromTemplate } from '@/patterning';
import {
  BEARINGS,
  type Format,
  LIMITS,
  PARTIAL_PATTERNS,
  SYMBOL_PATTERNS,
  SYMBOLS,
} from '../internal';
import { inRange } from '../internal/in-range';
import { createParser, type Parser } from '../internal/parse-format';
import type { ParseResults } from '../internal/parse';

type DegreesDecimalMinutes = {
  bear: string;
  deg: string;
  min: string;
};

const checks = {
  deg: (deg: string, limit: number) => {
    const num = Number.parseFloat(deg);
    if (Number.isNaN(num)) {
      return `Degrees value (${deg}) is not a valid number.`;
    }
    if (num > limit) {
      return `Degrees value (${deg}) exceeds max value (${limit}).`;
    }

    if (deg.includes('.')) {
      return `Degrees value (${deg}) must not include decimal value.`;
    }
  },
  min: (min: string) => inRange('Minutes', min, 59.999999999),
  sec: (val: string) => {
    if (val.includes(SYMBOLS.SECONDS)) {
      return `Seconds indicator (${SYMBOLS.SECONDS}) not valid in Degree Decimal Minutes.`;
    }
  },
};

const formats = {
  LATLON: fromTemplate(
    PARTIAL_PATTERNS,
    `degLat minDec NS ${SYMBOLS.DIVIDER} degLon minDec EW`,
  ),
  LONLAT: fromTemplate(
    PARTIAL_PATTERNS,
    `degLon minDec EW ${SYMBOLS.DIVIDER} degLat minDec NS`,
  ),
};

/**
 * Creates a validator for one coordinate half in degrees decimal minutes.
 *
 * @param format - The coordinate format (LATLON or LONLAT).
 * @returns Function taking a coordinate half and its axis index (0 or 1), returning `[[deg, min, bear], []]` on success or `[[], errors]` on failure.
 *
 * @remarks
 * Degrees must be integers within the axis limit, and minutes must be
 * 0-59.999.... Seconds indicators are rejected. A leading minus sign on degrees
 * is converted to the negative bearing (S/W). A missing bearing is inferred
 * from the format and axis index. Empty minutes default to '0'.
 *
 * @example
 * ```typescript
 * const validator = identifyErrors('LATLON');
 * const result = validator({ deg: '91', min: '0', bear: 'N' }, 0);
 * // [[], ['Degrees value (91) exceeds max value (90).']]
 * ```
 */
function identifyErrors(
  format: Format,
): (arg: DegreesDecimalMinutes | undefined, i: number) => ParseResults {
  return (arg, i): ParseResults => {
    if (!arg) {
      return [[], ['Invalid coordinate value.']] as ParseResults;
    }

    let { bear, deg, min } = arg;

    deg ??= '0';
    min ||= '0';

    const isNegative: 0 | 1 = SYMBOL_PATTERNS.NEGATIVE_SIGN.test(deg) ? 1 : 0;
    const bearingOptions = BEARINGS[format][i] as [string, string];

    if (!bear || isNegative) {
      bear = bearingOptions[isNegative];
      deg = Math.abs(Number.parseFloat(deg)).toString();
    }

    const errors = [
      checks.deg(deg, LIMITS[format][i] ?? 0),
      checks.min(min),
      checks.sec([bear, deg, min].join('')),
    ].filter((e): e is string => Boolean(e));

    return (
      errors.length ? [[], errors] : [[deg, min, bear], []]
    ) as ParseResults;
  };
}

/**
 * Identifies the bearing, degree, and minute components of one coordinate half.
 *
 * @param half - Array of 1-3 tokens representing one coordinate component.
 * @returns Object with `bear`, `deg`, and `min` (symbols preserved), or undefined if the tokens cannot be classified.
 *
 * @remarks
 * Classification uses the symbol patterns first, then falls back to token
 * position (first is degrees, second is minutes, last is bearing).
 *
 * @example
 * ```typescript
 * identifyPieces(['45', '30.5', 'N']);
 * // { bear: 'N', deg: '45', min: '30.5' }
 * ```
 *
 * @example
 * ```typescript
 * identifyPieces(['122°', "25.164'", 'W']);
 * // { bear: 'W', deg: '122°', min: "25.164'" }
 * ```
 */
function identifyPieces(half: string[]):
  | {
      bear: string;
      deg: string;
      min: string;
    }
  | undefined {
  if (half.length < 1 || half.length > 3) {
    return;
  }

  const asString = half.join(' ');
  const places = { bear: '', deg: '', min: '' };
  const keys = ['deg', 'min'] as (keyof typeof places)[];
  const test = (r: RegExp, b: boolean, v: string) =>
    r.test(v) || (r.test(asString) && b);

  return half.reduce<typeof places | undefined>((acc, token, i, { length }) => {
    if (!acc) {
      return undefined;
    }
    if (test(SYMBOL_PATTERNS.NSEW, i === length - 1, token)) {
      acc.bear ||= token;
    } else if (test(SYMBOL_PATTERNS.DEGREES, i === 0, token)) {
      acc.deg ||= token;
    } else if (test(SYMBOL_PATTERNS.MINUTES, i === 1, token)) {
      acc.min ||= token;
    } else {
      const key = keys.find((k) => !acc[k]);
      if (!key) {
        return undefined;
      }
      acc[key] = token;
    }

    return acc;
  }, places);
}

/**
 * Parses a Degrees Decimal Minutes coordinate string.
 *
 * @param format - Expected axis order (LATLON or LONLAT).
 * @param input - Raw coordinate string to parse.
 * @returns A tuple of normalized string tokens (including the `/` divider) and an error list. Tokens are empty when errors exist.
 *
 * @remarks
 * Degrees must be integers, minutes must be 0-59.999..., and seconds
 * indicators are rejected.
 *
 * @example
 * ```typescript
 * parseDegreesDecimalMinutes('LATLON', "45° 30.0' N / 122° 15.0' W");
 * // [['45', '30', 'N', '/', '122', '15', 'W'], []]
 * ```
 *
 * @example
 * ```typescript
 * parseDegreesDecimalMinutes('LONLAT', "122° 15.0' W / 45° 30.0' N");
 * // [['122', '15', 'W', '/', '45', '30', 'N'], []]
 *
 * parseDegreesDecimalMinutes('LATLON', "91° 0.0' N / 122° 15.0' W");
 * // [[], ['[ERROR] Degrees value (91°) exceeds max value (90).']]
 * ```
 */
export const parseDegreesDecimalMinutes: Parser =
  createParser<DegreesDecimalMinutes>({
    formats,
    identifyErrors,
    identifyPieces,
  });

export { identifyErrors as _identifyErrors, identifyPieces as _identifyPieces };
