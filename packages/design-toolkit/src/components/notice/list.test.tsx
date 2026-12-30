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

import { Broadcast } from '@accelint/bus';
import { uuid } from '@accelint/core';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NoticeEventTypes } from './events';
import { NoticeList } from './list';
import type {
  NoticeDequeueEvent,
  NoticeListProps,
  NoticeQueueEvent,
} from './types';

const bus = Broadcast.getInstance<NoticeQueueEvent | NoticeDequeueEvent>();

function setup(props: NoticeListProps) {
  render(<NoticeList {...props} />);

  return props;
}

/**
 * jsdom has no View Transitions API. This stands in for the browser: the update
 * callback always runs asynchronously, and `ready` rejects when the transition
 * is skipped, even though the update itself succeeds.
 */
function stubViewTransitions(skipReason?: DOMException) {
  const startViewTransition = vi.fn((update: () => void) => {
    const updateCallbackDone = Promise.resolve().then(update);

    return {
      updateCallbackDone,
      finished: updateCallbackDone,
      ready: updateCallbackDone.then(() => {
        if (skipReason) {
          throw skipReason;
        }
      }),
      skipTransition: vi.fn(),
    };
  });

  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    value: startViewTransition,
  });

  return startViewTransition;
}

describe('NoticeList', () => {
  afterEach(() => {
    cleanup();
  });

  it('should render message', async () => {
    setup({});
    bus.emit(NoticeEventTypes.queue, {
      message: 'Hello',
    });

    expect(await screen.findByText('Hello')).toBeInTheDocument();
  });

  it('should limit visible messages', async () => {
    setup({ limit: 2 });
    bus.emit(NoticeEventTypes.queue, {
      message: 'Hello 1',
    });
    expect(await screen.findByText('Hello 1')).toBeInTheDocument();
    bus.emit(NoticeEventTypes.queue, {
      message: 'Hello 2',
    });
    expect(await screen.findByText('Hello 2')).toBeInTheDocument();
    bus.emit(NoticeEventTypes.queue, {
      message: 'Hello 3',
    });
    await waitFor(() => {
      expect(screen.queryByText('Hello 3')).not.toBeInTheDocument();
    });
  });

  it('should clear all notices when "Clear All" is pressed', async () => {
    const user = userEvent.setup();
    setup({ hideClearAll: false });

    act(() => {
      bus.emit(NoticeEventTypes.queue, { message: 'Notice 1' });
      bus.emit(NoticeEventTypes.queue, { message: 'Notice 2' });
    });

    expect(await screen.findByText('Notice 1')).toBeInTheDocument();
    expect(await screen.findByText('Notice 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear All' }));

    await waitFor(() => {
      expect(screen.queryByText('Notice 1')).not.toBeInTheDocument();
      expect(screen.queryByText('Notice 2')).not.toBeInTheDocument();
    });
  });

  it('should prefer the notice color over defaultColor', async () => {
    setup({ defaultColor: 'info' });

    act(() => {
      bus.emit(NoticeEventTypes.queue, {
        message: 'Critical notice',
        color: 'critical',
      });
    });

    const notice = (await screen.findByText('Critical notice')).closest(
      '[data-color]',
    );
    expect(notice).toHaveAttribute('data-color', 'critical');
  });

  it('should apply defaultColor when the notice has no color', async () => {
    setup({ defaultColor: 'advisory' });

    act(() => {
      bus.emit(NoticeEventTypes.queue, { message: 'Default color notice' });
    });

    const notice = (await screen.findByText('Default color notice')).closest(
      '[data-color]',
    );
    expect(notice).toHaveAttribute('data-color', 'advisory');
  });

  it('should ignore notices targeted at another list when it has no id', async () => {
    setup({});

    act(() => {
      bus.emit(NoticeEventTypes.queue, {
        message: 'Targeted elsewhere',
        target: uuid(),
      });
      bus.emit(NoticeEventTypes.queue, { message: 'Untargeted' });
    });

    expect(await screen.findByText('Untargeted')).toBeInTheDocument();
    expect(screen.queryByText('Targeted elsewhere')).not.toBeInTheDocument();
  });

  it('should only receive notices targeted at its own id', async () => {
    const id = uuid();
    setup({ id });

    act(() => {
      bus.emit(NoticeEventTypes.queue, {
        message: 'Untargeted',
        target: undefined,
      });
      bus.emit(NoticeEventTypes.queue, { message: 'Mine', target: id });
      bus.emit(NoticeEventTypes.queue, { message: 'Other', target: uuid() });
    });

    expect(await screen.findByText('Mine')).toBeInTheDocument();
    expect(screen.queryByText('Untargeted')).not.toBeInTheDocument();
    expect(screen.queryByText('Other')).not.toBeInTheDocument();
  });

  describe('auto-dismiss behavior', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    it('should auto-dismiss notice after defaultTimeout', async () => {
      setup({ defaultTimeout: 1000 });

      act(() => {
        bus.emit(NoticeEventTypes.queue, {
          message: 'Timed message',
        });
      });

      // Verify notice appears
      expect(screen.getByText('Timed message')).toBeInTheDocument();

      // Advance time by the default timeout duration
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });

      // Verify notice is dismissed
      expect(screen.queryByText('Timed message')).not.toBeInTheDocument();
    });

    it('should use specific timeout when no defaultTimeout is set', async () => {
      setup({}); // No defaultTimeout

      act(() => {
        bus.emit(NoticeEventTypes.queue, {
          message: 'Custom timeout message',
          timeout: 1000,
        });
      });

      // Verify notice appears
      expect(screen.getByText('Custom timeout message')).toBeInTheDocument();

      // Advance time by the specific timeout (1000ms)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });

      // Verify notice is dismissed after specific timeout
      expect(
        screen.queryByText('Custom timeout message'),
      ).not.toBeInTheDocument();
    });

    it('should dismiss multiple notices independently based on their timeouts', async () => {
      setup({});

      act(() => {
        // Emit first notice with 1000ms timeout
        bus.emit(NoticeEventTypes.queue, {
          message: 'First notice',
          timeout: 1000,
        });

        // Emit second notice with 2000ms timeout
        bus.emit(NoticeEventTypes.queue, {
          message: 'Second notice',
          timeout: 2000,
        });
      });

      // Verify both notices appear
      expect(screen.getByText('First notice')).toBeInTheDocument();
      expect(screen.getByText('Second notice')).toBeInTheDocument();

      // Advance time by 1000ms
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });

      // First notice should be dismissed, second should remain
      expect(screen.queryByText('First notice')).not.toBeInTheDocument();
      expect(screen.getByText('Second notice')).toBeInTheDocument();

      // Advance time by another 1000ms (total: 2000ms)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });

      // Second notice should now be dismissed
      expect(screen.queryByText('Second notice')).not.toBeInTheDocument();
    });

    it('should not auto-dismiss notice without timeout', async () => {
      setup({});

      act(() => {
        bus.emit(NoticeEventTypes.queue, {
          message: 'Persistent message',
          // No timeout specified
        });
      });

      // Verify notice appears
      expect(screen.getByText('Persistent message')).toBeInTheDocument();

      // Advance time significantly
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5000);
      });

      // Verify notice still exists (not auto-dismissed)
      expect(screen.getByText('Persistent message')).toBeInTheDocument();
    });
  });

  describe('view transitions', () => {
    const onUnhandledRejection = vi.fn();

    beforeEach(() => {
      onUnhandledRejection.mockClear();
      process.on('unhandledRejection', onUnhandledRejection);
    });

    afterEach(() => {
      process.off('unhandledRejection', onUnhandledRejection);
      Reflect.deleteProperty(document, 'startViewTransition');
      vi.restoreAllMocks();
    });

    // Node reports unhandled rejections after microtasks drain, so wait a macrotask
    const settle = () =>
      act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

    it.each([
      {
        scenario: 'the document is hidden',
        visibility: 'hidden' as const,
        reason: new DOMException(
          'Transition was aborted because of invalid state. Document hidden',
          'InvalidStateError',
        ),
      },
      {
        scenario: 'a newer transition supersedes it',
        visibility: 'visible' as const,
        reason: new DOMException('Transition was skipped', 'AbortError'),
      },
    ])(
      'should apply every queue update without unhandled rejections when $scenario',
      async ({ visibility, reason }) => {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(
          visibility,
        );
        stubViewTransitions(reason);
        const user = userEvent.setup();
        const dequeuedId = uuid();
        setup({ limit: 4 });

        bus.emit(NoticeEventTypes.queue, {
          id: dequeuedId,
          message: 'Dequeued',
        });
        bus.emit(NoticeEventTypes.queue, { message: 'Closed' });
        bus.emit(NoticeEventTypes.queue, { message: 'Cleared 1' });
        bus.emit(NoticeEventTypes.queue, { message: 'Cleared 2' });
        await settle();

        expect(
          screen.getAllByText(/^(Dequeued|Closed|Cleared \d)$/),
        ).toHaveLength(4);

        bus.emit(NoticeEventTypes.dequeue, { id: dequeuedId });
        await settle();

        expect(screen.queryByText('Dequeued')).not.toBeInTheDocument();

        // Newest first: Cleared 2, Cleared 1, Closed
        const closeButtons = screen
          .getAllByRole('button')
          .filter((button) => button.textContent !== 'Clear All');
        await user.click(closeButtons.at(-1) as HTMLElement);
        await settle();

        expect(screen.queryByText('Closed')).not.toBeInTheDocument();
        expect(screen.getAllByText(/^Cleared \d$/)).toHaveLength(2);

        await user.click(screen.getByRole('button', { name: 'Clear All' }));
        await settle();

        expect(screen.queryByText(/^Cleared \d$/)).not.toBeInTheDocument();
        expect(onUnhandledRejection).not.toHaveBeenCalled();
      },
    );

    it('should animate updates when the document is visible', async () => {
      const startViewTransition = stubViewTransitions();
      setup({});

      bus.emit(NoticeEventTypes.queue, { message: 'Animated' });
      await settle();

      expect(screen.getByText('Animated')).toBeInTheDocument();
      expect(startViewTransition).toHaveBeenCalledOnce();
    });

    it('should apply updates when view transitions are unsupported', async () => {
      expect('startViewTransition' in document).toBe(false);
      setup({});

      bus.emit(NoticeEventTypes.queue, { message: 'Not animated' });
      await settle();

      expect(screen.getByText('Not animated')).toBeInTheDocument();
    });
  });

  // TODO: Add integration tests for dequeue filtering
  // Unit tests for matchesDequeueFilter logic exist in utils.test.ts
  // Integration tests with NoticeList are complex due to async bus event timing
});
