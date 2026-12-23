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

import { createLoggerDomain } from '@/utils/logger';

const logger = createLoggerDomain('[CoordinateField]');

/**
 * Coordinate Conversion Utilities
 *
 * This module provides utilities for converting between:
 * 1. Segment values (user input) → Coordinate strings (for @accelint/geo parsing)
 * 2. Coordinate strings (from @accelint/geo output) → Segment values (for display)
 * 3. Decimal Degrees (internal format) ↔ Display format segment values
 *
 * All conversions use the local @accelint/geo package for accurate coordinate parsing
 * and conversion between coordinate systems.
 *
 * ## Architecture: Bridge Layer Between UI and Geo Package
 *
 * This module serves as a bridge layer to handle the impedance mismatch between:
 * - **UI Requirements**: Individual segment fields (e.g., degrees, minutes, seconds, direction)
 * - **Geo Package API**: numeric coordinate parts plus complete coordinate strings
 *
 * ### The Two Conversion Directions
 *
 * The @accelint/geo package exposes both structured, per-axis parts and string
 * formatters, so each direction reads whichever surface fits:
 *
 * - **Display Segments → DD** builds a coordinate string from the user's segments
 *   and hands it to geo's parser for validation and conversion to Decimal Degrees.
 *
 * - **DD → Display Segments** reads geo's structured parts directly —
 *   `toDdmParts`/`toDmsParts` per axis for the angular systems, and
 *   `toMgrsParts`/`toUtmParts` for the grid systems — and maps the numeric
 *   `degrees`/`minutes`/`seconds` and `hemisphere` fields straight into segment
 *   arrays. No intermediate string is formatted and re-parsed.
 *
 * The parts API returns the exact segment components this component needs:
 * - DDM: ['40', '42.768', 'N', '74', '0.36', 'W']
 * - DMS: ['40', '42', '46.08', 'N', '74', '0', '21.6', 'W']
 *
 * Grid systems (MGRS/UTM) signal coordinates they cannot represent (latitudes
 * outside 80°S–84°N, or a longitude of exactly +180°) through geo's
 * discriminated `{ ok }` result rather than by matching thrown error text; an
 * `ok: false` result maps to this module's unavailable-grid message.
 */

import {
  coordinateSystems,
  createCoordinate,
} from '@accelint/geo/coordinates/coordinate';
import { toDdmParts } from '@accelint/geo/coordinates/latlon/degrees-decimal-minutes/formatter';
import { toDmsParts } from '@accelint/geo/coordinates/latlon/degrees-minutes-seconds/formatter';
import { formatCoordinateSystem } from '@accelint/geo/coordinates/latlon/internal/format';
import { toPlainDecimalString } from '@accelint/geo/coordinates/latlon/internal/plain-decimal';
import { isValidNumericCoordinate } from '@accelint/geo/coordinates/latlon/internal/validate';
import {
  formatMgrsParts,
  toMgrsParts,
} from '@accelint/geo/coordinates/mgrs/parts';
import {
  formatUtmParts,
  type GridPartsResult,
  toUtmParts,
} from '@accelint/geo/coordinates/utm/parts';
import {
  COORDINATE_SYSTEMS,
  type CoordinateSystem,
  type CoordinateValue,
  type ParsedCoordinateMatch,
} from './types';

/** Epsilon for coordinate equality comparison (≈11cm precision at equator) */
export const COORDINATE_EPSILON = 0.000001;

/**
 * Error message constants for coordinate format conversion
 * @internal
 */
export const COORDINATE_ERROR_MESSAGES = {
  INVALID: 'Invalid coordinate',
  CONVERSION_FAILED: 'Conversion failed',
  NOT_AVAILABLE_AT_POLES: 'MGRS and UTM unavailable for this coordinate',
} as const;

/**
 * Result of coordinate format conversion
 */
export interface CoordinateFormatResult {
  /** The formatted coordinate string or error message */
  value: string;
  /** Whether the coordinate format is valid and can be used/copied */
  isValid: boolean;
}

/** Decimal places retained when rendering a decimal-degrees value for display. */
const DD_DISPLAY_PRECISION = 10;

/**
 * Renders a signed decimal-degrees value for display: rounded to 10 decimal
 * places, in plain (never exponential) notation with no trailing zeros.
 *
 * The rounding hides float artifacts (`0.1 + 0.2` renders as `'0.3'`) and geo's
 * `toPlainDecimalString` keeps sub-`1e-6` magnitudes parseable (`String(1e-7)`
 * would give `'1e-7'`, which the segment parsers reject). Shared by the DD
 * segment and full-string renderers so the two cannot disagree on precision.
 *
 * @param value - Signed decimal-degrees value.
 * @returns The rendered value, e.g. `'40.7128'`, `'-74.006'`, `'0'`.
 *
 * @internal
 */
