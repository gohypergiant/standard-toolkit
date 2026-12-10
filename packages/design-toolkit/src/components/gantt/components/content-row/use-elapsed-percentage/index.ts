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

import { useTemporalDataContext } from '@/components/gantt/context/temporal-data';
import type { GanttTimeBounds } from '@/components/gantt/types';

/**
 * Computes how much of a time range has elapsed relative to the Gantt's current time.
 *
 * The range is first clipped to the rendered region, so the percentage
 * describes the visible portion of the element. Must be used inside a `Gantt`.
 *
 * @param props - Start and end of the range in epoch milliseconds.
 * @returns Elapsed percentage from 0 to 100; 0 when the clipped range is empty.
 *
 * @example
 * ```tsx
 * const elapsedPct = useElapsedPercentage({ startMs: startTimeMs, endMs: endTimeMs });
 *
 * return <Range {...props} data-elapsed-pct={elapsedPct} />;
 * ```
 */
export function useElapsedPercentage(props: GanttTimeBounds): number {
  const { currentTimeMs, renderedRegionBounds } = useTemporalDataContext();

  const startMs = Math.max(props.startMs, renderedRegionBounds.startMs);
  const endMs = Math.min(props.endMs, renderedRegionBounds.endMs);

  const totalDuration = endMs - startMs;
  if (totalDuration <= 0) {
    return 0;
  }

  const elapsed = Math.max(0, Math.min(currentTimeMs - startMs, totalDuration));
  return (elapsed / totalDuration) * 100;
}
