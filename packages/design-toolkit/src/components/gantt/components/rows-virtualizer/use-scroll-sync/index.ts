// __private-exports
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

import { useEffect } from 'react';
import { useGanttContext } from '@/components/gantt/context';
import { useGanttStoreApi } from '@/components/gantt/context/store';
import { useTemporalDataContext } from '@/components/gantt/context/temporal-data';
import { timestampWithinBounds } from '@/components/gantt/utils/helpers';
import { deriveHorizontalScrollPosition } from '@/components/gantt/utils/layout';

type UseScrollSyncProps = {
  horizontalScrollElement: HTMLDivElement | null;
};

/**
 * Restores scroll positions when the Gantt's data bounds or timescale change.
 *
 * Re-applies the stored horizontal position at the new scale, resetting to
 * the start of the timeline when that position falls outside the new bounds,
 * and realigns the panel and content containers with the root's vertical
 * scroll. Must be used inside a `Gantt`.
 *
 * @param props - Hook inputs.
 * @param props.horizontalScrollElement - Element scrolled horizontally; no-op while `null`.
 *
 * @example
 * ```tsx
 * const { ganttContentElement } = useGanttContext();
 *
 * useScrollSync({ horizontalScrollElement: ganttContentElement });
 * ```
 */
export function useScrollSync({
  horizontalScrollElement,
}: UseScrollSyncProps): void {
  const { ganttContentElement, ganttPanelElement, rootElement } =
    useGanttContext();
  const { totalBounds, msPerPx } = useTemporalDataContext();
  const { startMs: totalStartMs, endMs: totalEndMs } = totalBounds;
  const store = useGanttStoreApi();

  useEffect(() => {
    if (!horizontalScrollElement) {
      return;
    }

    // Read imperatively to avoid re-triggering on scroll-driven position updates.
    // This effect should only run when the dataset changes (totalBounds) or
    // when another value changes that affects the effective scroll position
    // (like msPerPx which scales the timeline)
    const currentPositionMs = store.getState().currentPositionMs;
    const bounds = { startMs: totalStartMs, endMs: totalEndMs };
    const resetScrollPosition = () =>
      horizontalScrollElement.scrollTo({
        left: 0,
      });
    ganttContentElement?.scrollTo({ top: rootElement?.scrollTop ?? 0 });
    ganttPanelElement?.scrollTo({ top: rootElement?.scrollTop ?? 0 });

    const timestampOutsideDataRange = !timestampWithinBounds(
      currentPositionMs,
      bounds,
    );

    if (timestampOutsideDataRange) {
      resetScrollPosition();
      store.setState({ currentPositionMs: totalStartMs });

      return;
    }

    const scrollPosition = deriveHorizontalScrollPosition(
      currentPositionMs,
      msPerPx,
      bounds,
    );

    horizontalScrollElement.scrollTo({
      left: scrollPosition,
    });
  }, [
    totalStartMs,
    totalEndMs,
    msPerPx,
    horizontalScrollElement,
    store,
    ganttContentElement,
    ganttPanelElement,
    rootElement,
  ]);
}