function formatDecimalDegreesValue(value: number): string {
  return toPlainDecimalString(Number(value.toFixed(DD_DISPLAY_PRECISION)));
}

/**
 * Format DD (Decimal Degrees) segments to coordinate string
 *
 * Bridge function that builds a coordinate string from UI segment values
 * for passing to the geo package parser. Part of the Segments → String → Geo Parse flow.
 *
 * @internal
 */
function formatDDSegments(segments: string[]): string | null {
  if (segments.length < 2) {
    return null;
  }
  const latNum = Number.parseFloat(segments[0] as string);
  const lonNum = Number.parseFloat(segments[1] as string);

  if (Number.isNaN(latNum) || Number.isNaN(lonNum)) {
    return null;
  }

  // Plain notation: `${1e-7}` would be '1e-7', which geo's lexer mis-reads.
  return formatCoordinateSystem(
    'LATLON',
    [latNum, lonNum],
    toPlainDecimalString,
  );
}

/**
 * Format DDM (Degrees Decimal Minutes) segments to coordinate string
 *
 * Bridge function that builds a coordinate string from UI segment values
 * for passing to the geo package parser. Part of the Segments → String → Geo Parse flow.
 *
 * @internal
 */
function formatDDMSegments(segments: string[]): string | null {
  if (segments.length < 6) {
    return null;
  }
  return `${segments[0]}° ${segments[1]}' ${segments[2]}, ${segments[3]}° ${segments[4]}' ${segments[5]}`;
}

/**
 * Format DMS (Degrees Minutes Seconds) segments to coordinate string
 *
 * Bridge function that builds a coordinate string from UI segment values
 * for passing to the geo package parser. Part of the Segments → String → Geo Parse flow.
 *
 * @internal
 */
function formatDMSSegments(segments: string[]): string | null {
  if (segments.length < 8) {
    return null;
  }
  return `${segments[0]}° ${segments[1]}' ${segments[2]}" ${segments[3]}, ${segments[4]}° ${segments[5]}' ${segments[6]}" ${segments[7]}`;
}

/**
 * Format MGRS (Military Grid Reference System) segments to coordinate string
 *
 * Bridge function that builds a coordinate string from UI segment values
 * for passing to the geo package parser. Part of the Segments → String → Geo Parse flow.
 *
 * @internal
 */
function formatMGRSSegments(segments: string[]): string | null {
  if (segments.length < 5) {
    return null;
  }
  return `${segments[0]}${segments[1]} ${segments[2]} ${segments[3]} ${segments[4]}`;
}

/**
 * Format UTM (Universal Transverse Mercator) segments to coordinate string
 *
 * Bridge function that builds a coordinate string from UI segment values
 * for passing to the geo package parser. Part of the Segments → String → Geo Parse flow.
 *
 * @internal
 */
function formatUTMSegments(segments: string[]): string | null {
  if (segments.length < 4) {
    return null;
  }
  return `${segments[0]}${segments[1]} ${segments[2]} ${segments[3]}`;
}

/**
 * Format segment values into a coordinate string suitable for @accelint/geo parsing
 *
 * Converts an array of segment values into a string format that the geo package
 * parsers can understand. Each format has different requirements:
 *
 * DD: [lat, lon] → "lat, lon"
 * DDM: [latDeg, latMin, latDir, lonDeg, lonMin, lonDir] → "latDeg° latMin' latDir, lonDeg° lonMin' lonDir"
 * DMS: [latDeg, latMin, latSec, latDir, lonDeg, lonMin, lonSec, lonDir] → "latDeg° latMin' latSec\" latDir, lonDeg° lonMin' lonSec\" lonDir"
 * MGRS: [zone, band, grid, easting, northing] → "zone+band grid easting northing"
 * UTM: [zone, hemisphere, easting, northing] → "zone+hemisphere easting northing"
 *
 * @param segments - Array of segment values from user input
 * @param format - The coordinate system format
 * @returns Formatted coordinate string, or null if segments are invalid
 *
 * @example
 * ```typescript
 * formatSegmentsToCoordinateString(['40', '42.768', 'N', '74', '0.36', 'W'], 'ddm');
 * // Returns: "40° 42.768' N, 74° 0.36' W"
 *
 * formatSegmentsToCoordinateString(['18', 'T', 'WM', '', '67890'], 'mgrs');
 * // Returns: null (empty segment)
 * ```
 */
