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
  useState,
} from 'react';
import { RootContainer } from '../components/containers/internal';
import { GANTT_ROW_HEIGHT_PX } from '../constants';
import { GanttStoreProvider } from './store';
import { TemporalDataProvider } from './temporal-data';
import type {
  GanttThresholdProps,
  GanttTimescale,
} from '@/components/gantt/types';

export type GanttContextValue = {
  timelineContainerElement: HTMLDivElement | null;
  headerElement: HTMLDivElement | null;
  rootElement: HTMLDivElement | null;
  ganttContentElement: HTMLDivElement | null;
  ganttPanelElement: HTMLDivElement | null;
  rowHeightPx: number;
  assignTimelineContainerElementRef: (node: HTMLDivElement | null) => void;
  assignHeaderElementRef: (node: HTMLDivElement | null) => void;
  assignRootElementRef: (node: HTMLDivElement | null) => void;
  assignGanttContentElementRef: (node: HTMLDivElement | null) => void;
  assignGanttPanelElementRef: (node: HTMLDivElement | null) => void;
};

export const GanttContext: Context<GanttContextValue | undefined> =
  createContext<GanttContextValue | undefined>(undefined);

export type GanttProviderProps = {
  /** Start of the total timeline range in epoch milliseconds. */
  startTimeMs: number;
  /** End of the total timeline range in epoch milliseconds. Must be >= startTimeMs. */
  endTimeMs: number;
  /** Interval duration controlling timeline tick mark spacing. */
  timescale: GanttTimescale;
  /** Current time in epoch milliseconds, used for elapsed-state styling. */
  currentTimeMs: number;
  /** Optional threshold configuration for edge-of-data notifications. */
  thresholdProps?: GanttThresholdProps;
  /** Height of each row in pixels. @default 40 */
  rowHeightPx?: number;
};

/**
 * Root provider for the Gantt chart, exposed publicly as `Gantt`.
 *
 * Holds refs to the chart's key DOM elements, creates the scroll store
 * (starting at the midpoint of the timeline), derives temporal data, and
 * renders the root scroll container around `children`.
 *
 * @param props - Provider props.
 * @param props.startTimeMs - Start of the total timeline range in epoch milliseconds.
 * @param props.endTimeMs - End of the total timeline range in epoch milliseconds.
 * @param props.timescale - Interval duration controlling timeline tick spacing.
 * @param props.currentTimeMs - Current time in epoch milliseconds for elapsed styling.
 * @param props.thresholdProps - Optional edge-of-data threshold configuration.
 * @param props.rowHeightPx - Height of each row in pixels (default: 40).
 *
 * @example
 * ```tsx
 * <GanttProvider
 *   startTimeMs={startMs}
 *   endTimeMs={endMs}
 *   timescale='1h'
 *   currentTimeMs={Date.now()}
 * >
 *   <GanttPanelContainer>{panelRows}</GanttPanelContainer>
 *   <GanttContentContainer>{contentRows}</GanttContentContainer>
 * </GanttProvider>
 * ```
 */
export function GanttProvider({
  children,
  startTimeMs,
  endTimeMs,
  timescale,
  thresholdProps,
  currentTimeMs,
  rowHeightPx = GANTT_ROW_HEIGHT_PX,
}: PropsWithChildren<GanttProviderProps>): ReactElement {
  const [timelineContainerElement, setTimelineContainerElement] =
    useState<HTMLDivElement | null>(null);
  const [headerElement, setHeaderElement] = useState<HTMLDivElement | null>(
    null,
  );
  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);
  const [ganttContentElement, setGanttContentElement] =
    useState<HTMLDivElement | null>(null);
  const [ganttPanelElement, setGanttPanelElement] =
    useState<HTMLDivElement | null>(null);

  const midpointMs = startTimeMs + (endTimeMs - startTimeMs) / 2;

  const totalBounds = useMemo(
    () => ({
      startMs: startTimeMs,
      endMs: endTimeMs,
    }),
    [startTimeMs, endTimeMs],
  );

  const value = useMemo(
    () => ({
      assignTimelineContainerElementRef: setTimelineContainerElement,
      assignHeaderElementRef: setHeaderElement,
      assignRootElementRef: setRootElement,
      assignGanttContentElementRef: setGanttContentElement,
      assignGanttPanelElementRef: setGanttPanelElement,
      timelineContainerElement,
      headerElement,
      rootElement,
      ganttContentElement,
      ganttPanelElement,
      rowHeightPx,
    }),
    [
      timelineContainerElement,
      headerElement,
      rootElement,
      ganttContentElement,
      ganttPanelElement,
      rowHeightPx,
    ],
  );

  return (
    <GanttContext.Provider value={value}>
      <GanttStoreProvider startTimeMs={midpointMs}>
        <TemporalDataProvider
          timescale={timescale}
          totalBounds={totalBounds}
          threshold={thresholdProps?.threshold}
          currentTimeMs={currentTimeMs}
          onThresholdMet={thresholdProps?.onThresholdMet}
        >
          <RootContainer>{children}</RootContainer>
        </TemporalDataProvider>
      </GanttStoreProvider>
    </GanttContext.Provider>
  );
}

/**
 * Reads the Gantt context: registered DOM elements, their ref setters, and the row height.
 *
 * @returns The current `GanttContextValue`.
 * @throws {Error} If called outside of a GanttProvider.
 *
 * @example
 * ```tsx
 * const { rowHeightPx, assignGanttPanelElementRef } = useGanttContext();
 * ```
 */
export function useGanttContext(): GanttContextValue {
  const ctx = useContext(GanttContext);

  if (!ctx) {
    throw new Error('useGanttContext must be used within a GanttProvider');
  }

  return ctx;
}
