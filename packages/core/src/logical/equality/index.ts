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

/**
 * Logical Equality (XNOR) `(a === b)`.
 *
 * @param a - The first value to compare.
 * @param b - The second value to compare.
 * @returns true if both values are strictly equal, false otherwise.
 *
 * @see https://en.wikipedia.org/wiki/Logical_equality
 *
 * @see https://en.wikipedia.org/wiki/Logical_biconditional
 *
 * @remarks
 * pure function
 *
 * @example
 * ```typescript
 * equality(4)(8);
 * // false
 * ```
 */
export const equality =
  (a: unknown) =>
  (b: unknown): boolean =>
    a === b;

/**
 * Logical (Function Result) Equality (XNOR) `(a(x) === b(x))`.
 *
 * @template T - The type of the input value of the functions.
 * @param a - The first function to compare the return of.
 * @param b - The second function to compare the return of.
 * @param c - The value to pass to both `a` and `b`.
 * @returns true if both function results are strictly equal, false otherwise.
 *
 * @see https://en.wikipedia.org/wiki/Logical_equality
 *
 * @see https://en.wikipedia.org/wiki/Logical_biconditional
 *
 * @remarks
 * pure function
 *
 * @example
 * ```typescript
 * equalityFn(x => x % 2)(x => x % 3)(6);
 * // true
 * ```
 */
export const equalityFn =
  <T>(a: (x: T) => unknown) =>
  (b: (x: T) => unknown) =>
  (c: T): boolean =>
    a(c) === b(c);