export function formatSegmentsToCoordinateString(
  segments: string[],
  format: CoordinateSystem,
): string | null {
  if (segments.some((seg) => seg === '' || seg === undefined)) {
    return null;
  }

  try {
    switch (format) {
      case 'dd':
        return formatDDSegments(segments);
      case 'ddm':
        return formatDDMSegments(segments);
      case 'dms':
        return formatDMSSegments(segments);
      case 'mgrs':
        return formatMGRSSegments(segments);
      case 'utm':
        return formatUTMSegments(segments);
      default:
        return null;
    }
  } catch (_error) {
    return null;
  }
}

/**
 * Format a decimal string to specified precision for display
 *
 * This is used to ensure consistent decimal precision when displaying
 * coordinate segments, regardless of the precision returned by the geo package.
 *
 * @param value - The decimal string to format
 * @param decimals - Number of decimal places to display
 * @returns Formatted string with specified precision
 * @internal
 */
function formatDecimalPrecision(value: string, decimals: number): string {
  const num = Number.parseFloat(value);
  if (Number.isNaN(num)) {
    return value;
  }
  // Round to specified decimals, then remove trailing zeros
  return Number.parseFloat(num.toFixed(decimals)).toString();
}

/**
 * Per-format regex parsers that extract segment values from a coordinate string.
 *
 * Each entry tolerates optional degree/minute/second symbols and both `,` and `/`
 * separators so user-typed and geo-formatted strings both parse. Keyed by
 * coordinate system so {@link parseCoordinateStringToSegments} stays a flat lookup.
 *
 * @internal
 */
const coordinateStringParsers: Record<
  CoordinateSystem,
  (coordString: string) => string[] | null
> = {
  dd(coordString) {
    // DD formats: "40.7128 N / -74.006 W", "89.765432° N / 123.456789° W",
    // or "89.765432, -123.456789" (optional degree symbols/direction letters).
    // Anchored, with no overlapping whitespace quantifiers: an unanchored match
    // retries at every index and backtracks polynomially on long digit runs.
    const match = coordString.match(
      /^\s*(-?\d+(?:\.\d*)?)°?(?:\s*([NS]))?(?:\s*[,/]\s*|\s+)(-?\d+(?:\.\d*)?)°?(?:\s*([EW]))?\s*$/i,
    );

    if (!match) {
      return null;
    }

    let lat = match[1];
    let lon = match[3];

    if (!(lat && lon)) {
      return null;
    }

    if (match[2]?.toUpperCase() === 'S' && !lat.startsWith('-')) {
      lat = `-${lat}`;
    }

    if (match[4]?.toUpperCase() === 'W' && !lon.startsWith('-')) {
      lon = `-${lon}`;
    }

    return [lat, lon];
  },
  ddm(coordString) {
    // DDM formats: "40 42.768 N / 74 0.36 W" or
    // "89° 45.9259' N / 123° 27.4073' W" (optional degree/minute symbols).
    const match = coordString.match(
      /^\s*(\d+)°?\s+([\d.]+)'?\s+([NS])\s*[,/]\s*(\d+)°?\s+([\d.]+)'?\s+([EW])\s*$/i,
    );

    if (!match) {
      return null;
    }

    // Round minutes to 4 decimal places for display (CJCSI 3900.01E compliance)
    return [
      match[1] as string,
      formatDecimalPrecision(match[2] as string, 4),
      match[3] as string,
      match[4] as string,
      formatDecimalPrecision(match[5] as string, 4),
      match[6] as string,
    ];
  },
  dms(coordString) {
    // DMS formats: "40 42 46.08 N / 74 0 21.60 W" or
    // "89° 45' 55.56" N / 123° 27' 24.44" W" (optional degree/minute/second symbols).
    const match = coordString.match(
      /^\s*(\d+)°?\s+(\d+)'?\s+([\d.]+)"?\s+([NS])\s*[,/]\s*(\d+)°?\s+(\d+)'?\s+([\d.]+)"?\s+([EW])\s*$/i,
    );

    if (!match) {
      return null;
    }

    // Round seconds to 2 decimal places for display
    return [
      match[1] as string,
      match[2] as string,
      formatDecimalPrecision(match[3] as string, 2),
      match[4] as string,
      match[5] as string,
      match[6] as string,
      formatDecimalPrecision(match[7] as string, 2),
      match[8] as string,
    ];
  },
  mgrs(coordString) {
    // MGRS: "18T WM 12345 67890"
    const match = coordString.match(
      /^\s*(\d+)([A-Z])\s+([A-Z]{2})\s+(\d+)\s+(\d+)\s*$/i,
    );

    if (!match) {
      return null;
    }

    return [
      match[1] as string,
      match[2] as string,
      match[3] as string,
      match[4] as string,
      match[5] as string,
    ];
  },
  utm(coordString) {
    // UTM: "18N 585628 4511644" or "18 N 585628 4511644" (optional space)
    const match = coordString.match(/^\s*(\d+)\s*([NS])\s+(\d+)\s+(\d+)\s*$/i);

    if (!match) {
      return null;
    }

    return [
      match[1] as string,
      match[2] as string,
      match[3] as string,
      match[4] as string,
    ];
  },
};

