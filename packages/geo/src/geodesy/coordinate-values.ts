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

/*
 * Value-level helpers shared by the point classes (latlon-ellipsoidal, latlon-spherical):
 * guards for the accepted input shapes, and conversion of a single latitude/longitude value
 * (number, numeric string, or deg-min-sec string) to wrapped decimal degrees.
 */

import { parseDms, wrap90, wrap180 } from './dms';
import type {
  CoordinateInput,
  CoordinateValue,
  GeoJsonPoint,
  LatLonObject,
} from './types';

/**
 * Checks whether a value is a type a coordinate can be supplied as.
 *
 * @param value - Value to check.
 * @returns True if the value is a number or a string.
 *
 * @example
 * ```typescript
 * isCoordinateInput('52°12′18″N'); // true
 * isCoordinateInput(null); // false
 * ```
 */
export function isCoordinateInput(value: unknown): value is CoordinateInput {
  return typeof value === 'number' || typeof value === 'string';
}

/**
 * Distinguishes a GeoJSON `Point` from a plain `{ lat, lon }` object.
 *
 * @param value - Object form of a point.
 * @returns True if the value is a GeoJSON `Point` with a coordinates array.
 *
 * @example
 * ```typescript
 * isGeoJsonPoint({ type: 'Point', coordinates: [0.119, 52.205] }); // true
 * isGeoJsonPoint({ lat: 52.205, lon: 0.119 }); // false
 * ```
 */
export function isGeoJsonPoint(
  value: LatLonObject | GeoJsonPoint,
): value is GeoJsonPoint {
  return (
    'type' in value &&
    value.type === 'Point' &&
    Array.isArray(value.coordinates)
  );
}

/**
 * Converts a coordinate value to wrapped decimal degrees, rejecting null and unparseable input.
 *
 * @param value - Number, numeric string, or deg-min-sec string to convert.
 * @param label - Name used in the error message, such as `lat`.
 * @param wrapCoordinate - Wraps the parsed degrees into the valid range for the axis.
 * @returns Wrapped coordinate in decimal degrees.
 * @throws {TypeError} When the value is null, undefined, blank, or cannot be parsed.
 */
function normalizeAngleValue(
  value: CoordinateValue,
  label: string,
  wrapCoordinate: (degrees: number) => number,
): number {
  if (value == null) {
    throw new TypeError(`invalid ${label} ‘${value}’`);
  }

  // strings go through parseDms only: it handles plain decimals itself and rejects blank input,
  // which Number() would silently coerce to 0
  const normalized = wrapCoordinate(
    typeof value === 'number' ? value : parseDms(value),
  );

  if (Number.isNaN(normalized)) {
    throw new TypeError(`invalid ${label} ‘${value}’`);
  }

  return normalized;
}

/**
 * Converts a latitude (number, numeric string, or deg-min-sec string) to decimal degrees wrapped
 * into -90..90.
 *
 * @param value - Latitude to convert.
 * @param label - Name used in the error message, such as `lat`.
 * @returns Latitude in decimal degrees.
 * @throws {TypeError} When the value is null, undefined, or not a valid latitude.
 *
 * @example
 * ```typescript
 * normalizeLatitudeValue('52° 30′ N', 'lat'); // 52.5
 * normalizeLatitudeValue('x', 'lat'); // throws TypeError: invalid lat ‘x’
 * ```
 */
export function normalizeLatitudeValue(
  value: CoordinateValue,
  label: string,
): number {
  // fast path: wrap90 returns an in-range number unchanged, so skip the generic conversion
  // (NaN fails both comparisons and falls through to be rejected)
  if (typeof value === 'number' && value >= -90 && value <= 90) {
    return value;
  }

  return normalizeAngleValue(value, label, wrap90);
}

/**
 * Converts a longitude (number, numeric string, or deg-min-sec string) to decimal degrees wrapped
 * into -180..180.
 *
 * @param value - Longitude to convert.
 * @param label - Name used in the error message, such as `lon`.
 * @returns Longitude in decimal degrees.
 * @throws {TypeError} When the value is null, undefined, or not a valid longitude.
 *
 * @example
 * ```typescript
 * normalizeLongitudeValue('000° 30′ W', 'lon'); // -0.5
 * normalizeLongitudeValue(190, 'lon'); // -170
 * ```
 */
export function normalizeLongitudeValue(
  value: CoordinateValue,
  label: string,
): number {
  // fast path: wrap180 returns an in-range number unchanged, so skip the generic conversion
  // (NaN fails both comparisons and falls through to be rejected)
  if (typeof value === 'number' && value >= -180 && value <= 180) {
    return value;
  }

  return normalizeAngleValue(value, label, wrap180);
}

/**
 * Parses a latitude to decimal degrees wrapped into -90..90, without throwing.
 *
 * @param value - Latitude to parse.
 * @returns Latitude in decimal degrees, or `Number.NaN` when the value is not a number or string,
 *   or cannot be parsed.
 *
 * @example
 * ```typescript
 * parseLatitudeValue('52° 30′ N'); // 52.5
 * parseLatitudeValue(null); // NaN
 * ```
 */
export function parseLatitudeValue(value: unknown): number {
  return isCoordinateInput(value) ? wrap90(parseDms(value)) : Number.NaN;
}

/**
 * Parses a longitude to decimal degrees wrapped into -180..180, without throwing.
 *
 * @param value - Longitude to parse.
 * @returns Longitude in decimal degrees, or `Number.NaN` when the value is not a number or string,
 *   or cannot be parsed.
 *
 * @example
 * ```typescript
 * parseLongitudeValue('000° 30′ W'); // -0.5
 * parseLongitudeValue(undefined); // NaN
 * ```
 */
export function parseLongitudeValue(value: unknown): number {
  return isCoordinateInput(value) ? wrap180(parseDms(value)) : Number.NaN;
}
