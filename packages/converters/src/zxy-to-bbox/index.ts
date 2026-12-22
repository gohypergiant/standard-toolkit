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

/**
 * @see: https://wiki.openstreetmap.org/wiki/Slippy_map_tilenames
 */

/** A top-origin Web Mercator XYZ tile tuple: [x, y, z] (column, row, zoom). */
export type ZxyTuple = [number, number, number];

/** A geographic bounding box tuple: [west, south, east, north]. */
export type BoundingBoxTuple = [number, number, number, number];

const r2d = 180 / Math.PI;
const pi2 = 2 * Math.PI;

function tileToLon(x: number, z: number) {
  return (x / 2 ** z) * 360 - 180;
}

function tileToLat(y: number, z: number) {
  const n = Math.PI - (pi2 * y) / 2 ** z;

  return r2d * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

/**
 * Converts a top-origin Slippy Map (Web Mercator XYZ) tile to a bounding box.
 *
 * @param tile - A tile tuple in [x, y, z] order (column, row, zoom).
 * @returns A bounding box tuple [west, south, east, north] in decimal degrees.
 *
 * @remarks
 * pure function
 *
 * @example
 * ```ts
 * import { zxyToBbox } from '@accelint/converters';
 *
 * console.log(zxyToBbox([71, 96, 8]));
 * // [-80.15625, 39.909736234537185, -78.75, 40.97989806962013]
 * ```
 */
export const zxyToBbox = (tile: ZxyTuple): BoundingBoxTuple => {
  const [x, y, z] = tile;

  const w = tileToLon(x, z);
  const s = tileToLat(y + 1, z);
  const e = tileToLon(x + 1, z);
  const n = tileToLat(y, z);

  return [w, s, e, n];
};
