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

import type { Format } from './types';

/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */
/* Geodesy representation conversion functions                        (c) Chris Veness 2002-2020  */
/*                                                                                   MIT Licence  */
/* www.movable-type.co.uk/scripts/latlong.html                                                    */
/* www.movable-type.co.uk/scripts/js/geodesy/geodesy-library.html#dms                             */
/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

/* eslint no-irregular-whitespace: [2, { skipComments: true }] */

/**
 * Latitude/longitude points may be represented as decimal degrees, or subdivided into sexagesimal
 * minutes and seconds. This module provides functions for parsing and representing degrees /
 * minutes / seconds.
 *
 * @module dms
 */

/* Degree-minutes-seconds (& cardinal directions) separator character */
let dmsSeparator = '\u202f'; // U+202F = 'narrow no-break space'

type DmsOutputFormat = 'd' | 'dm' | 'dms';
type LocaleSeparators = {
  thousands: string;
  decimal: string;
};
type Precision = 1 | 2 | 3;

const VALID_PRECISIONS = [1, 2, 3] as const;
const CARDINALS = [
  'N',
  'NNE',
  'NE',
  'ENE',
  'E',
  'ESE',
  'SE',
  'SSE',
  'S',
  'SSW',
  'SW',
  'WSW',
  'W',
  'WNW',
  'NW',
  'NNW',
] as const;

/**
 * Resolves the requested DMS output format and precision.
 *
 * @param format - Requested output format.
 * @param dp - Optional decimal-place override.
 * @returns The normalized format and precision to use.
 */
function resolveDmsFormat(
  format: Format,
  dp: number | undefined,
): { format: DmsOutputFormat; dp: number } {
  switch (format) {
    case 'dm':
      return { format: 'dm', dp: dp ?? 2 };
    case 'dms':
      return { format: 'dms', dp: dp ?? 0 };
    default:
      return { format: 'd', dp: dp ?? 4 };
  }
}

/**
 * Formats an absolute degree value using degree notation.
 *
 * @param absoluteDegrees - Unsigned degree value to format.
 * @param dp - Number of decimal places to include.
 * @returns Formatted degree text with zero-padded degrees.
 */
function formatDegrees(absoluteDegrees: number, dp: number): string {
  let degreeText = absoluteDegrees.toFixed(dp); // round/right-pad degrees
  if (absoluteDegrees < 100) {
    degreeText = `0${degreeText}`; // note may include decimals
  }
  if (absoluteDegrees < 10) {
    degreeText = `0${degreeText}`;
  }
  return `${degreeText}°`;
}

/**
 * Formats an absolute degree value using degree/minute notation.
 *
 * @param absoluteDegrees - Unsigned degree value to format.
 * @param dp - Number of decimal places to include for minutes.
 * @returns Formatted degree/minute text with zero-padded degrees.
 */
function formatDegreesMinutes(absoluteDegrees: number, dp: number): string {
  let wholeDegrees = Math.floor(absoluteDegrees); // get component deg
  let minutes = ((absoluteDegrees * 60) % 60).toFixed(dp); // round/right-pad
  if (Number(minutes) === 60) {
    minutes = (0).toFixed(dp);
    wholeDegrees++;
  } // check for rounding up
  const paddedDegrees = `000${wholeDegrees}`.slice(-3); // left-pad with leading zeros
  if (Number(minutes) < 10) {
    minutes = `0${minutes}`;
  }
  return `${paddedDegrees}°${dmsSeparator}${minutes}′`;
}

/**
 * Formats an absolute degree value using degree/minute/second notation.
 *
 * @param absoluteDegrees - Unsigned degree value to format.
 * @param dp - Number of decimal places to include for seconds.
 * @returns Formatted degree/minute/second text with zero-padded components.
 */
function formatDegreesMinutesSeconds(
  absoluteDegrees: number,
  dp: number,
): string {
  let wholeDegrees = Math.floor(absoluteDegrees); // get component deg
  let wholeMinutes = Math.floor((absoluteDegrees * 3600) / 60) % 60; // get component min
  let seconds = ((absoluteDegrees * 3600) % 60).toFixed(dp); // round/right-pad
  if (Number(seconds) === 60) {
    seconds = (0).toFixed(dp);
    wholeMinutes++;
  } // check for rounding up
  if (wholeMinutes === 60) {
    wholeMinutes = 0;
    wholeDegrees++;
  } // check for rounding up
  const paddedDegrees = `000${wholeDegrees}`.slice(-3);
  const paddedMinutes = `00${wholeMinutes}`.slice(-2);
  if (Number(seconds) < 10) {
    seconds = `0${seconds}`;
  }
  return (
    paddedDegrees +
    '°' +
    dmsSeparator +
    paddedMinutes +
    '′' +
    dmsSeparator +
    seconds +
    '″'
  );
}

