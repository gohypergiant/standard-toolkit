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

import { WebMercatorViewport } from '@math.gl/web-mercator';
import { describe, expect, it } from 'vitest';
import { getViewportSize } from './utils';

const NAUTICAL_MILES_PER_METER = 1 / 1852;
const STANDARD_VIEWPORT = {
  bounds: [-82, 22, -71, 52] as [number, number, number, number],
  zoom: 5,
  width: 800,
  height: 600,
};

function calculateGroundDistance(
  [startLongitude, startLatitude]: [number, number],
  [endLongitude, endLatitude]: [number, number],
): number {
  const degreesToRadians = Math.PI / 180;
  const earthRadiusMeters = 6_371_008.8;
  const latitudeDifference = (endLatitude - startLatitude) * degreesToRadians;
  const longitudeDifference =
    (endLongitude - startLongitude) * degreesToRadians;
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(startLatitude * degreesToRadians) *
      Math.cos(endLatitude * degreesToRadians) *
      Math.sin(longitudeDifference / 2) ** 2;

  return 2 * earthRadiusMeters * Math.asin(Math.sqrt(haversine));
}

function parseNauticalMileDimensions(value: string): [number, number] {
  const [width, heightWithUnit] = value.split(' x ');
  const height = heightWithUnit?.replace(' NM', '');

  return [
    Number.parseInt(width?.replaceAll(',', '') ?? '', 10),
    Number.parseInt(height?.replaceAll(',', '') ?? '', 10),
  ];
}

