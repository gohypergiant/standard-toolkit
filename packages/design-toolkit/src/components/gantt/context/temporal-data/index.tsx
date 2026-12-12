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

import {
  type Context,
  createContext,
  type PropsWithChildren,
  type ReactElement,
  useContext,
  useMemo,
  useRef,
} from 'react';
import { TIMESCALE_MAPPING } from '@/components/gantt/constants';
import { useGanttContext } from '@/components/gantt/context';
import { useGanttStore } from '@/components/gantt/context/store';
import { useResizeIntersectionEffect } from '@/components/gantt/hooks/use-resize-intersection-effect';
import { selectors } from '@/components/gantt/store';
import { getMsPerPx } from '@/components/gantt/utils/conversions';
import { generateTimelineChunks } from '@/components/gantt/utils/generation';
import {
  getRenderedRegionBoundsMs,
  getViewableRegionWidth,
} from '@/components/gantt/utils/helpers';
import type {
  GanttMetThresholdData,
  GanttThreshold,
  GanttTimeBounds,
  GanttTimelineChunkObject,
  GanttTimescale,
} from '@/components/gantt/types';

export type TemporalDataContextValue = {
  msPerPx: number;
  renderedRegionBounds: GanttTimeBounds;
  timescale: GanttTimescale;
  totalBounds: GanttTimeBounds;
  timelineChunks: GanttTimelineChunkObject[];
  threshold?: GanttThreshold;
  currentTimeMs: number;
  onThresholdMet?: (metThresholds: GanttMetThresholdData[]) => void;
};

export const TemporalDataContext: Context<
  TemporalDataContextValue | undefined
> = createContext<TemporalDataContextValue | undefined>(undefined);

export type TemporalDataProviderProps = {
  timescale: GanttTimescale;
  totalBounds: GanttTimeBounds;
  threshold?: GanttThreshold;
  currentTimeMs: number;
  onThresholdMet?: (metThresholds: GanttMetThresholdData[]) => void;
};

/**
 * Derives and provides the time-based layout data shared by Gantt elements.
 *
 * Computes the ms-per-pixel scale, the timeline chunks for the current
 * position and header width, and the rendered region bounds, and re-derives
 * chunks when the header resizes. Must be rendered inside `GanttContext` and
 * `GanttStoreProvider`.
 *
 * @param props - Provider props.
 * @param props.timescale - Interval duration controlling timeline tick spacing.
 * @param props.totalBounds - Full timeline range in epoch milliseconds.
 * @param props.threshold - Optional edge-of-data threshold distances.
 * @param props.currentTimeMs - Current time in epoch milliseconds.
 * @param props.onThresholdMet - Optional callback fired when thresholds are met.
 *
 * @example
 * ```tsx
 * <TemporalDataProvider
 *   timescale='1h'
 *   totalBounds={{ startMs, endMs }}
 *   currentTimeMs={currentTimeMs}
 * >
 *   {children}
 * </TemporalDataProvider>
 * ```
 */
export function TemporalDataProvider({
  children,
  timescale,
  totalBounds,
  threshold,
  currentTimeMs,
  onThresholdMet,
}: PropsWithChildren<TemporalDataProviderProps>): ReactElement {
  const { headerElement } = useGanttContext();
  const msPerPx = getMsPerPx(timescale);
  const selectedTimeIntervalMs = TIMESCALE_MAPPING[timescale];

  const onThresholdMetRef = useRef(onThresholdMet);
  onThresholdMetRef.current = onThresholdMet;

  const selector = useMemo(
    () => selectors.roundedCurrentPositionMs(selectedTimeIntervalMs),
    [selectedTimeIntervalMs],
  );

  const roundedTimestampMs = useGanttStore(selector);

  const viewableRegionWidth = getViewableRegionWidth(headerElement);

  const timelineChunks = useMemo(
    () =>
      generateTimelineChunks(
        roundedTimestampMs,
        viewableRegionWidth,
        selectedTimeIntervalMs,
        msPerPx,
      ),
    [roundedTimestampMs, viewableRegionWidth, selectedTimeIntervalMs, msPerPx],
  );

  const renderedRegionBounds = useMemo(
    () => getRenderedRegionBoundsMs(timelineChunks, msPerPx),
    [timelineChunks, msPerPx],
  );

  useResizeIntersectionEffect({
    timelineContainerElement: headerElement,
    timelineChunks,
  });

  const stableOnThresholdMet = useMemo(
    () =>
      (...args: Parameters<NonNullable<typeof onThresholdMet>>) =>
        onThresholdMetRef.current?.(...args),
    [],
  );

  const value = useMemo(
    () => ({
      msPerPx,
      renderedRegionBounds,
      timescale,
      timelineChunks,
      totalBounds,
      threshold,
      currentTimeMs,
      onThresholdMet: onThresholdMet ? stableOnThresholdMet : undefined,
    }),
    [
      msPerPx,
      renderedRegionBounds,
      timescale,
      timelineChunks,
      totalBounds,
      threshold,
      currentTimeMs,
      onThresholdMet,
      stableOnThresholdMet,
    ],
  );

  return (
    <TemporalDataContext.Provider value={value}>
      {children}
    </TemporalDataContext.Provider>
  );
}

/**
 * Reads the Gantt's temporal data: scale, timeline chunks, rendered and total bounds, and current time.
 *
 * @returns The current `TemporalDataContextValue`.
 * @throws {Error} If called outside of a TemporalDataProvider.
 *
 * @example
 * ```tsx
 * const { msPerPx, renderedRegionBounds } = useTemporalDataContext();
 * ```
 */
export function useTemporalDataContext(): TemporalDataContextValue {
  const ctx = useContext(TemporalDataContext);

  if (!ctx) {
    throw new Error(
      'useTemporalDataContext must be used within a TemporalDataProvider',
    );
  }

  return ctx;
}
