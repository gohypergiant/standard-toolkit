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

import {
  DISTANCE_UNIT_BY_SYMBOL,
  DISTANCE_UNIT_SYMBOLS,
  METERS_PER_UNIT,
} from '@accelint/constants/units';
import { WEB_MERCATOR_TILE_SIZE } from '../deckgl/shared/web-mercator';
import { createLoggerDomain } from '../shared/logger';
import type { GetViewportSizeArgs } from './types';

const logger = createLoggerDomain('[Viewport]');

const numberFormatter = Intl.NumberFormat('en-US');

/** Earth's equatorial circumference in meters for Web Mercator projection. */
const EARTH_CIRCUMFERENCE_METERS = 40_075_016.686;

/** Web Mercator meters per pixel at zoom 0 on the equator. */
const METERS_PER_PIXEL_AT_ZOOM_0 =
  EARTH_CIRCUMFERENCE_METERS / WEB_MERCATOR_TILE_SIZE;

/**
 * Returns a formatted viewport size string such as `844 x 633 NM`.
 *
 * Calculates the geographic distance from the zoom level and pixel dimensions
 * with the 512-pixel Web Mercator world basis. The meters-per-pixel formula is
 * `(40_075_016.686 / 512) × cos(centerLatitude × π / 180) / 2^zoom`, which
 * provides stable results without the edge cases of bounds-based calculations.
 *
 * @param args - Viewport size calculation arguments
 * @param args.bounds - Geographic bounds [minLon, minLat, maxLon, maxLat]
 * @param args.zoom - Zoom level for meters-per-pixel calculation
 * @param args.width - Viewport width in pixels
 * @param args.height - Viewport height in pixels
 * @param args.unit - Unit symbol: `km | m | NM | mi | ft`. Defaults to `NM`
 * @param args.formatter - Number formatter for localization (defaults to en-US)
 * @returns Formatted string like "844 x 633 NM" or "-- x -- NM" if invalid
 *
 * @example
 * ```typescript
 * getViewportSize({
 *   bounds: [-82, 22, -71, 52],
 *   zoom: 5,
 *   width: 800,
 *   height: 600,
 *   unit: 'NM',
 * })
 * // returns "844 x 633 NM"
 * ```
 */
export function getViewportSize({
  bounds,
  zoom,
  width: pixelWidth,
  height: pixelHeight,
  unit = 'NM',
  formatter = numberFormatter,
}: GetViewportSizeArgs): string {
  const defaultValue = `-- x -- ${unit}`;
  const unitKey = DISTANCE_UNIT_BY_SYMBOL[unit];

  if (!unitKey) {
    const validSymbols = Object.values(DISTANCE_UNIT_SYMBOLS).join(', ');

    logger.error(
      `Invalid distance unit symbol: "${unit}". Expected one of: ${validSymbols}`,
    );

    return defaultValue;
  }

  // Validate inputs
  if (!bounds || bounds.every((b) => Number.isNaN(b))) {
    return defaultValue;
  }

  if (Number.isNaN(zoom) || pixelWidth === 0 || pixelHeight === 0) {
    return defaultValue;
  }

  const [, minLat, , maxLat] = bounds;

  // Validate latitude bounds are within valid geographic ranges
  if (minLat < -90 || minLat > 90 || maxLat < -90 || maxLat > 90) {
    return defaultValue;
  }

  // Calculate center latitude for the viewport
  const centerLat = (minLat + maxLat) / 2;

  // Web Mercator formula: meters per pixel at given zoom and latitude
  // Resolution = (Earth circumference / 512) * cos(latitude * π/180) / 2^zoom
  const metersPerPixel =
    (METERS_PER_PIXEL_AT_ZOOM_0 * Math.cos((centerLat * Math.PI) / 180)) /
    2 ** zoom;

  // Calculate distances in meters
  const widthMeters = pixelWidth * metersPerPixel;
  const heightMeters = pixelHeight * metersPerPixel;

  // Convert to requested unit
  const metersPerUnit = METERS_PER_UNIT[unitKey];

  const widthDistance = Math.round(widthMeters / metersPerUnit);
  const heightDistance = Math.round(heightMeters / metersPerUnit);

  const width = formatter.format(widthDistance);
  const height = formatter.format(heightDistance);

  return `${width} x ${height} ${unit}`;
}
