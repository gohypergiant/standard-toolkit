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

import { TIMELINE_CHUNK_WIDTH_PX } from '../constants';
import type { UIEvent } from 'react';
import type { GanttTimeBounds, GanttTimelineChunkObject } from '../types';

/**
 * Returns an element's client width, or 0 when the element is not mounted.
 */
export function getViewableRegionWidth(element: HTMLElement | null): number {
  if (!element) {
    return 0;
  }

  return element.clientWidth;
}

/**
 * Returns the horizontal scroll offset of a scroll event's target element.
 */
export function getHorizontalScrolledPixels(
  event: UIEvent<HTMLDivElement>,
): number {
  const { currentTarget } = event;

  return currentTarget.scrollLeft;
}

/**
 * Returns the vertical scroll offset of a scroll event's target element.
 */
export function getVerticalScrolledPixels(
  event: UIEvent<HTMLDivElement>,
): number {
  const { currentTarget } = event;

  return currentTarget.scrollTop;
}

/**
 * Computes the time range covered by the rendered timeline chunks.
 *
 * Spans from the first chunk's timestamp to the end of the last chunk;
 * returns `{ startMs: 0, endMs: 0 }` when there are no chunks.
 */
export function getRenderedRegionBoundsMs(
  timeMarkers: GanttTimelineChunkObject[],
  msPerPx: number,
): GanttTimeBounds {
  if (timeMarkers.length === 0) {
    return { startMs: 0, endMs: 0 };
  }

  const firstMarker = timeMarkers[0] as GanttTimelineChunkObject;
  const lastMarker = timeMarkers[
    timeMarkers.length - 1
  ] as GanttTimelineChunkObject;

  return {
    startMs: firstMarker.timestampMs,
    endMs: lastMarker.timestampMs + TIMELINE_CHUNK_WIDTH_PX * msPerPx,
  };
}

/**
 * Reports whether a range element overlaps the rendered region and should be mounted.
 */
export function shouldRenderRangeElement(
  renderedRegionBoundary: GanttTimeBounds,
  rangeElementTimeBounds: GanttTimeBounds,
): boolean {
  const { startMs: rangeStartMs, endMs: rangeEndMs } = rangeElementTimeBounds;
  const { startMs, endMs } = renderedRegionBoundary;

  const startsBeforeRegionStart =
    rangeStartMs < startMs && rangeEndMs > startMs;
  const isEntirelyWithinRegion = rangeStartMs >= startMs && rangeEndMs <= endMs;
  const endsAfterRegionEnd = rangeStartMs < endMs && rangeEndMs > endMs;
  return (
    startsBeforeRegionStart || isEntirelyWithinRegion || endsAfterRegionEnd
  );
}

/**
 * Reports whether a timestamp falls within the given bounds, inclusive of both ends.
 */
export function timestampWithinBounds(
  timestampMs: number,
  bounds: GanttTimeBounds,
): boolean {
  return timestampMs >= bounds.startMs && timestampMs <= bounds.endMs;
}

/**
 * Reports whether the current-time indicator falls within the rendered region and should be shown.
 */
export function shouldRenderCurrentTime(
  currentTimeMs: number,
  renderedRegionBounds: GanttTimeBounds,
): boolean {
  return timestampWithinBounds(currentTimeMs, renderedRegionBounds);
}