let localeSeparatorsCache: LocaleSeparators | null = null;

/**
 * Returns cached locale-specific thousands and decimal separators.
 *
 * @returns Thousands and decimal separators for the current locale.
 */
function getLocaleSeparators(): LocaleSeparators {
  if (localeSeparatorsCache !== null) {
    return localeSeparatorsCache;
  }

  const locale = (123456.789).toLocaleString();
  localeSeparatorsCache = {
    thousands: locale.slice(3, 4),
    decimal: locale.slice(7, 8),
  };

  return localeSeparatorsCache;
}

// note Unicode Degree = U+00B0. Prime = U+2032, Double prime = U+2033

/**
 * Returns the separator used between DMS components and hemisphere suffixes.
 *
 * @returns The separator character used for formatted DMS output.
 *
 * @remarks
 * The default separator is U+202F (narrow no-break space).
 */
export function getDmsSeparator(): string {
  return dmsSeparator;
}

/**
 * Updates the separator used between DMS components and hemisphere suffixes.
 *
 * @param char - Separator inserted between degrees, minutes, seconds, and hemisphere suffixes.
 *
 * @remarks
 * The default separator is U+202F (narrow no-break space).
 *
 * @example
 * ```typescript
 * setDmsSeparator('');
 * ```
 */
export function setDmsSeparator(char: string): void {
  dmsSeparator = char;
}

/**
 * Parses a decimal-degree or DMS string into numeric degrees.
 *
 * @param dms - Decimal degrees or a DMS string to parse.
 * @returns Parsed coordinate in decimal degrees, or Number.NaN when parsing fails.
 *
 * @remarks
 * Accepts signed decimal degrees and DMS values with optional hemisphere suffixes.
 * Use fromLocale() to normalize locale-specific separators before parsing.
 *
 * @example
 * ```typescript
 * const lat = parseDms('51° 28′ 40.37″ N');
 * const lon = parseDms('000° 00′ 05.29″ W');
 * ```
 */
export function parseDms(dms?: string | number): number {
  const dmsString = String(dms);

  // check for signed decimal degrees without NSEW, if so return it directly
  if (
    !Number.isNaN(Number.parseFloat(dmsString)) &&
    Number.isFinite(Number(dms))
  ) {
    return Number(dms);
  }

  // strip off any sign or compass dir'n & split out separate d/m/s
  const dmsParts = dmsString
    .trim()
    .replace(/^-/, '')
    .replace(/[NSEW]$/i, '')
    .split(/[^0-9.,]+/)
    .filter((part) => part !== '');

  if (dmsParts.length === 0) {
    return Number.NaN;
  }

  // and convert to decimal degrees...
  let deg = Number.NaN;
  switch (dmsParts.length) {
    case 3: // interpret 3-part result as d/m/s
      deg =
        Number(dmsParts[0]) +
        Number(dmsParts[1]) / 60 +
        Number(dmsParts[2]) / 3600;
      break;
    case 2: // interpret 2-part result as d/m
      deg = Number(dmsParts[0]) + Number(dmsParts[1]) / 60;
      break;
    case 1: // just d (possibly decimal) or non-separated dddmmss
      deg = Number(dmsParts[0]);
      break;
    default:
      return Number.NaN;
  }
  if (/^-|[WS]$/i.test(dmsString.trim())) {
    deg = -deg; // take '-', west and south as -ve
  }

  return Number(deg);
}

/**
 * Converts decimal degrees to a DMS-formatted string.
 *
 * @param deg - Decimal degrees to format.
 * @param format - Output format: 'd', 'dm', or 'dms'.
 * @param dp - Optional decimal-place override for the selected format.
 * @returns Formatted DMS string, or null when deg is NaN or infinite.
 *
 * @remarks
 * Adds degree, prime, and double-prime symbols, discards the sign, and zero-pads
 * degrees to three digits. Latitude callers can remove the leading zero with
 * slice(1) before appending a hemisphere suffix.
 *
 * @example
 * ```typescript
 * toDms(51.47788); // '051.4779°'
 * toDms(51.47788, 'dm'); // '051° 28.67′'
 * toDms(51.47788, 'dms'); // '051° 28′ 40″'
 * ```
 */
