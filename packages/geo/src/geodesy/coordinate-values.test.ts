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
  isCoordinateInput,
  isGeoJsonPoint,
  normalizeLatitudeValue,
  normalizeLongitudeValue,
  parseLatitudeValue,
  parseLongitudeValue,
} from './coordinate-values';
import type { GeoJsonPoint, LatLonObject } from './types';

describe('coordinate-values', () => {
  describe('isCoordinateInput', () => {
    it.each([52.5, 0, Number.NaN, '52.5', '52° 30′ N', ''])(
      'accepts %j',
      (value) => {
        expect(isCoordinateInput(value)).toBe(true);
      },
    );

    it.each([null, undefined, {}, [], true, Symbol('x')])(
      'rejects %s',
      (value) => {
        expect(isCoordinateInput(value)).toBe(false);
      },
    );
  });

  describe('isGeoJsonPoint', () => {
    it('accepts a GeoJSON Point', () => {
      const point: GeoJsonPoint = {
        type: 'Point',
        coordinates: [0.119, 52.205],
      };

      expect(isGeoJsonPoint(point)).toBe(true);
    });

    it('rejects a { lat, lon } object', () => {
      const point: LatLonObject = { lat: 52.205, lon: 0.119 };

      expect(isGeoJsonPoint(point)).toBe(false);
    });

    it('rejects a Point without a coordinates array', () => {
      const missing = { type: 'Point' } as unknown as GeoJsonPoint;
      const notArray = {
        type: 'Point',
        coordinates: '0,0',
      } as unknown as GeoJsonPoint;

      expect(isGeoJsonPoint(missing)).toBe(false);
      expect(isGeoJsonPoint(notArray)).toBe(false);
    });

    it('rejects other GeoJSON types', () => {
      const polygon = {
        type: 'Polygon',
        coordinates: [],
      } as unknown as GeoJsonPoint;

      expect(isGeoJsonPoint(polygon)).toBe(false);
    });
  });

  describe('normalizeLatitudeValue', () => {
    it('returns an in-range number unchanged', () => {
      expect(normalizeLatitudeValue(52.205, 'lat')).toBe(52.205);
    });

    it('wraps an out-of-range number into -90..90', () => {
      expect(normalizeLatitudeValue(100, 'lat')).toBe(80);
      expect(normalizeLatitudeValue(-91, 'lat')).toBe(-89);
    });

    it('returns the -90 and 90 boundaries unchanged', () => {
      expect(normalizeLatitudeValue(-90, 'lat')).toBe(-90);
      expect(normalizeLatitudeValue(90, 'lat')).toBe(90);
    });

    it('converts a numeric string', () => {
      expect(normalizeLatitudeValue('52.5', 'lat')).toBe(52.5);
    });

    it.each([
      ['100', 80],
      ['-91', -89],
      ['1e1', 10],
    ])('converts the numeric-like string %j to %d', (value, expected) => {
      expect(normalizeLatitudeValue(value, 'lat')).toBe(expected);
    });

    it('parses a deg-min-sec string, with the hemisphere deciding the sign', () => {
      expect(normalizeLatitudeValue('52° 30′ N', 'lat')).toBe(52.5);
      expect(normalizeLatitudeValue('52° 30′ S', 'lat')).toBe(-52.5);
    });

    it.each([null, undefined])('throws for %s, naming the label', (value) => {
      expect(() => normalizeLatitudeValue(value, 'latitude')).toThrow(
        new TypeError(`invalid latitude ‘${value}’`),
      );
    });

    it.each(['x', 'N', '', '  ', Number.NaN, Number.POSITIVE_INFINITY])(
      'throws for %j',
      (value) => {
        expect(() => normalizeLatitudeValue(value, 'lat')).toThrow(
          new TypeError(`invalid lat ‘${value}’`),
        );
      },
    );
  });

  describe('normalizeLongitudeValue', () => {
    it('returns an in-range number unchanged', () => {
      expect(normalizeLongitudeValue(0.119, 'lon')).toBe(0.119);
    });

    it('wraps an out-of-range number into -180..180', () => {
      expect(normalizeLongitudeValue(190, 'lon')).toBe(-170);
      expect(normalizeLongitudeValue(-190, 'lon')).toBe(170);
    });

    it('returns the -180 and 180 boundaries unchanged', () => {
      expect(normalizeLongitudeValue(-180, 'lon')).toBe(-180);
      expect(normalizeLongitudeValue(180, 'lon')).toBe(180);
    });

    it('converts a numeric string', () => {
      expect(normalizeLongitudeValue('-0.5', 'lon')).toBe(-0.5);
    });

    it('wraps an out-of-range numeric string', () => {
      expect(normalizeLongitudeValue('190', 'lon')).toBe(-170);
    });

    it('parses a deg-min-sec string, with the hemisphere deciding the sign', () => {
      expect(normalizeLongitudeValue('000° 30′ E', 'lon')).toBe(0.5);
      expect(normalizeLongitudeValue('000° 30′ W', 'lon')).toBe(-0.5);
    });

    it.each([null, undefined])('throws for %s, naming the label', (value) => {
      expect(() => normalizeLongitudeValue(value, 'lng')).toThrow(
        new TypeError(`invalid lng ‘${value}’`),
      );
    });

    it.each(['x', 'E', '', '  ', Number.NaN, Number.NEGATIVE_INFINITY])(
      'throws for %j',
      (value) => {
        expect(() => normalizeLongitudeValue(value, 'lon')).toThrow(
          new TypeError(`invalid lon ‘${value}’`),
        );
      },
    );
  });

  describe('parseLatitudeValue', () => {
    it('parses numbers, numeric strings, and deg-min-sec strings', () => {
      expect(parseLatitudeValue(52.205)).toBe(52.205);
      expect(parseLatitudeValue('52.5')).toBe(52.5);
      expect(parseLatitudeValue('52° 30′ S')).toBe(-52.5);
    });

    it('wraps into -90..90', () => {
      expect(parseLatitudeValue(100)).toBe(80);
    });

    it('wraps numeric strings and keeps the boundaries', () => {
      expect(parseLatitudeValue('100')).toBe(80);
      expect(parseLatitudeValue('-90')).toBe(-90);
    });

    it.each([
      null,
      undefined,
      {},
      [52],
      true,
      'x',
      '',
      '  ',
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ])('returns NaN for %j rather than throwing', (value) => {
      expect(parseLatitudeValue(value)).toBeNaN();
    });
  });

  describe('parseLongitudeValue', () => {
    it('parses numbers, numeric strings, and deg-min-sec strings', () => {
      expect(parseLongitudeValue(0.119)).toBe(0.119);
      expect(parseLongitudeValue('-0.5')).toBe(-0.5);
      expect(parseLongitudeValue('000° 30′ W')).toBe(-0.5);
    });

    it('wraps into -180..180', () => {
      expect(parseLongitudeValue(190)).toBe(-170);
    });

    it('wraps numeric strings and keeps the boundaries', () => {
      expect(parseLongitudeValue('190')).toBe(-170);
      expect(parseLongitudeValue('180')).toBe(180);
    });

    it.each([
      null,
      undefined,
      {},
      [0],
      true,
      'x',
      '',
      '  ',
      Number.NaN,
      Number.NEGATIVE_INFINITY,
    ])('returns NaN for %j rather than throwing', (value) => {
      expect(parseLongitudeValue(value)).toBeNaN();
    });
  });
});
