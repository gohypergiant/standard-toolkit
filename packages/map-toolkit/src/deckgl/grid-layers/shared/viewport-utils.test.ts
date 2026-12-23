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

import { GRID_LATITUDE_MAX, GRID_LATITUDE_MIN } from '@accelint/geo';
import { Bounds, Unit } from '@ngageoint/grid-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WEB_MERCATOR_TILE_SIZE } from '../../shared/web-mercator';
import { getViewportBounds } from './viewport-utils';
import type { Viewport } from '@deck.gl/core';

vi.mock('@ngageoint/grid-js', () => ({
  Bounds: {
    bounds: vi.fn((minLon, minLat, maxLon, maxLat, unit) => ({
      minLon,
      minLat,
      maxLon,
      maxLat,
      unit,
    })),
  },
  Unit: { DEGREE: 'DEGREE' },
}));

const makeViewport = (
  zoom: number,
  width: number,
  height: number,
  unproject: (coords: number[]) => number[] | null,
): Viewport =>
  ({
    zoom,
    width,
    height,
    unproject,
  }) as unknown as Viewport;

describe('getViewportBounds', () => {
  beforeEach(() => {
    vi.mocked(Bounds.bounds).mockClear();
  });

  it.each([0, 5])(
    'should unproject just below the world width at zoom %i',
    (zoom) => {
      const worldPixelWidth = WEB_MERCATOR_TILE_SIZE * 2 ** zoom;
      const unproject = vi
        .fn()
        .mockReturnValueOnce([-10, 50])
        .mockReturnValueOnce([20, 30]);
      const viewport = makeViewport(zoom, worldPixelWidth - 1, 400, unproject);

      getViewportBounds(viewport);

      expect(unproject).toHaveBeenCalledTimes(2);
      expect(unproject).toHaveBeenNthCalledWith(1, [0, 0]);
      expect(unproject).toHaveBeenNthCalledWith(2, [worldPixelWidth - 1, 400]);
      expect(vi.mocked(Bounds.bounds)).toHaveBeenCalledWith(
        -10,
        30,
        20,
        50,
        Unit.DEGREE,
      );
    },
  );

  it.each([
    [0, 0],
    [0, 1],
    [5, 0],
    [5, 1],
  ])(
    'should return global bounds without unprojecting at zoom %i when viewport width is world width plus %i',
    (zoom, additionalWidth) => {
      const worldPixelWidth = WEB_MERCATOR_TILE_SIZE * 2 ** zoom;
      const unproject = vi.fn();
      const viewport = makeViewport(
        zoom,
        worldPixelWidth + additionalWidth,
        400,
        unproject,
      );

      const result = getViewportBounds(viewport);

      expect(result).toEqual({
        minLon: -180,
        minLat: GRID_LATITUDE_MIN,
        maxLon: 180,
        maxLat: GRID_LATITUDE_MAX,
        unit: Unit.DEGREE,
      });
      expect(unproject).not.toHaveBeenCalled();
      expect(vi.mocked(Bounds.bounds)).toHaveBeenCalledWith(
        -180,
        GRID_LATITUDE_MIN,
        180,
        GRID_LATITUDE_MAX,
        Unit.DEGREE,
      );
    },
  );

  it('should return computed bounds for a normal viewport', () => {
    const unproject = vi
      .fn()
      .mockReturnValueOnce([-10, 50]) // nw corner
      .mockReturnValueOnce([20, 30]); // se corner
    const viewport = makeViewport(7, 800, 600, unproject);

    const result = getViewportBounds(viewport);

    expect(result).toBeDefined();
    // minLon = Math.min(-10, 20) = -10, maxLon = Math.max(-10, 20) = 20
    // minLat = Math.max(-80, Math.min(50, 30)) = 30, maxLat = Math.min(84, Math.max(50, 30)) = 50
    expect(vi.mocked(Bounds.bounds)).toHaveBeenCalledWith(
      -10,
      30,
      20,
      50,
      Unit.DEGREE,
    );
  });

  it('should return undefined when unproject returns null', () => {
    const unproject = vi.fn().mockReturnValue(null);
    const viewport = makeViewport(7, 800, 600, unproject);

    expect(getViewportBounds(viewport)).toBeUndefined();
    expect(vi.mocked(Bounds.bounds)).not.toHaveBeenCalled();
  });

  it('should return undefined when unproject values are undefined', () => {
    const unproject = vi.fn().mockReturnValue([undefined, undefined]);
    const viewport = makeViewport(7, 800, 600, unproject);

    expect(getViewportBounds(viewport)).toBeUndefined();
    expect(vi.mocked(Bounds.bounds)).not.toHaveBeenCalled();
  });

  it('should clamp to full longitude range when crossing the antimeridian', () => {
    // nwLon=170 > seLon=-170: antimeridian crossing → maxLon=190 > 180 → clamp
    const unproject = vi
      .fn()
      .mockReturnValueOnce([170, 50])
      .mockReturnValueOnce([-170, 30]);
    const viewport = makeViewport(7, 800, 600, unproject);

    getViewportBounds(viewport);

    expect(vi.mocked(Bounds.bounds)).toHaveBeenCalledWith(
      -180,
      30,
      180,
      50,
      Unit.DEGREE,
    );
  });

  it('should clamp latitude to valid MGRS range (-80 to 84)', () => {
    const unproject = vi
      .fn()
      .mockReturnValueOnce([0, 90]) // nwLat=90 → clamped to 84
      .mockReturnValueOnce([10, -90]); // seLat=-90 → clamped to -80
    const viewport = makeViewport(7, 800, 600, unproject);

    getViewportBounds(viewport);

    expect(vi.mocked(Bounds.bounds)).toHaveBeenCalledWith(
      0,
      GRID_LATITUDE_MIN,
      10,
      GRID_LATITUDE_MAX,
      Unit.DEGREE,
    );
  });

  it('should return undefined when unproject throws', () => {
    const unproject = vi.fn().mockImplementation(() => {
      throw new Error('viewport error');
    });
    const viewport = makeViewport(7, 800, 600, unproject);

    expect(getViewportBounds(viewport)).toBeUndefined();
    expect(vi.mocked(Bounds.bounds)).not.toHaveBeenCalled();
  });
});
