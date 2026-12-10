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
 * Checks if the event target is an input field (input, textarea, or contentEditable element).
 *
 * @internal
 * @param event - The keyboard event to check.
 * @returns True if the event target is an input field, false otherwise.
 *
 * @example
 * ```typescript
 * import { isInputField } from '@/lib/is-input-field';
 *
 * window.addEventListener('keydown', (event) => {
 *   if (isInputField(event)) {
 *     console.log('Key pressed in input field');
 *   } else {
 *     console.log('Key pressed outside input field');
 *   }
 * });
 * ```
 */
export function isInputField(event: KeyboardEvent): boolean {
  const target = event.target;

  if (!target) {
    return false;
  }

  return (
    (target instanceof HTMLElement && target.isContentEditable) ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement
  );
}