/**
 * Parse a coordinate string into segment values
 *
 * Converts a formatted coordinate string (from @accelint/geo output or user input)
 * back into individual segment values for display.
 *
 * This is the inverse of formatSegmentsToCoordinateString. The string must be a
 * whole coordinate in the given format — surrounding whitespace is allowed,
 * surrounding text is not (the patterns are anchored so pathological input
 * cannot trigger polynomial backtracking).
 *
 * @param coordString - Formatted coordinate string
 * @param format - The coordinate system format
 * @returns Array of segment values, or null if parsing fails
 *
 * @example
 * ```typescript
 * parseCoordinateStringToSegments('18T WM 12345 67890', 'mgrs');
 * // Returns: ['18', 'T', 'WM', '12345', '67890']
 *
 * parseCoordinateStringToSegments('not a coordinate', 'mgrs');
 * // Returns: null
 * ```
 */
export function parseCoordinateStringToSegments(
  coordString: string,
  format: CoordinateSystem,
): string[] | null {
  if (!coordString) {
    return null;
  }

  try {
    return coordinateStringParsers[format](coordString);
  } catch (_error) {
    return null;
  }
}

/**
 * Convert DD (internal format) to display format segment values
 *
 * Takes a CoordinateValue in Decimal Degrees format and converts it to the
 * segment values needed for the specified display format.
 *
 * Builds the segments directly from @accelint/geo structured parts:
 * `toDdmParts`/`toDmsParts` per axis supply the numeric `degrees`/`minutes`/
 * `seconds` and `hemisphere` for the angular systems, and
 * `toMgrsParts`/`toUtmParts` supply the grid components. No coordinate string
 * is formatted and re-parsed. A grid `{ ok: false }` result yields `null`.
 *
 * @param value - Coordinate value in DD format `{ lat: number, lon: number }`
 * @param format - Target display format
 * @returns Array of segment values for display, or null if conversion fails
 *
 * @example
 * ```typescript
 * const segments = convertDDToDisplaySegments({ lat: 40.7128, lon: -74.0060 }, 'ddm');
 * // Returns: ['40', '42.768', 'N', '74', '0.36', 'W']
 * ```
 */
export function convertDDToDisplaySegments(
  value: CoordinateValue,
  format: CoordinateSystem,
): string[] | null {
  if (
    !value ||
    typeof value.lat !== 'number' ||
    typeof value.lon !== 'number' ||
    !isValidNumericCoordinate(value.lat, value.lon)
  ) {
    return null;
  }

  try {
    const { lat, lon } = value;

    // Build each format's segments directly from @accelint/geo structured parts.
    // DD renders the signed values at 10 decimal places in fixed notation;
    // DDM/DMS use the parts functions' default display precision (minutes 4,
    // seconds 2); MGRS/UTM read the grid parts and branch on the discriminated
    // unavailable result.
    switch (format) {
      case 'dd':
        return [formatDecimalDegreesValue(lat), formatDecimalDegreesValue(lon)];
      case 'ddm': {
        const latParts = toDdmParts(lat, 'lat');
        const lonParts = toDdmParts(lon, 'lon');

        return [
          String(latParts.degrees),
          String(latParts.minutes),
          latParts.hemisphere,
          String(lonParts.degrees),
          String(lonParts.minutes),
          lonParts.hemisphere,
        ];
      }
      case 'dms': {
        const latParts = toDmsParts(lat, 'lat');
        const lonParts = toDmsParts(lon, 'lon');

        return [
          String(latParts.degrees),
          String(latParts.minutes),
          String(latParts.seconds),
          latParts.hemisphere,
          String(lonParts.degrees),
          String(lonParts.minutes),
          String(lonParts.seconds),
          lonParts.hemisphere,
        ];
      }
      case 'mgrs': {
        const result = toMgrsParts([lat, lon]);

        if (!result.ok) {
          return null;
        }

        const { zone, band, e100k, n100k, easting, northing } = result.value;

        // Mirror the geo MGRS renderer: floor within-square metres and left-pad
        // zone to 2 digits, easting/northing to 5.
        return [
          zone.toString().padStart(2, '0'),
          band,
          `${e100k}${n100k}`,
          Math.floor(easting).toString().padStart(5, '0'),
          Math.floor(northing).toString().padStart(5, '0'),
        ];
      }
      case 'utm': {
        const result = toUtmParts([lat, lon]);

        if (!result.ok) {
          return null;
        }

        const { zone, hemisphere, easting, northing } = result.value;

        // Mirror the geo UTM renderer: left-pad zone to 2 digits; easting and
        // northing are already the rounded integer metres.
        return [
          zone.toString().padStart(2, '0'),
          hemisphere,
          String(easting),
          String(northing),
        ];
      }
      default:
        return null;
    }
  } catch (error) {
    logger
      .withMetadata({
        value: String(value),
        format: String(format),
      })
      .withError(error)
      .error('Failed to convert DD to display');
    return null;
  }
}

