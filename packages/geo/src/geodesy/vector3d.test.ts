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

/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */
/* Geodesy Test Harness - vector3d                                    (c) Chris Veness 2019-2021  */
/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

import { describe, expect, it } from 'vitest';
import Vector3d, { toDegrees } from './vector3d';

describe('Vector3d', () => {
  describe('Constructor', () => {
    it('creates vector with correct x, y, z values', () => {
      const result = new Vector3d(0.267, 0.535, 0.802);

      expect(result).toEqual({
        x: 0.267,
        y: 0.535,
        z: 0.802,
      });
    });

    it('throws TypeError when given invalid text values', () => {
      expect(() => {
        new Vector3d(
          'x' as unknown as number,
          'y' as unknown as number,
          'z' as unknown as number,
        );
      }).toThrow(TypeError);
    });
  });

  describe('Vector operations', () => {
    const v123 = new Vector3d(1, 2, 3);
    const v321 = new Vector3d(3, 2, 1);

    it('adds vectors with plus', () => {
      const result = v123.plus(v321);

      expect(result).toEqual(new Vector3d(4, 4, 4));
    });

    it('subtracts vectors with minus', () => {
      const result = v123.minus(v321);

      expect(result).toEqual(new Vector3d(-2, 0, 2));
    });

    it('multiplies vector by scalar with times', () => {
      const result = v123.times(2);

      expect(result).toEqual(new Vector3d(2, 4, 6));
    });

    it('rejects numeric string scalar values with times', () => {
      expect(() => {
        v123.times('2' as unknown as number);
      }).toThrow(TypeError);
    });

    it('divides vector by scalar with dividedBy', () => {
      const result = v123.dividedBy(2);

      expect(result).toEqual(new Vector3d(0.5, 1, 1.5));
    });

    it('calculates dot product', () => {
      const result = v123.dot(v321);

      expect(result).toBe(10);
    });

    it('calculates cross product', () => {
      const result = v123.cross(v321);

      expect(result).toEqual(new Vector3d(-4, 8, -4));
    });

    it('negates vector', () => {
      const result = v123.negate();

      expect(result).toEqual(new Vector3d(-1, -2, -3));
    });

    it('calculates vector length', () => {
      const result = v123.length;

      expect(result).toBeCloseTo(3.7416573867739413, 12);
    });

    it('calculates unit vector', () => {
      const result = v123.unit().toString(3);

      expect(result).toBe('[0.267,0.535,0.802]');
    });

    it('calculates angle to another vector', () => {
      const result = toDegrees(v123.angleTo(v321)).toFixed(3);

      expect(result).toBe('44.415');
    });

    it('calculates signed angle with positive normal', () => {
      const result = toDegrees(v123.angleTo(v321, v123.cross(v321))).toFixed(3);

      expect(result).toBe('44.415');
    });

    it('calculates signed angle with negative normal', () => {
      const result = toDegrees(v123.angleTo(v321, v321.cross(v123))).toFixed(3);

      expect(result).toBe('-44.415');
    });

    it('calculates angle with coplanar normal', () => {
      const result = toDegrees(v123.angleTo(v321, v123)).toFixed(3);

      expect(result).toBe('44.415');
    });

    it('rotates vector around axis', () => {
      const result = v123.rotateAround(new Vector3d(0, 0, 1), 90).toString(3);

      expect(result).toBe('[-0.535,0.267,0.802]');
    });

    it('converts to string with default precision', () => {
      const result = v123.toString();

      expect(result).toBe('[1.000,2.000,3.000]');
    });

    it('converts to string with custom precision', () => {
      const result = v123.toString(6);

      expect(result).toBe('[1.000000,2.000000,3.000000]');
    });
  });

  describe('Error handling', () => {
    const v123 = new Vector3d(1, 2, 3);
    const v321 = new Vector3d(3, 2, 1);

    it('throws TypeError when plus receives non-Vector3d', () => {
      expect(() => {
        v123.plus(1 as unknown as Vector3d);
      }).toThrow(TypeError);
    });

    it('throws TypeError when minus receives non-Vector3d', () => {
      expect(() => {
        v123.minus(1 as unknown as Vector3d);
      }).toThrow(TypeError);
    });

    it('throws TypeError when times receives invalid scalar', () => {
      expect(() => {
        // @ts-expect-error testing an invalid type
        v123.times('x');
      }).toThrow(TypeError);
    });

    it('throws TypeError when dividedBy receives invalid scalar', () => {
      expect(() => {
        v123.dividedBy('x' as unknown as number);
      }).toThrow(TypeError);
    });

    it('throws RangeError when dividedBy receives zero', () => {
      expect(() => {
        v123.dividedBy(0);
      }).toThrow(RangeError);
    });

    it('throws TypeError when dot receives non-Vector3d', () => {
      expect(() => {
        v123.dot(1 as unknown as Vector3d);
      }).toThrow(TypeError);
    });

    it('throws TypeError when cross receives non-Vector3d', () => {
      expect(() => {
        v123.cross(1 as unknown as Vector3d);
      }).toThrow(TypeError);
    });

    it('throws TypeError when angleTo receives non-Vector3d', () => {
      expect(() => {
        v123.angleTo(1 as unknown as Vector3d);
      }).toThrow(TypeError);
    });

    it('throws TypeError when angleTo receives non-Vector3d normal', () => {
      expect(() => {
        v123.angleTo(v321, 'x' as unknown as Vector3d);
      }).toThrow(TypeError);
    });

    it('throws TypeError when rotateAround receives non-Vector3d axis', () => {
      expect(() => {
        v123.rotateAround(1 as unknown as Vector3d, 90);
      }).toThrow(TypeError);
    });

    it('throws TypeError when rotateAround receives invalid angle', () => {
      expect(() => {
        v123.rotateAround(v321, 'x' as unknown as number);
      }).toThrow(TypeError);
    });
  });
});