describe('getViewportSize', () => {
  it('reports the corrected standard view in nautical miles', () => {
    expect(getViewportSize({ ...STANDARD_VIEWPORT, unit: 'NM' })).toBe(
      '844 x 633 NM',
    );
  });

  it('agrees with an independent ground-distance oracle for real viewport edges', () => {
    const viewport = new WebMercatorViewport({
      height: STANDARD_VIEWPORT.height,
      latitude: 37,
      longitude: -76.5,
      width: STANDARD_VIEWPORT.width,
      zoom: STANDARD_VIEWPORT.zoom,
    });
    const northWest = viewport.unproject([0, 0]) as [number, number];
    const southEast = viewport.unproject([
      STANDARD_VIEWPORT.width,
      STANDARD_VIEWPORT.height,
    ]) as [number, number];
    const west = viewport.unproject([0, STANDARD_VIEWPORT.height / 2]) as [
      number,
      number,
    ];
    const east = viewport.unproject([
      STANDARD_VIEWPORT.width,
      STANDARD_VIEWPORT.height / 2,
    ]) as [number, number];
    const north = viewport.unproject([STANDARD_VIEWPORT.width / 2, 0]) as [
      number,
      number,
    ];
    const south = viewport.unproject([
      STANDARD_VIEWPORT.width / 2,
      STANDARD_VIEWPORT.height,
    ]) as [number, number];
    const [width, height] = parseNauticalMileDimensions(
      getViewportSize({
        bounds: [northWest[0], southEast[1], southEast[0], northWest[1]],
        zoom: viewport.zoom,
        width: viewport.width,
        height: viewport.height,
        unit: 'NM',
      }),
    );
    const expectedWidth =
      calculateGroundDistance(west, east) * NAUTICAL_MILES_PER_METER;
    const expectedHeight =
      calculateGroundDistance(north, south) * NAUTICAL_MILES_PER_METER;

    expect(Math.abs(width - expectedWidth)).toBeLessThan(5);
    expect(Math.abs(height - expectedHeight)).toBeLessThan(5);
  });

  it('retains the shared tile basis at fractional zoom', () => {
    expect(
      getViewportSize({ ...STANDARD_VIEWPORT, zoom: 5.5, unit: 'NM' }),
    ).toBe('597 x 448 NM');
  });

  it.each([
    ['km', '1,563 x 1,172 km'],
    ['m', '1,562,760 x 1,172,070 m'],
    ['NM', '844 x 633 NM'],
    ['mi', '971 x 728 mi'],
    ['ft', '5,127,166 x 3,845,375 ft'],
  ] as const)('formats corrected dimensions in %s', (unit, expected) => {
    expect(getViewportSize({ ...STANDARD_VIEWPORT, unit })).toBe(expected);
  });

  it('uses the supplied formatter for localized corrected dimensions', () => {
    expect(
      getViewportSize({
        ...STANDARD_VIEWPORT,
        unit: 'km',
        formatter: Intl.NumberFormat('de-DE'),
      }),
    ).toBe('1.563 x 1.172 km');
  });

  it('accepts bounds that cross the antimeridian', () => {
    expect(
      getViewportSize({
        ...STANDARD_VIEWPORT,
        bounds: [170, 22, -170, 52],
        unit: 'NM',
      }),
    ).toBe('844 x 633 NM');
  });

  it('provides a fallback for NaN bounds', () => {
    const result = getViewportSize({
      bounds: [Number.NaN, Number.NaN, Number.NaN, Number.NaN],
      zoom: 5,
      width: 800,
      height: 600,
    });
    expect(result).toBe('-- x -- NM');
  });

  it('provides a fallback for NaN zoom', () => {
    const result = getViewportSize({
      bounds: [-82, 22, -71, 52],
      zoom: Number.NaN,
      width: 800,
      height: 600,
    });
    expect(result).toBe('-- x -- NM');
  });

  it('provides a fallback for zero width', () => {
    const result = getViewportSize({
      bounds: [-82, 22, -71, 52],
      zoom: 5,
      width: 0,
      height: 600,
    });
    expect(result).toBe('-- x -- NM');
  });

  it('provides a fallback for zero height', () => {
    const result = getViewportSize({
      bounds: [-82, 22, -71, 52],
      zoom: 5,
      width: 800,
      height: 0,
    });
    expect(result).toBe('-- x -- NM');
  });

  it('should return default value and log error for invalid unit symbol', () => {
    const result = getViewportSize({
      bounds: [-82, 22, -71, 52],
      zoom: 5,
      width: 800,
      height: 600,
      // @ts-expect-error testing runtime invalid input
      unit: 'INVALID',
    });
    expect(result).toBe('-- x -- INVALID');
  });

  it('should return default value when bounds are undefined', () => {
    const result = getViewportSize({
      bounds: undefined,
      zoom: 5,
      width: 800,
      height: 600,
    });
    expect(result).toBe('-- x -- NM');
  });

  it('handles invalid latitude values outside -90 to 90 range', () => {
    const result = getViewportSize({
      bounds: [-82, -100, -71, 52],
      zoom: 5,
      width: 800,
      height: 600,
      unit: 'NM',
    });
    expect(result).toBe('-- x -- NM');
  });

  it.each([
    ['km', 'km'],
    ['m', 'm'],
    ['NM', 'NM'],
    ['mi', 'mi'],
    ['ft', 'ft'],
  ] as const)(
    'should display correct symbol for unit %s',
    (unit, expectedSymbol) => {
      const result = getViewportSize({
        bounds: [-82, 22, -71, 52],
        zoom: 5,
        width: 800,
        height: 600,
        unit,
      });
      expect(result).toMatch(new RegExp(` ${expectedSymbol}$`));
    },
  );

  it('calculates larger dimensions at lower zoom levels', () => {
    const bounds: [number, number, number, number] = [-82, 22, -71, 52];
    const width = 800;
    const height = 600;

    const lowZoomResult = getViewportSize({
      bounds,
      zoom: 2,
      width,
      height,
      unit: 'NM',
    });

    const highZoomResult = getViewportSize({
      bounds,
      zoom: 8,
      width,
      height,
      unit: 'NM',
    });

    // Extract width values
    const lowZoomWidth = Number.parseInt(
      lowZoomResult.split(' x ')[0]!.replace(/,/g, ''),
      10,
    );
    const highZoomWidth = Number.parseInt(
      highZoomResult.split(' x ')[0]!.replace(/,/g, ''),
      10,
    );

    // Lower zoom should show larger area
    expect(lowZoomWidth).toBeGreaterThan(highZoomWidth);
  });

  it('calculates proportional dimensions based on pixel size', () => {
    const bounds: [number, number, number, number] = [-82, 22, -71, 52];
    const zoom = 5;

    const smallViewport = getViewportSize({
      bounds,
      zoom,
      width: 400,
      height: 300,
      unit: 'NM',
    });

    const largeViewport = getViewportSize({
      bounds,
      zoom,
      width: 800,
      height: 600,
      unit: 'NM',
    });

    // Extract width values
    const smallWidth = Number.parseInt(
      smallViewport.split(' x ')[0]!.replace(/,/g, ''),
      10,
    );
    const largeWidth = Number.parseInt(
      largeViewport.split(' x ')[0]!.replace(/,/g, ''),
      10,
    );

    // Larger pixel viewport should show larger area at same zoom
    expect(largeWidth).toBeGreaterThan(smallWidth);
    // Should be approximately 2x (800/400)
    expect(largeWidth / smallWidth).toBeCloseTo(2, 0);
  });

  it('adjusts for latitude in the calculation', () => {
    const zoom = 5;
    const width = 800;
    const height = 600;

    // Near equator
    const equatorResult = getViewportSize({
      bounds: [-82, -5, -71, 5],
      zoom,
      width,
      height,
      unit: 'NM',
    });

    // Near pole
    const poleResult = getViewportSize({
      bounds: [-82, 70, -71, 80],
      zoom,
      width,
      height,
      unit: 'NM',
    });

    // Extract width values
    const equatorWidth = Number.parseInt(
      equatorResult.split(' x ')[0]!.replace(/,/g, ''),
      10,
    );
    const poleWidth = Number.parseInt(
      poleResult.split(' x ')[0]!.replace(/,/g, ''),
      10,
    );

    // Same zoom/pixels at higher latitude should show smaller area due to Mercator projection
    expect(poleWidth).toBeLessThan(equatorWidth);
  });

  it('handles bounds at world extents', () => {
    const result = getViewportSize({
      bounds: [-180, -85, 180, 85],
      zoom: 1,
      width: 1024,
      height: 768,
      unit: 'NM',
    });
    expect(result).toMatch(/^\d{1,3}(,\d{3})* x \d{1,3}(,\d{3})* NM$/);
  });

  it('maintains stable output without flickering on pan', () => {
    // At same zoom and pixel dimensions, result should be identical
    // regardless of where the map is panned
    const zoom = 3;
    const width = 800;
    const height = 600;

    const result1 = getViewportSize({
      bounds: [-100, 20, -60, 50],
      zoom,
      width,
      height,
      unit: 'NM',
    });

    const result2 = getViewportSize({
      bounds: [40, 30, 80, 60],
      zoom,
      width,
      height,
      unit: 'NM',
    });

    // Width should be nearly the same (small differences due to latitude)
    const width1 = Number.parseInt(
      result1.split(' x ')[0]!.replace(/,/g, ''),
      10,
    );
    const width2 = Number.parseInt(
      result2.split(' x ')[0]!.replace(/,/g, ''),
      10,
    );

    // Should be within 30% of each other (accounting for latitude differences)
    expect(Math.abs(width1 - width2) / Math.max(width1, width2)).toBeLessThan(
      0.3,
    );
  });
});
