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

import { type RefObject, useCallback, useRef } from 'react';
import { GANTT_CONTAINER_TOP_PX } from '@/components/gantt/constants';
import { useGanttContext } from '@/components/gantt/context';
import { useTemporalDataContext } from '@/components/gantt/context/temporal-data';
import { useLayoutSubscription } from '@/components/gantt/hooks/use-layout-subscription';
import { selectors } from '@/components/gantt/store';
import { deriveCurrentTimeTranslateX } from '@/components/gantt/utils/layout';

type UseCurrentTimeLayoutProps = {
  currentTimeElement: HTMLDivElement | null;
  currentTimeMs: number;
  indicatorElement: HTMLDivElement | null;
};

type UseCurrentTimeLayoutValue = {
  labelElementRef: RefObject<HTMLDivElement | null>;
};

function calculateIndicatorHeight(
  headerElement: HTMLDivElement | null,
  labelElement: HTMLDivElement | null,
  verticalScrollElement: HTMLDivElement | null,
  horizontalScrollElement: HTMLDivElement | null,
  translateX = 0,
) {
  const ganttHeaderHeight = headerElement?.clientHeight ?? 0;
  const scrollWidth = horizontalScrollElement?.clientWidth ?? 0;
  const scrollHeight = verticalScrollElement?.clientHeight ?? 0;
  const labelHeight = labelElement?.offsetHeight ?? 0;

  // Distance between vertical scrollbar and bottom of label element.
  // Used as the indicator height when the indicator is visually
  // located above the vertical scrollbar so that the indicator
  // dashes aren't overlaid on the scrollbar
  const indicatorHeightOffset =
    ganttHeaderHeight - (GANTT_CONTAINER_TOP_PX + labelHeight);

  // Default indicator height when the indicator is not
  // visually located above the vertical scrollbar.
  const totalIndicatorHeight = scrollHeight + indicatorHeightOffset;

  return translateX >= scrollWidth
    ? indicatorHeightOffset
    : totalIndicatorHeight;
}

/**
 * Positions the current-time indicator and sizes its line as the timeline scrolls.
 *
 * Subscribes to the horizontal position in the store and imperatively sets the
 * element's `--translate-x` and the indicator's height, shortening the line so
 * it does not overlap the vertical scrollbar. Must be used inside a `Gantt`.
 *
 * @param props - Layout inputs.
 * @param props.currentTimeElement - Element to translate; no-op while `null`.
 * @param props.currentTimeMs - Current time in epoch milliseconds.
 * @param props.indicatorElement - Dashed line element whose height is set; skipped while `null`.
 * @returns A `labelElementRef` to attach to the label so its height can be measured.
 *
 * @example
 * ```tsx
 * const { labelElementRef } = useCurrentTimeLayout({
 *   currentTimeElement: element,
 *   currentTimeMs,
 *   indicatorElement: indicatorElementRef.current,
 * });
 *
 * return <div ref={labelElementRef}>{label}</div>;
 * ```
 */
export function useCurrentTimeLayout({
  currentTimeElement,
  currentTimeMs,
  indicatorElement,
}: UseCurrentTimeLayoutProps): UseCurrentTimeLayoutValue {
  const { rootElement, ganttContentElement, headerElement } = useGanttContext();
  const { msPerPx } = useTemporalDataContext();

  const labelElementRef = useRef<HTMLDivElement>(null);

  const updateElementLayout = useCallback(
    (currentPositionMs: number) => {
      if (!currentTimeElement) {
        return;
      }

      const translateX = deriveCurrentTimeTranslateX(
        currentTimeMs,
        msPerPx,
        currentPositionMs,
      );
      const indicatorHeight = calculateIndicatorHeight(
        headerElement,
        labelElementRef.current,
        rootElement,
        ganttContentElement,
        translateX,
      );

      currentTimeElement.style.setProperty('--translate-x', `${translateX}px`);

      if (indicatorElement) {
        indicatorElement.style.height = `${indicatorHeight}px`;
      }
    },
    [
      currentTimeElement,
      msPerPx,
      currentTimeMs,
      indicatorElement,
      headerElement,
      rootElement,
      ganttContentElement,
    ],
  );

  useLayoutSubscription({
    callback: updateElementLayout,
    selector: selectors.currentPositionMs,
  });

  return { labelElementRef };
}