/**
 * Convert display format segment values to DD (internal format)
 *
 * Takes segment values from user input and converts them to a CoordinateValue
 * in Decimal Degrees format using @accelint/geo for validation and conversion.
 *
 * **Note on Efficiency**: This function demonstrates the EFFICIENT conversion direction.
 * The flow is:
 *
 * 1. Start with UI segments: `['40', '42.768', 'N', '74', '0.36', 'W']`
 * 2. Build coordinate string: `"40° 42.768' N, 74° 0.36' W"`
 * 3. Parse with geo package (validates and converts internally)
 * 4. Extract DD from coord.raw: `{ lat: 40.7128, lon: -74.0060 }`
 *
 * This is efficient because:
 * - We let geo do what it's designed for: parsing and validating coordinate strings
 * - We extract the DD values directly from `coord.raw` (no string parsing needed)
 * - Single direction: Segments → String → Geo Parse → DD
 *
 * @param segments - Array of segment values from user input
 * @param format - The coordinate system format of the segments
 * @returns CoordinateValue in DD format, or null if invalid
 *
 * @example
 * ```typescript
 * const coord = convertDisplaySegmentsToDD(['40', '42.768', 'N', '74', '0.36', 'W'], 'ddm');
 * // Returns: { lat: 40.7128, lon: -74.0060 }
 * ```
 */
export function convertDisplaySegmentsToDD(
  segments: string[],
  format: CoordinateSystem,
): CoordinateValue | null {
  // Build coordinate string from segments for geo parsing
  const coordString = formatSegmentsToCoordinateString(segments, format);
  if (!coordString) {
    return null;
  }

  try {
    // Parse and validate with geo package
    const create = createCoordinate(coordinateSystems[format], 'LATLON');
    const coord = create(coordString);

    if (!coord.valid) {
      // Return null for invalid coordinates (errors will be handled separately)
      return null;
    }

    // Extract DD values directly from coord.raw and round to 6 decimals
    // This ensures consistency with convertDDToDisplaySegments and getAllCoordinateFormats
    const { LAT, LON } = coord.raw;

    return {
      lat: LAT,
      lon: LON,
    };
  } catch (error) {
    logger
      .withMetadata({
        segments: JSON.stringify(segments),
        format: String(format),
      })
      .withError(error)
      .error('Failed to convert display to DD');
    return null;
  }
}

/**
 * Validate coordinate segments and return errors
 *
 * Uses @accelint/geo to validate the segments and returns any validation errors.
 * Only validates when all required segments are filled.
 *
 * @param segments - Array of segment values from user input
 * @param format - The coordinate system format
 * @returns Array of error messages, empty if valid or incomplete
 *
 * @example
 * const errors = validateCoordinateSegments(['91', '0', 'N', '0', '0', 'E'], 'ddm');
 * // Returns: ['Invalid coordinate value']
 */
export function validateCoordinateSegments(
  segments: string[],
  format: CoordinateSystem,
): string[] {
  if (segments.some((seg) => seg === '' || seg === undefined)) {
    return [];
  }

  const coordString = formatSegmentsToCoordinateString(segments, format);
  if (!coordString) {
    return ['Invalid coordinate value'];
  }

  try {
    const create = createCoordinate(coordinateSystems[format], 'LATLON');
    const coord = create(coordString);

    if (!coord.valid) {
      return ['Invalid coordinate value'];
    }

    return [];
  } catch (_error) {
    return ['Invalid coordinate value'];
  }
}

/**
 * Check if all segments are filled
 *
 * Helper to determine if the user has completed entering all segment values.
 * Used to determine when to trigger validation.
 *
 * @param segments - Array of segment values
 * @returns True if all segments have values, false otherwise
 *
 * @example
 * ```typescript
 * areAllSegmentsFilled(['40.7128', '-74.0060']); // true
 * areAllSegmentsFilled(['40.7128', '']); // false
 * ```
 */
