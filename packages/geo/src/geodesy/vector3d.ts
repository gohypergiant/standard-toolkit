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
/** biome-ignore-all lint/style/useNamingConvention: this file uses direct translations of Karney's notation, so we use mathematical symbols as variable names */

/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */
/* Vector handling functions                                          (c) Chris Veness 2011-2019  */
/*                                                                                   MIT Licence  */
/* www.movable-type.co.uk/scripts/geodesy-library.html#vector3d                                   */
/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

/**
 * Library of 3-d vector manipulation routines.
 *
 * @module vector3d
 */

/* Vector3d - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - */

/**
 * Validates that a value is a finite number.
 *
 * @param value - The value to validate.
 * @param name - The parameter name used in error messages.
 * @returns The validated numeric value.
 * @throws {TypeError} If value is not a finite number.
 */
function assertFiniteNumber(value: number, name: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number`);
  }

  return value;
}

/**
 * Validates that a value is a non-zero finite number.
 *
 * @param value - The value to validate.
 * @param name - The parameter name used in error messages.
 * @returns The validated numeric value.
 * @throws {TypeError} If value is not a finite number.
 * @throws {RangeError} If value is 0.
 */
function assertNonZeroFiniteNumber(value: number, name: string): number {
  const finiteValue = assertFiniteNumber(value, name);

  if (finiteValue === 0) {
    throw new RangeError(`${name} must not be 0`);
  }

  return finiteValue;
}

/**
 * Converts an angle in degrees to radians.
 *
 * @param degrees - The angle in degrees.
 * @returns The equivalent angle in radians.
 * @throws {TypeError} If degrees is not a finite number.
 *
 * @example
 * ```typescript
 * const radians = toRadians(180); // Math.PI
 * ```
 */
export function toRadians(degrees: number): number {
  return (assertFiniteNumber(degrees, 'degrees') * Math.PI) / 180;
}

/**
 * Converts an angle in radians to degrees.
 *
 * @param radians - The angle in radians.
 * @returns The equivalent angle in degrees.
 * @throws {TypeError} If radians is not a finite number.
 *
 * @example
 * ```typescript
 * const degrees = toDegrees(Math.PI); // 180
 * ```
 */
export function toDegrees(radians: number): number {
  return (assertFiniteNumber(radians, 'radians') * 180) / Math.PI;
}

/**
 * Represents a 3-dimensional vector with chainable vector operations.
 *
 * @example
 * ```typescript
 * const value = v1.cross(v2).dot(v3); // ≡ v1×v2⋅v3
 * ```
 */
class Vector3d {
  x: number;
  y: number;
  z: number;
  /**
   * Creates a 3-dimensional vector.
   *
   * @param x - The X component of the vector.
   * @param y - The Y component of the vector.
   * @param z - The Z component of the vector.
   * @throws {TypeError} If any component is not a finite number.
   *
   * @example
   * ```typescript
   * const vector = new Vector3d(0.267, 0.535, 0.802);
   * ```
   */
  constructor(x: number, y: number, z: number) {
    this.x = assertFiniteNumber(x, 'x');
    this.y = assertFiniteNumber(y, 'y');
    this.z = assertFiniteNumber(z, 'z');
  }

  /**
   * Length (magnitude or norm) of ‘this’ vector.
   *
   * @returns {number} Magnitude of this vector.
   */
  get length(): number {
    return Math.hypot(this.x, this.y, this.z);
  }

  /**
   * Adds a vector to this vector.
   *
   * @param v - The vector to add.
   * @returns A vector representing the sum of this vector and v.
   * @throws {TypeError} If v is not a Vector3d.
   */
  plus(v: Vector3d): Vector3d {
    if (!(v instanceof Vector3d)) {
      throw new TypeError('v is not Vector3d object');
    }

    return new Vector3d(this.x + v.x, this.y + v.y, this.z + v.z);
  }

  /**
   * Subtracts a vector from this vector.
   *
   * @param v - The vector to subtract.
   * @returns A vector representing the difference between this vector and v.
   * @throws {TypeError} If v is not a Vector3d.
   */
  minus(v: Vector3d): Vector3d {
    if (!(v instanceof Vector3d)) {
      throw new TypeError('v is not Vector3d object');
    }

    return new Vector3d(this.x - v.x, this.y - v.y, this.z - v.z);
  }

  /**
   * Multiplies this vector by a scalar.
   *
   * @param x - The scalar multiplier.
   * @returns A vector scaled by x.
   * @throws {TypeError} If x is not a finite number.
   */
  times(x: number): Vector3d {
    const scalar = assertFiniteNumber(x, 'x');

    return new Vector3d(this.x * scalar, this.y * scalar, this.z * scalar);
  }

  /**
   * Divides this vector by a scalar.
   *
   * @param x - The scalar divisor.
   * @returns A vector divided by x.
   * @throws {TypeError} If x is not a finite number.
   * @throws {RangeError} If x is 0.
   */
  dividedBy(x: number): Vector3d {
    const scalar = assertNonZeroFiniteNumber(x, 'x');

    return new Vector3d(this.x / scalar, this.y / scalar, this.z / scalar);
  }

  /**
   * Calculates the dot product of this vector and another vector.
   *
   * @param v - The vector to multiply with this vector.
   * @returns The dot product of this vector and v.
   * @throws {TypeError} If v is not a Vector3d.
   */
  dot(v: Vector3d): number {
    if (!(v instanceof Vector3d)) {
      throw new TypeError('v is not Vector3d object');
    }

    return this.x * v.x + this.y * v.y + this.z * v.z;
  }

  /**
   * Calculates the cross product of this vector and another vector.
   *
   * @param v - The vector to cross with this vector.
   * @returns The cross product of this vector and v.
   * @throws {TypeError} If v is not a Vector3d.
   */
  cross(v: Vector3d): Vector3d {
    if (!(v instanceof Vector3d)) {
      throw new TypeError('v is not Vector3d object');
    }

    const x = this.y * v.z - this.z * v.y;
    const y = this.z * v.x - this.x * v.z;
    const z = this.x * v.y - this.y * v.x;

    return new Vector3d(x, y, z);
  }

  /**
   * Negates a vector to point in the opposite direction.
   *
   * @returns {Vector3d} Negated vector.
   */
  negate(): Vector3d {
    return new Vector3d(-this.x, -this.y, -this.z);
  }

  /**
   * Normalizes a vector to its unit vector
   * – if the vector is already unit or is zero magnitude, this is a no-op.
   *
   * @returns {Vector3d} Normalised version of this vector.
   */
  unit(): Vector3d {
    const norm = this.length;
    if (norm === 1) {
      return this;
    }
    if (norm === 0) {
      return this;
    }

    const x = this.x / norm;
    const y = this.y / norm;
    const z = this.z / norm;

    return new Vector3d(x, y, z);
  }

  /**
   * Calculates the angle between this vector and another vector.
   *
   * @param v - The vector whose angle from this vector is to be determined.
   * @param n - The optional plane normal used to determine the sign of the angle.
   * @returns The angle in radians between this vector and v.
   * @throws {TypeError} If v is not a Vector3d or if n is provided and is not a Vector3d.
   */
  angleTo(v: Vector3d, n?: Vector3d): number {
    if (!(v instanceof Vector3d)) {
      throw new TypeError('v is not Vector3d object');
    }
    if (!(n instanceof Vector3d || n === undefined)) {
      throw new TypeError('n is not Vector3d object');
    }

    // q.v. stackoverflow.com/questions/14066933#answer-16544330, but n·p₁×p₂ is numerically
    // ill-conditioned, so just calculate sign to apply to |p₁×p₂|

    // if n·p₁×p₂ is -ve, negate |p₁×p₂|
    const crossX = this.y * v.z - this.z * v.y;
    const crossY = this.z * v.x - this.x * v.z;
    const crossZ = this.x * v.y - this.y * v.x;

    const sign =
      n === undefined || crossX * n.x + crossY * n.y + crossZ * n.z >= 0
        ? 1
        : -1;

    const sinθ = Math.hypot(crossX, crossY, crossZ) * sign;
    const cosθ = this.x * v.x + this.y * v.y + this.z * v.z;

    return Math.atan2(sinθ, cosθ);
  }

  /**
   * Rotates this vector around an axis by a specified angle.
   *
   * @param axis - The axis to rotate around.
   * @param angle - The rotation angle in degrees.
   * @returns The rotated vector.
   * @throws {TypeError} If axis is not a Vector3d or if angle is not a finite number.
   */
  rotateAround(axis: Vector3d, angle: number): Vector3d {
    if (!(axis instanceof Vector3d)) {
      throw new TypeError('axis is not Vector3d object');
    }

    const θ = toRadians(angle);

    // en.wikipedia.org/wiki/Rotation_matrix#Rotation_matrix_from_axis_and_angle
    // en.wikipedia.org/wiki/Quaternions_and_spatial_rotation#Quaternion-derived_rotation_matrix
    const p = this.unit();
    const a = axis.unit();

    const s = Math.sin(θ);
    const c = Math.cos(θ);
    const t = 1 - c;
    const x = a.x;
    const y = a.y;
    const z = a.z;

    const m00 = t * x * x + c;
    const m01 = t * x * y - s * z;
    const m02 = t * x * z + s * y;

    const m10 = t * x * y + s * z;
    const m11 = t * y * y + c;
    const m12 = t * y * z - s * x;

    const m20 = t * x * z - s * y;
    const m21 = t * y * z + s * x;
    const m22 = t * z * z + c;

    return new Vector3d(
      m00 * p.x + m01 * p.y + m02 * p.z,
      m10 * p.x + m11 * p.y + m12 * p.z,
      m20 * p.x + m21 * p.y + m22 * p.z,
    );
    // qv en.wikipedia.org/wiki/Rodrigues'_rotation_formula...
  }

  /**
   * Returns a string representation of this vector.
   *
   * @param dp - The number of decimal places to include.
   * @returns This vector formatted as [x,y,z].
   */
  toString(dp = 3): string {
    return `[${this.x.toFixed(dp)},${this.y.toFixed(dp)},${this.z.toFixed(dp)}]`;
  }
}

/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

export default Vector3d;
