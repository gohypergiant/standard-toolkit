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

import { useEffect, useRef, useState } from 'react';
import { createLoggerDomain } from '@/utils/logger';

const logger = createLoggerDomain('[useCopyToClipboard]');

/** How long `copiedKey` stays set after a successful copy. */
const COPY_FEEDBACK_DURATION_MS = 2000;

export interface UseCopyToClipboardResult<Key> {
  /** Key passed to the last successful copy, or null once the feedback duration has passed. */
  copiedKey: Key | null;
  /** Copies text to the clipboard and sets `copiedKey` to `key` on success. */
  copy: (text: string, key: Key) => Promise<void>;
}

/**
 * Copies text with a temporary off-screen textarea and `document.execCommand`,
 * for contexts without the Clipboard API (for example, non-secure origins).
 *
 * The textarea goes next to the focused element, so focus stays inside the
 * same popover or dialog; a textarea on `document.body` would move focus out
 * and dismiss the overlay. Focus returns to that element afterward.
 *
 * @param text - The text to copy.
 * @throws When the browser rejects the copy command.
 */
function copyWithExecCommand(text: string): void {
  const previouslyFocused =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  const container = previouslyFocused?.parentElement ?? document.body;
  const textArea = document.createElement('textarea');

  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.left = '-999999px';
  textArea.style.top = '-999999px';
  container.appendChild(textArea);
  textArea.focus();
  textArea.select();

  try {
    if (!document.execCommand('copy')) {
      throw new Error('The browser rejected the copy command');
    }
  } finally {
    textArea.remove();
    previouslyFocused?.focus();
  }
}

/**
 * Writes text to the clipboard with the Clipboard API, falling back to
 * `document.execCommand` when the API is missing or rejects the write.
 *
 * @param text - The text to copy.
 * @throws When both the Clipboard API and the fallback fail.
 */
async function writeToClipboard(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    copyWithExecCommand(text);
  }
}

/**
 * Copies text to the clipboard and tracks which item was copied, for feedback
 * such as swapping a copy icon for a check icon.
 *
 * Uses the Clipboard API and falls back to `document.execCommand` where the API
 * is unavailable. After a successful copy, `copiedKey` holds the key for
 * {@link COPY_FEEDBACK_DURATION_MS}; each new copy restarts that duration. A
 * failed copy is logged and leaves `copiedKey` unchanged.
 *
 * @template Key - Identifies what was copied, such as a format name.
 * @returns {@link UseCopyToClipboardResult} The copied key and a copy function.
 *
 * @example
 * ```tsx
 * function CopyHexButton({ hex }: { hex: string }) {
 *   const { copiedKey, copy } = useCopyToClipboard<'hex'>();
 *
 *   return (
 *     <Button variant='icon' onPress={() => copy(hex, 'hex')}>
 *       <Icon>{copiedKey ? <Check /> : <CopyToClipboard />}</Icon>
 *     </Button>
 *   );
 * }
 * ```
 */
export function useCopyToClipboard<Key>(): UseCopyToClipboardResult<Key> {
  const [copiedKey, setCopiedKey] = useState<Key | null>(null);
  const resetTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(resetTimeout.current), []);

  const copy = async (text: string, key: Key) => {
    try {
      await writeToClipboard(text);
    } catch (error) {
      logger.withError(error).error('Copy to clipboard failed');

      return;
    }

    clearTimeout(resetTimeout.current);
    setCopiedKey(key);
    resetTimeout.current = setTimeout(
      () => setCopiedKey(null),
      COPY_FEEDBACK_DURATION_MS,
    );
  };

  return { copiedKey, copy };
}