export function areAllSegmentsFilled(segments: string[]): boolean {
  return segments.every((seg) => seg !== '' && seg !== undefined);
}

/**
 * Check if any segments have values
 *
 * Helper to determine if the user has started entering coordinate values.
 *
 * @param segments - Array of segment values
 * @returns True if any segment has a value, false if all empty
 *
 * @example
 * ```typescript
 * hasAnySegmentValue(['', '']); // false
 * hasAnySegmentValue(['40.7128', '']); // true
 * ```
 */
export function hasAnySegmentValue(segments: string[]): boolean {
  return segments.some((seg) => seg !== '' && seg !== undefined);
}

/**
 * Create an invalid result object for all coordinate systems
 * @internal
 */
function createInvalidResult(): Record<
  CoordinateSystem,
  CoordinateFormatResult
> {
  return {
    dd: { value: COORDINATE_ERROR_MESSAGES.INVALID, isValid: false },
    ddm: { value: COORDINATE_ERROR_MESSAGES.INVALID, isValid: false },
    dms: { value: COORDINATE_ERROR_MESSAGES.INVALID, isValid: false },
    mgrs: { value: COORDINATE_ERROR_MESSAGES.INVALID, isValid: false },
    utm: { value: COORDINATE_ERROR_MESSAGES.INVALID, isValid: false },
  };
}

/**
 * Validate coordinate value
 * @internal
 */
function isValidCoordinateValue(value: CoordinateValue | null): boolean {
  return (
    value !== null &&
    typeof value.lat === 'number' &&
    typeof value.lon === 'number'
  );
}

/**
 * Build the MGRS or UTM display result for a coordinate.
 *
 * Composes the string from the given geo parts converter and renderer. Both
 * `toMgrsParts` and `toUtmParts` return a total `GridPartsResult` that never
 * throws, so an unavailable grid coordinate arrives as `{ ok: false }` and
 * maps to the generic unavailable-grid message — no thrown error, no matched
 * error text.
 *
 * @template Parts - The grid parts shape the converter yields.
 * @param lat - Signed latitude in decimal degrees.
 * @param lon - Signed longitude in decimal degrees.
 * @param toParts - Geo grid-parts converter (`toMgrsParts` or `toUtmParts`).
 * @param formatParts - Matching geo renderer (`formatMgrsParts` or `formatUtmParts`).
 * @returns The rendered grid string, or the unavailable-grid message marked invalid.
 *
 * @internal
 */
function convertToGridResult<Parts>(
  lat: number,
  lon: number,
  toParts: (coordinate: [number, number]) => GridPartsResult<Parts>,
  formatParts: (parts: Parts) => string,
): CoordinateFormatResult {
  const result = toParts([lat, lon]);

  if (!result.ok) {
    return {
      value: COORDINATE_ERROR_MESSAGES.NOT_AVAILABLE_AT_POLES,
      isValid: false,
    };
  }

  return {
    value: formatParts(result.value),
    isValid: true,
  };
}

/**
 * Convert coordinate to a specific format with error handling
 *
 * DD renders the signed values with the shared decimal-degrees renderer;
 * DDM/DMS and MGRS/UTM compose the display string from @accelint/geo
 * structured parts. MGRS/UTM signal unavailable grid coordinates through the
 * discriminated result rather than by matching thrown error text, mapping to
 * the generic unavailable-grid message.
 *
 * @internal
 */
function convertToFormat(
  format: CoordinateSystem,
  value: CoordinateValue,
): CoordinateFormatResult {
  const { lat, lon } = value;

  try {
    switch (format) {
      case 'dd':
        return {
          value: formatCoordinateSystem(
            'LATLON',
            [lat, lon],
            formatDecimalDegreesValue,
          ),
          isValid: true,
        };
      case 'ddm': {
        const latParts = toDdmParts(lat, 'lat');
        const lonParts = toDdmParts(lon, 'lon');

        return {
          value: `${latParts.degrees} ${latParts.minutes} ${latParts.hemisphere} / ${lonParts.degrees} ${lonParts.minutes} ${lonParts.hemisphere}`,
          isValid: true,
        };
      }
      case 'dms': {
        const latParts = toDmsParts(lat, 'lat');
        const lonParts = toDmsParts(lon, 'lon');

        return {
          value: `${latParts.degrees} ${latParts.minutes} ${latParts.seconds} ${latParts.hemisphere} / ${lonParts.degrees} ${lonParts.minutes} ${lonParts.seconds} ${lonParts.hemisphere}`,
          isValid: true,
        };
      }
      case 'mgrs':
        return convertToGridResult(lat, lon, toMgrsParts, formatMgrsParts);
      case 'utm':
        return convertToGridResult(lat, lon, toUtmParts, formatUtmParts);
      default:
        return { value: COORDINATE_ERROR_MESSAGES.INVALID, isValid: false };
    }
  } catch (error) {
    // Log other errors in development
    logger
      .withMetadata({
        value: JSON.stringify(value),
      })
      .withError(error)
      .error(`Failed to convert to ${format}`);
    return {
      value: COORDINATE_ERROR_MESSAGES.CONVERSION_FAILED,
      isValid: false,
    };
  }
}

