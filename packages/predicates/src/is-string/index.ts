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
 * Determines if the given value is a string.
 *
 * @param val - The value to check whether or not it is a string.
 * @returns True if the value is a string (primitive or String object), false otherwise.
 *
 * @example
 * ```typescript
 * import { isString } from '@accelint/predicates/is-string';
 *
 * isString('hello');          // true
 * isString(new String('hi')); // true
 * isString(123);              // false
 * isString(null);             // false
 * ```
 */
// biome-ignore lint/complexity/noBannedTypes: the function also accepts String wrapper objects
export function isString(val: unknown): val is string | String {
  return typeof val === 'string' || val instanceof String;
}
