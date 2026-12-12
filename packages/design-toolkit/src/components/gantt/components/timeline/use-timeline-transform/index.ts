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

import { type RefObject, useCallback } from 'react';
import { useLayoutSubscription } from '@/components/gantt/hooks/use-layout-subscription';
import { selectors } from '@/components/gantt/store';
import { deriveTranslateXValue } from '@/components/gantt/utils/layout';
import type { GanttTimelineChunkObject } from '@/components/gantt/types';

type UseTimelineTransformProps = {
  timelineElementRef: RefObject<HTMLDivElement | null>;
  msPerPx: number;
  timelineChunks: GanttTimelineChunkObject[];
};

/**
 * Translates the timeline element so its chunks line up with the current horizontal position.
 *
 * Subscribes to the store's position and sets the element's `transform`
 * imperatively to avoid re-rendering on every scroll. Must be used inside a `Gantt`.
 *
 * @param props - Hook inputs.
 * @param props.timelineElementRef - Ref to the element containing the timeline chunks.
 * @param props.msPerPx - Milliseconds represented by one pixel at the current timescale.
 * @param props.timelineChunks - Chunks currently rendered; the first one anchors the offset.
 *
 * @example
 * ```tsx
 * const timelineElementRef = useRef<HTMLDivElement | null>(null);
 *
 * useTimelineTransform({ timelineElementRef, msPerPx, timelineChunks });
 * ```
 */
export function useTimelineTransform({
  timelineElementRef,
  msPerPx,
  timelineChunks,
}: UseTimelineTransformProps): void {
  const updateElementTranslateX = useCallback(
    (currentPositionMs: number) => {
      if (!timelineElementRef.current) {
        return;
      }

      const translateX = deriveTranslateXValue(
        msPerPx,
        timelineChunks,
        currentPositionMs,
      );

      timelineElementRef.current.style.transform = `translateX(${translateX}px)`;
    },
    [msPerPx, timelineChunks],
  );

  useLayoutSubscription({
    callback: updateElementTranslateX,
    selector: selectors.currentPositionMs,
  });
}