/**
 * Get all coordinate formats for a given DD value
 *
 * Converts a Decimal Degrees coordinate to all 5 supported coordinate systems
 * for display in the format conversion popover.
 *
 * Each format is tried independently - if one fails (e.g., UTM/MGRS outside the grid band),
 * the others can still succeed.
 *
 * @param value - Coordinate value in DD format `{ lat: number, lon: number }`
 * @returns Object containing formatted strings and validity status for all coordinate systems
 *
 * @example
 * const formats = getAllCoordinateFormats({ lat: 40.7128, lon: -74.0060 });
 * // Returns: {
 * //   dd: { value: "40.7128 N / 74.006 W", isValid: true },
 * //   ddm: { value: "40 42.768 N / 74 0.36 W", isValid: true },
 * //   dms: { value: "40 42 46.08 N / 74 0 21.6 W", isValid: true },
 * //   mgrs: { value: "18T WL 80654 06346", isValid: true },
 * //   utm: { value: "18N 585628 4511644", isValid: true }
 * // }
 *
 * @example
 * const formats = getAllCoordinateFormats({ lat: 90, lon: 0 });
 * // Returns: {
 * //   dd: { value: "90 N / 0 E", isValid: true },
 * //   ddm: { value: "90 0 N / 0 0 E", isValid: true },
 * //   dms: { value: "90 0 0 N / 0 0 0 E", isValid: true },
 * //   mgrs: { value: "MGRS and UTM unavailable for this coordinate", isValid: false },
 * //   utm: { value: "MGRS and UTM unavailable for this coordinate", isValid: false }
 * // }
 */
export function getAllCoordinateFormats(
  value: CoordinateValue | null,
): Record<CoordinateSystem, CoordinateFormatResult> {
  const invalidResult = createInvalidResult();

  if (!isValidCoordinateValue(value)) {
    return invalidResult;
  }

  const validValue = value as CoordinateValue;

  if (!isValidNumericCoordinate(validValue.lat, validValue.lon)) {
    return invalidResult;
  }

  try {
    const result = {} as Record<CoordinateSystem, CoordinateFormatResult>;

    for (const format of COORDINATE_SYSTEMS) {
      result[format] = convertToFormat(format, validValue);
    }

    return result;
  } catch (error) {
    logger
      .withMetadata({
        value: JSON.stringify(validValue),
      })
      .withError(error)
      .error('Failed to get all coordinate formats');
    return invalidResult;
  }
}

/**
 * Check if pasted text looks like a complete coordinate string
 *
 * Uses heuristics to detect if the pasted text contains a full coordinate
 * rather than just a single segment value. This prevents intercepting
 * single-segment pastes.
 *
 * Indicators of a complete coordinate:
 * - Contains separators: comma, slash, or multiple consecutive spaces
 * - Contains coordinate symbols: °, ′, ″, ', "
 * - Multiple numbers separated by whitespace
 *
 * @param text - The pasted text to check
 * @returns True if it looks like a complete coordinate string
 *
 * @example
 * isCompleteCoordinate("40.7128, -74.0060") // true - contains comma
 * isCompleteCoordinate("40° 42' 46\" N / 74° 0' 22\" W") // true - contains symbols
 * isCompleteCoordinate("18T WM 12345 67890") // true - multiple parts
 * isCompleteCoordinate("42") // false - single number
 * isCompleteCoordinate("N") // false - single letter
 */
