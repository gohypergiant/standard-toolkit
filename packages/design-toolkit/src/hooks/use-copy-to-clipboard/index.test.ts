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

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCopyToClipboard } from './index';

function mockClipboardWrite(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn(writeText) },
  });

  return navigator.clipboard.writeText;
}

function mockExecCommand(isAccepted: boolean) {
  const execCommand = vi.fn(() => isAccepted);

  Object.defineProperty(document, 'execCommand', {
    configurable: true,
    value: execCommand,
  });

  return execCommand;
}

describe('useCopyToClipboard', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(navigator, 'clipboard');
    Reflect.deleteProperty(document, 'execCommand');
  });

  it('should write with the Clipboard API and set copiedKey', async () => {
    const writeText = mockClipboardWrite(() => Promise.resolve());
    const { result } = renderHook(() => useCopyToClipboard<'hex'>());

    await act(() => result.current.copy('#1C7E4C', 'hex'));

    expect(writeText).toHaveBeenCalledWith('#1C7E4C');
    expect(result.current.copiedKey).toBe('hex');
  });

  it('should fall back to execCommand when the Clipboard API rejects', async () => {
    mockClipboardWrite(() => Promise.reject(new Error('denied')));
    const execCommand = mockExecCommand(true);
    const { result } = renderHook(() => useCopyToClipboard<'hex'>());

    await act(() => result.current.copy('#1C7E4C', 'hex'));

    expect(execCommand).toHaveBeenCalledWith('copy');
    expect(result.current.copiedKey).toBe('hex');
    expect(document.querySelector('textarea')).not.toBeInTheDocument();
  });

  it('should fall back to execCommand when the Clipboard API is missing', async () => {
    const execCommand = mockExecCommand(true);
    const { result } = renderHook(() => useCopyToClipboard<'hex'>());

    await act(() => result.current.copy('#1C7E4C', 'hex'));

    expect(execCommand).toHaveBeenCalledWith('copy');
    expect(result.current.copiedKey).toBe('hex');
  });

  it('should leave copiedKey null when both copy methods fail', async () => {
    mockClipboardWrite(() => Promise.reject(new Error('denied')));
    mockExecCommand(false);
    const { result } = renderHook(() => useCopyToClipboard<'hex'>());

    await act(() => result.current.copy('#1C7E4C', 'hex'));

    expect(result.current.copiedKey).toBeNull();
  });

  it('should reset copiedKey after 2 seconds', async () => {
    mockClipboardWrite(() => Promise.resolve());
    const { result } = renderHook(() => useCopyToClipboard<'hex'>());

    await act(() => result.current.copy('#1C7E4C', 'hex'));
    act(() => vi.advanceTimersByTime(1999));

    expect(result.current.copiedKey).toBe('hex');

    act(() => vi.advanceTimersByTime(1));

    expect(result.current.copiedKey).toBeNull();
  });

  it('should restart the reset duration on each copy', async () => {
    mockClipboardWrite(() => Promise.resolve());
    const { result } = renderHook(() => useCopyToClipboard<'hex' | 'rgb'>());

    await act(() => result.current.copy('#1C7E4C', 'hex'));
    act(() => vi.advanceTimersByTime(1500));
    await act(() => result.current.copy('rgb(28, 126, 76)', 'rgb'));
    act(() => vi.advanceTimersByTime(1500));

    expect(result.current.copiedKey).toBe('rgb');

    act(() => vi.advanceTimersByTime(500));

    expect(result.current.copiedKey).toBeNull();
  });
});
