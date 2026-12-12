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
 * Check if a number is a valid color channel value (0-255).
 *
 * @param n - The number to check.
 * @returns true if the value is finite and between 0-255 inclusive (decimals
 *   allowed), false otherwise (including NaN and Infinity).
 *
 * @remarks
 * pure function
 *
 * @example
 * ```ts
 * import { isValid255Channel } from '@accelint/predicates/is-valid-255-channel';
 *
 * console.log(isValid255Channel(128));
 * // true
 *
 * console.log(isValid255Channel(127.5));
 * // true (decimals are allowed)
 *
 * console.log(isValid255Channel(256));
 * // false (above maximum)
 *
 * console.log(isValid255Channel(Number.NaN));
 * // false
 * ```
 */
export function isValid255Channel(n: number): boolean {
  return Number.isFinite(n) && n >= 0 && n <= 255;
}
