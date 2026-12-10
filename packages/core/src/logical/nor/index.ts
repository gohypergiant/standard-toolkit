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

import { not } from '../not';
import { or, orFn } from '../or';

/**
 * Logical Non-disjunction `!(a || b)`.
 *
 * @template A - The type of the first input value.
 * @template B - The type of the second input value.
 * @param a - The first value to compare.
 * @param b - The second value to compare.
 * @returns true if neither value is truthy, false otherwise.
 *
 * @see https://en.wikipedia.org/wiki/Logical_NOR
 *
 * @remarks
 * pure function
 *
 * @example
 * ```typescript
 * nor(true)(0);
 * // false
 * ```
 */
export const nor =
  <A>(a: A) =>
  <B>(b: B): boolean =>
    not(or(a)(b));

/**
 * Logical (Function Result) Non-disjunction `!(a(x) || b(x))`.
 *
 * @template T - The type of the input value of the functions.
 * @template A - The return type of the first function.
 * @template B - The return type of the second function.
 * @param a - The first function to compare the return of.
 * @param b - The second function to compare the return of.
 * @param c - The value to pass to both `a` and `b`.
 * @returns true if neither function result is truthy, false otherwise.
 *
 * @see https://en.wikipedia.org/wiki/Logical_NOR
 *
 * @remarks
 * pure function
 *
 * @example
 * ```typescript
 * norFn(s => s.trim())(s => s.trimEnd())('foo bar ');
 * // false
 * ```
 */
export const norFn =
  <T, A>(a: (x: T) => A) =>
  <B>(b: (y: T) => B) =>
  (c: T): boolean =>
    not(orFn(a)(b)(c));