export function toDms(
  deg: number,
  format: Format = 'd',
  dp?: number,
): string | null {
  if (Number.isNaN(deg) || !Number.isFinite(deg)) {
    return null;
  }

  const { format: resolvedFormat, dp: resolvedDp } = resolveDmsFormat(
    format,
    dp,
  );
  const absoluteDegrees = Math.abs(deg); // unsigned result ready for appending compass dir'n

  switch (resolvedFormat) {
    case 'dm':
      return formatDegreesMinutes(absoluteDegrees, resolvedDp);
    case 'dms':
      return formatDegreesMinutesSeconds(absoluteDegrees, resolvedDp);
    default:
      return formatDegrees(absoluteDegrees, resolvedDp);
  }
}

/**
 * Converts decimal degrees to a latitude DMS string.
 *
 * @param deg - Latitude in decimal degrees.
 * @param format - Output format: 'd', 'dm', or 'dms'.
 * @param dp - Optional decimal-place override for the selected format.
 * @returns Formatted latitude string, or '–' when deg is NaN or infinite.
 *
 * @example
 * ```typescript
 * const lat = toLat(-3.62, 'dms'); // '03° 37′ 12″ S'
 * ```
 */
export function toLat(deg: number, format?: Format, dp?: number): string {
  const lat = toDms(wrap90(deg), format, dp);
  if (lat === null) {
    return '–';
  }
  const hemisphere = deg < 0 ? 'S' : 'N';
  return lat.slice(1) + dmsSeparator + hemisphere; // knock off initial '0' for lat!
}

/**
 * Converts decimal degrees to a longitude DMS string.
 *
 * @param deg - Longitude in decimal degrees.
 * @param format - Output format: 'd', 'dm', or 'dms'.
 * @param dp - Optional decimal-place override for the selected format.
 * @returns Formatted longitude string, or '–' when deg is NaN or infinite.
 *
 * @example
 * ```typescript
 * const lon = toLon(-3.62, 'dms'); // '003° 37′ 12″ W'
 * ```
 */
export function toLon(deg: number, format?: Format, dp?: number): string {
  const lon = toDms(wrap180(deg), format, dp);
  const direction = deg < 0 ? 'W' : 'E';
  return lon === null ? '–' : lon + dmsSeparator + direction;
}

/**
 * Converts decimal degrees to a bearing DMS string.
 *
 * @param deg - Bearing in decimal degrees.
 * @param format - Output format: 'd', 'dm', or 'dms'.
 * @param dp - Optional decimal-place override for the selected format.
 * @returns Formatted bearing string, or '–' when deg is NaN or infinite.
 *
 * @example
 * ```typescript
 * const bearing = toBrng(-3.62, 'dms'); // '356° 22′ 48″'
 * ```
 */
export function toBrng(deg: number, format?: Format, dp?: number): string {
  const brng = toDms(wrap360(deg), format, dp);
  return brng === null ? '–' : brng.replace('360', '0'); // just in case rounding took us up to 360°!
}

/**
 * Converts a locale-formatted DMS string to JavaScript comma/dot separators.
 *
 * @param str - DMS string that uses locale-specific thousands and decimal separators.
 * @returns DMS string rewritten with JavaScript separators.
 *
 * @remarks
 * Thousands and decimal separators are only rewritten when followed by a digit so
 * combined latitude/longitude strings keep their coordinate delimiter intact.
 *
 * @example
 * ```typescript
 * const lat = fromLocale('51°28′40,12″N');
 * const lon = fromLocale('000°00′05,29″W');
 * ```
 */
export function fromLocale(str: string): string {
  const separator = getLocaleSeparators();
  return str
    .replace(separator.thousands, '⁜')
    .replace(separator.decimal, '.')
    .replace('⁜', ',');
}