export function isCompleteCoordinate(text: string): boolean {
  if (!text || text.trim() === '') {
    return false;
  }

  const hasSeparators = /[,/]|°|′|″|['"]|\s{2,}/.test(text);
  const numbers = text.match(/\d+/g) || [];
  const hasMultipleNumbers = numbers.length >= 2;

  // Explicitly detect MGRS format: <zone><band> <grid> <easting> <northing>
  // Example: "18T WL 80654 06346"
  const isMGRS = /^\d{1,2}[A-Z]\s+[A-Z]{2}\s+\d+\s+\d+$/i.test(text.trim());

  // Explicitly detect UTM format: <zone><hemisphere> <easting> <northing>
  // Example: "18N 585628 4511644"
  const isUTM = /^\d{1,2}[NS]\s+\d+\s+\d+$/i.test(text.trim());

  return hasSeparators || hasMultipleNumbers || isMGRS || isUTM;
}

/**
 * Attempt to parse pasted text as all coordinate formats
 *
 * Tries to parse the pasted text using each of the 5 coordinate system parsers.
 * Returns all formats that successfully parse the text.
 *
 * This enables automatic detection of coordinate format and disambiguation
 * when multiple formats match the same input string.
 *
 * @param pastedText - The raw text from clipboard
 * @returns Array of successfully parsed coordinate matches (may be empty)
 *
 * @example
 * const matches = parseCoordinatePaste("40.7128, -74.0060");
 * // Returns: [{ format: 'dd', value: { lat: 40.7128, lon: -74.0060 }, displayString: "..." }]
 *
 * @example
 * const matches = parseCoordinatePaste("18T WM 12345 67890");
 * // Returns: [{ format: 'mgrs', value: { lat: ..., lon: ... }, displayString: "..." }]
 *
 * @example
 * const matches = parseCoordinatePaste("invalid text");
 * // Returns: []
 */
export function parseCoordinatePaste(
  pastedText: string,
): ParsedCoordinateMatch[] {
  if (!pastedText || pastedText.trim() === '') {
    return [];
  }

  const matches: ParsedCoordinateMatch[] = [];

  for (const format of COORDINATE_SYSTEMS) {
    try {
      const create = createCoordinate(coordinateSystems[format], 'LATLON');
      const coord = create(pastedText.trim());

      if (coord.valid) {
        const { LAT, LON } = coord.raw;

        let displayString: string;
        switch (format) {
          case 'dd':
            displayString = coord.dd();
            break;
          case 'ddm':
            displayString = coord.ddm();
            break;
          case 'dms':
            displayString = coord.dms();
            break;
          case 'mgrs':
            displayString = coord.mgrs();
            break;
          case 'utm':
            displayString = coord.utm();
            break;
          default:
            displayString = '';
        }

        matches.push({
          format,
          value: { lat: LAT, lon: LON },
          displayString,
        });
      }
    } catch (error) {
      // Log parsing errors in development for debugging
      logger
        .withMetadata({
          pastedText: pastedText.trim(),
          format: String(format),
        })
        .withError(error)
        .error(`Failed to parse as ${format}`);
      // Continue trying other parsers
    }
  }

  return matches;
}

/**
 * Check if two coordinates are equal within epsilon tolerance
 *
 * @param coord1 - First coordinate to compare.
 * @param coord2 - Second coordinate to compare.
 * @param epsilon - Tolerance for comparison (defaults to COORDINATE_EPSILON).
 * @returns True if coordinates are equal within tolerance.
 *
 * @example
 * ```typescript
 * areCoordinatesEqual({ lat: 40.7128, lon: -74.006 }, { lat: 40.7128001, lon: -74.006 });
 * // Returns: true (difference is below COORDINATE_EPSILON)
 *
 * areCoordinatesEqual({ lat: 40.7128, lon: -74.006 }, { lat: 40.713, lon: -74.006 });
 * // Returns: false
 * ```
 */
export function areCoordinatesEqual(
  coord1: { lat: number; lon: number },
  coord2: { lat: number; lon: number },
  epsilon: number = COORDINATE_EPSILON,
): boolean {
  return (
    Math.abs(coord1.lat - coord2.lat) < epsilon &&
    Math.abs(coord1.lon - coord2.lon) < epsilon
  );
}

/**
 * Deduplicate coordinate matches by location, keeping first match for each unique location
 *
 * @param matches - Array of parsed coordinate matches to deduplicate.
 * @returns Array of unique matches based on coordinate location.
 *
 * @example
 * ```typescript
 * // Several formats can parse the same pasted text to the same point; keep one per location
 * const matches = deduplicateMatchesByLocation(parseCoordinatePaste(pastedText));
 * ```
 */
export function deduplicateMatchesByLocation(
  matches: ParsedCoordinateMatch[],
): ParsedCoordinateMatch[] {
  const uniqueMatches: ParsedCoordinateMatch[] = [];

  for (const match of matches) {
    const isDuplicate = uniqueMatches.some((existing) =>
      areCoordinatesEqual(existing.value, match.value),
    );

    if (!isDuplicate) {
      uniqueMatches.push(match);
    }
  }

  return uniqueMatches;
}
