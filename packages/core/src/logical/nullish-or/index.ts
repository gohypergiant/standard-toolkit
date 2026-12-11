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
 * Nullish Coalescing `(a ?? b)`.
 *
 * @template A - The type of the first input value.
 * @template B - The type of the second input value.
 * @param a - The possible null value.
 * @param b - The value to fallback to.
 * @returns The first value if not nullish, otherwise the second value.
 *
 * @remark
 * pure function
 *
 * @example
 * ```typescript
 * nullishOr(null)(4);
 * // 4
 * ```
 */
export const nullishOr =
  <A>(a: A) =>
  <B>(b: B): B | NonNullable<A> =>
    a ?? b;

/**
 * Nullish Coalescing `(a(x) ?? b(x))`.
 *
 * @template T - The type of the input value of the functions.
 * @template A - The return type of the first function.
 * @template B - The return type of the second function.
 * @param a - The function to get the, possibly null, return of.
 * @param b - The function to get the fallback return of.
 * @param c - The value to pass to both `a` and `b`.
 * @returns The first function result if not nullish, otherwise the second.
 *
 * @remark
 * pure function
 *
 * @example
 * ```typescript
 * nullishOrFn(x => x.foo)(x => x.bar)({ bar: 4 });
 * // 4
 * ```
 */
export const nullishOrFn =
  <T, A>(a: (x: T) => A) =>
  <B>(b: (y: T) => B) =>
  (c: T): B | NonNullable<A> =>
    a(c) ?? b(c);

/**
 * Swapped Nullish Coalescing `(b ?? a)`.
 *
 * @template A - The type of the first input value.
 * @template B - The type of the second input value.
 * @param a - The value to fallback to.
 * @param b - The possible null value.
 * @returns The second value if not nullish, otherwise the first value.
 *
 * @remark
 * pure function
 *
 * @example
 * ```typescript
 * swappedNullishOr(4)(null);
 * // 4
 * ```
 */
export const swappedNullishOr =
  <A>(a: A) =>
  <B>(b: B): A | NonNullable<B> =>
    b ?? a;

/**
 * Swapped Nullish Coalescing `(b(x) ?? a(x))`.
 *
 * @template T - The type of the input value of the functions.
 * @template A - The return type of the first function.
 * @template B - The return type of the second function.
 * @param a - The function to get the fallback return of.
 * @param b - The function to get the, possibly null, return of.
 * @param c - The value to pass to both `a` and `b`.
 * @returns The second function result if not nullish, otherwise the first.
 *
 * @remark
 * pure function
 *
 * @example
 * ```typescript
 * swappedNullishOrFn(x => x.bar)(x => x.foo)({ bar: 4 });
 * // 4
 * ```
 */
export const swappedNullishOrFn =
  <T, A>(a: (x: T) => A) =>
  <B>(b: (y: T) => B) =>
  (c: T): A | NonNullable<B> =>
    b(c) ?? a(c);
