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

import { createStore, type Mutate, type StoreApi } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { GANTT_ROW_HEIGHT_PX } from './constants';
import { roundMsToInterval } from './utils/dates';

export type GanttState = {
  currentPositionMs: number;
  currentRowScrollPx: number;
  virtualizedHeightPx: number;
};

export type GanttActions = {
  setCurrentPositionMs: (ms: number) => void;
  setCurrentRowScrollPx: (px: number) => void;
  setVirtualizedHeightPx: (px: number) => void;
};

export const selectors = {
  currentPositionMs: (state: GanttState): number => state.currentPositionMs,
  roundedCurrentPositionMs:
    (selectedTimeIntervalMs: number) =>
    (state: GanttState): number => {
      return roundMsToInterval(state.currentPositionMs, selectedTimeIntervalMs);
    },
  roundedCurrentRowScrollPx: (state: GanttState): number => {
    const scrollPxValue = state.currentRowScrollPx;

    return (
      Math.floor(scrollPxValue / GANTT_ROW_HEIGHT_PX) * GANTT_ROW_HEIGHT_PX
    );
  },
  virtualizedHeightPx: (state: GanttState): number => state.virtualizedHeightPx,
  setCurrentPositionMs: (
    state: GanttState & GanttActions,
  ): ((ms: number) => void) => state.setCurrentPositionMs,
  setCurrentRowScrollPx: (
    state: GanttState & GanttActions,
  ): ((px: number) => void) => state.setCurrentRowScrollPx,
};

export type GanttStoreProps = {
  startTimeMs: number;
};

/**
 * Creates the zustand store holding the Gantt's scroll state.
 *
 * Tracks horizontal position (epoch ms), vertical row scroll (px), and total
 * virtualized height (px), with `subscribeWithSelector` so layout hooks can
 * subscribe to individual values.
 *
 * @param props - Store options.
 * @param props.startTimeMs - Initial horizontal position in epoch milliseconds.
 * @returns A new Gantt store instance.
 */
export const createGanttStore = ({
  startTimeMs,
}: GanttStoreProps): Mutate<
  StoreApi<GanttState & GanttActions>,
  [['zustand/subscribeWithSelector', never]]
> => {
  return createStore<GanttState & GanttActions>()(
    subscribeWithSelector((set) => ({
      currentPositionMs: startTimeMs,
      currentRowScrollPx: 0,
      virtualizedHeightPx: 0,
      setCurrentPositionMs: (ms: number) => set({ currentPositionMs: ms }),
      setCurrentRowScrollPx: (px: number) => set({ currentRowScrollPx: px }),
      setVirtualizedHeightPx: (px: number) => set({ virtualizedHeightPx: px }),
    })),
  );
};

export type GanttStore = ReturnType<typeof createGanttStore>;
