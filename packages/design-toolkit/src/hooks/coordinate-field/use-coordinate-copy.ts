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

import { getAllCoordinateFormats } from '../../components/coordinate-field/coordinate-utils';
import { useCopyToClipboard } from '../use-copy-to-clipboard';
import type {
  CoordinateSystem,
  CoordinateValue,
} from '../../components/coordinate-field/types';
import type { UseTimeoutCleanupResult } from './use-timeout-cleanup';

/** Options for the useCoordinateCopy hook */
export interface UseCoordinateCopyOptions {
  /** Current coordinate value to copy (null if empty) */
  currentValue: CoordinateValue | null;
  /** Array of validation error messages */
  validationErrors: string[];
  /** Whether copying is disabled */
  isDisabled: boolean;
  /**
   * Function to register timeouts for cleanup. Accepted for compatibility; the
   * copy feedback timer is now cleaned up by `useCopyToClipboard`.
   */
  registerTimeout: UseTimeoutCleanupResult['registerTimeout'];
}

/** Return value from the useCoordinateCopy hook */
export interface UseCoordinateCopyResult {
  /** Currently copied format (for visual feedback) or null */
  copiedFormat: CoordinateSystem | null;
  /** Copy coordinate in specified format to clipboard */
  handleCopyFormat: (formatToCopy: CoordinateSystem) => Promise<void>;
  /** Whether copy format buttons should be enabled */
  isFormatButtonEnabled: boolean;
}

/**
 * Handles copying coordinates to clipboard with format conversion and visual feedback
 *
 * Built on {@link useCopyToClipboard}, which writes with the Clipboard API, falls
 * back to `document.execCommand`, and resets `copiedFormat` after 2 seconds.
 *
 * @example
 * ```tsx
 * function CoordinateField() {
 *   const { registerTimeout } = useTimeoutCleanup();
 *   const [value, setValue] = useState<CoordinateValue | null>(null);
 *   const [errors, setErrors] = useState<string[]>([]);
 *
 *   const { copiedFormat, handleCopyFormat, isFormatButtonEnabled } = useCoordinateCopy({
 *     currentValue: value,
 *     validationErrors: errors,
 *     isDisabled: false,
 *     registerTimeout,
 *   });
 *
 *   return (
 *     <Button
 *       onPress={() => handleCopyFormat('dd')}
 *       isDisabled={!isFormatButtonEnabled}
 *     >
 *       {copiedFormat === 'dd' ? <Check /> : <Copy />}
 *     </Button>
 *   );
 * }
 * ```
 *
 * @param options - {@link UseCoordinateCopyOptions}
 * @param options.currentValue - Current coordinate value to copy (null if empty).
 * @param options.validationErrors - Array of validation error messages.
 * @param options.isDisabled - Whether copying is disabled.
 * @param options.registerTimeout - Accepted for compatibility; no longer used.
 * @returns {@link UseCoordinateCopyResult} Copy utilities and feedback state.
 */
export function useCoordinateCopy({
  currentValue,
  validationErrors,
  isDisabled,
}: UseCoordinateCopyOptions): UseCoordinateCopyResult {
  const { copiedKey: copiedFormat, copy } =
    useCopyToClipboard<CoordinateSystem>();

  /**
   * Copies a coordinate in the specified format and sets copiedFormat for
   * visual feedback (Check icon).
   *
   * @param formatToCopy - The coordinate format to copy (dd, ddm, dms, mgrs, utm)
   */
  const handleCopyFormat = async (formatToCopy: CoordinateSystem) => {
    if (!currentValue) {
      return;
    }

    const formatResult = getAllCoordinateFormats(currentValue)[formatToCopy];

    if (!formatResult.isValid) {
      return;
    }

    await copy(formatResult.value, formatToCopy);
  };

  const isFormatButtonEnabled =
    currentValue !== null && validationErrors.length === 0 && !isDisabled;

  return {
    copiedFormat,
    handleCopyFormat,
    isFormatButtonEnabled,
  };
}
