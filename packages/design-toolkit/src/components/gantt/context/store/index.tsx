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
  useState,
} from 'react';
import { useStore } from 'zustand';
import {
  createGanttStore,
  type GanttActions,
  type GanttState,
  type GanttStore,
  type GanttStoreProps,
} from '../../store';

export const GanttStoreContext: Context<GanttStore | null> =
  createContext<GanttStore | null>(null);

/**
 * Creates a Gantt scroll store once per mount and provides it to descendants.
 *
 * @param props - Provider props.
 * @param props.startTimeMs - Initial horizontal position in epoch milliseconds.
 *
 * @example
 * ```tsx
 * <GanttStoreProvider startTimeMs={midpointMs}>{children}</GanttStoreProvider>
 * ```
 */
export function GanttStoreProvider({
  children,
  startTimeMs,
}: PropsWithChildren<GanttStoreProps>): ReactElement {
  const [store] = useState(() => createGanttStore({ startTimeMs }));

  return (
    <GanttStoreContext.Provider value={store}>
      {children}
    </GanttStoreContext.Provider>
  );
}

function useGanttStoreBase() {
  const store = useContext(GanttStoreContext);

  if (!store) {
    throw new Error(
      'useGanttStoreBase must be used within a GanttStoreProvider',
    );
  }

  return store;
}

/**
 * Subscribes to a slice of the Gantt store, re-rendering when the selected value changes.
 *
 * Use `useGanttStoreApi` instead when you need to read or subscribe without re-rendering.
 *
 * @template T - Type of the selected value.
 * @param selector - Picks a value from the store state and actions.
 * @returns The selected value.
 * @throws {Error} If called outside of a GanttStoreProvider.
 *
 * @example
 * ```tsx
 * const setCurrentPositionMs = useGanttStore(selectors.setCurrentPositionMs);
 * ```
 */
export function useGanttStore<T>(
  selector: (state: GanttState & GanttActions) => T,
): T {
  const store = useGanttStoreBase();

  return useStore(store, selector);
}

/**
 * Returns the raw Gantt store for imperative reads, writes, and subscriptions without re-rendering.
 *
 * @returns The zustand store instance from the nearest `GanttStoreProvider`.
 * @throws {Error} If called outside of a GanttStoreProvider.
 *
 * @example
 * ```tsx
 * const store = useGanttStoreApi();
 * const { currentPositionMs } = store.getState();
 * ```
 */
export function useGanttStoreApi(): GanttStore {
  return useGanttStoreBase();
}