/**
 * Converts a JavaScript-formatted DMS string to locale-specific separators.
 *
 * @param str - DMS string or numeric string that uses JavaScript comma/dot separators.
 * @returns String rewritten with locale-specific separators.
 *
 * @remarks
 * This helper can also format ordinary numeric strings such as distances.
 *
 * @example
 * ```typescript
 * const formattedNumber = toLocale('123,456.789');
 * const formattedDms = toLocale('51°28′40.12″N, 000°00′05.31″W');
 * ```
 */
export function toLocale(str: string): string {
  const separator = getLocaleSeparators();
  return str
    .replace(/,(\d)/, '⁜$1')
    .replace('.', separator.decimal)
    .replace('⁜', separator.thousands);
}

/**
 * Returns the compass point for a bearing.
 *
 * @param bearing - Bearing in degrees clockwise from north.
 * @param precision - Compass precision: 1 for cardinal, 2 for intercardinal, or 3 for secondary-intercardinal points.
 * @returns Compass point for the supplied bearing.
 * @throws {RangeError} When precision is not 1, 2, or 3.
 *
 * @example
 * ```typescript
 * const secondary = compassPoint(24); // 'NNE'
 * const cardinal = compassPoint(24, 1); // 'N'
 * ```
 */
export function compassPoint(
  bearing: number,
  precision: Precision = 3,
): string {
  if (!VALID_PRECISIONS.includes(precision)) {
    throw new RangeError(`invalid precision ‘${precision}’`);
  }

  const normalizedBearing = wrap360(bearing);
  const pointCount = 4 * 2 ** (precision - 1);
  const cardinalIndex =
    ((Math.round((normalizedBearing * pointCount) / 360) % pointCount) * 16) /
    pointCount;

  return CARDINALS[cardinalIndex] ?? '';
}

/**
 * Wraps latitude degrees into the -90..90 range.
 *
 * @param degrees - Latitude in decimal degrees to normalize.
 * @returns Latitude wrapped into the -90..90 range.
 */
export function wrap90(degrees: number): number {
  if (-90 <= degrees && degrees <= 90) {
    return degrees; // avoid rounding due to arithmetic ops if within range
  }

  // latitude wrapping requires a triangle wave function; a general triangle wave is
  //     f(x) = 4a/p ⋅ | (x-p/4)%p - p/2 | - a
  // where a = amplitude, p = period, % = modulo; however, JavaScript '%' is a remainder operator
  // not a modulo operator - for modulo, replace 'x%n' with '((x%n)+n)%n'
  const x = degrees;
  const a = 90;
  const p = 360;
  return ((4 * a) / p) * Math.abs(((((x - p / 4) % p) + p) % p) - p / 2) - a;
}

/**
 * Wraps longitude degrees into the -180..180 range.
 *
 * @param degrees - Longitude in decimal degrees to normalize.
 * @returns Longitude wrapped into the -180..180 range.
 */
export function wrap180(degrees: number): number {
  if (-180 <= degrees && degrees <= 180) {
    return degrees; // avoid rounding due to arithmetic ops if within range
  }

  // longitude wrapping requires a sawtooth wave function; a general sawtooth wave is
  //     f(x) = (2ax/p - p/2) % p - a
  // where a = amplitude, p = period, % = modulo; however, JavaScript '%' is a remainder operator
  // not a modulo operator - for modulo, replace 'x%n' with '((x%n)+n)%n'
  const x = degrees;
  const a = 180;
  const p = 360;
  return (((((2 * a * x) / p - p / 2) % p) + p) % p) - a;
}

/**
 * Wraps bearing degrees into the 0..360 range.
 *
 * @param degrees - Bearing in decimal degrees to normalize.
 * @returns Bearing wrapped into the 0..360 range.
 */
export function wrap360(degrees: number): number {
  if (0 <= degrees && degrees < 360) {
    return degrees; // avoid rounding due to arithmetic ops if within range
  }

  // bearing wrapping requires a sawtooth wave function with a vertical offset equal to the
  // amplitude and a corresponding phase shift; this changes the general sawtooth wave function from
  //     f(x) = (2ax/p - p/2) % p - a
  // to
  //     f(x) = (2ax/p) % p
  // where a = amplitude, p = period, % = modulo; however, JavaScript '%' is a remainder operator
  // not a modulo operator - for modulo, replace 'x%n' with '((x%n)+n)%n'
  const x = degrees;
  const a = 180;
  const p = 360;
  return ((((2 * a * x) / p) % p) + p) % p;
}
