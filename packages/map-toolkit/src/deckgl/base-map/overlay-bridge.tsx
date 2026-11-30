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

'use client';

// __private-exports

import 'client-only';
import { MapLibreOverlay } from '@deck.gl/maplibre';
import { useStore } from '@deckgl-fiber-renderer/shared';
import { Fragment, useContext, useEffect, useRef, useState } from 'react';
import { MapInstanceContext } from './use-map-instance';
import type { MapLibreOverlayProps } from '@deck.gl/maplibre';
import type { Store as FiberStore } from '@deckgl-fiber-renderer/shared';
import type { DeckglProps } from '@deckgl-fiber-renderer/types';
import type { ReactNode } from 'react';

type FiberStoreRuntime = {
  getState(): unknown;
};

type FiberDeckgl = ReturnType<FiberStore['getState']>['deckgl'] | null;

type FiberStoreState = {
  setDeckgl: (overlay: FiberDeckgl) => void;
};

/**
 * Props supplied to the MapLibre overlay that replace fiber's internal
 * MapboxOverlay. `onLoad` is intentionally absent: BaseMap owns that callback
 * through MapLibre's load event to avoid overwriting the overlay's listener.
 */
export type OverlayBridgeProps = Omit<MapLibreOverlayProps, 'onLoad'> &
  Pick<DeckglProps, 'controller'> & {
    children?: ReactNode;
  };

/**
 * Narrows the pinned fiber 1.4.0 store to the bridge API required by
 * MapLibreOverlay.
 *
 * @param state - The unknown store state returned by fiber.
 * @returns The store state with its `setDeckgl` bridge function.
 * @throws {Error} When the pinned fiber 1.4.0 store shape is unavailable.
 */
function getFiberStoreState(state: unknown): FiberStoreState {
  if (
    !state ||
    typeof state !== 'object' ||
    !('setDeckgl' in state) ||
    typeof state.setDeckgl !== 'function'
  ) {
    throw new Error(
      '@deckgl-fiber-renderer/shared@1.4.0 must expose store.setDeckgl for MapLibreOverlay.',
    );
  }

  return { setDeckgl: state.setDeckgl as FiberStoreState['setDeckgl'] };
}

/**
 * Installs a MapLibreOverlay on BaseMap's owned MapLibre instance and directs
 * fiber's reconciler to that overlay.
 *
 * @param props - Deck props forwarded by BaseMap, excluding its map-owned onLoad callback.
 * @returns The children wrapped in a keyed Fragment, remounted after each overlay attach.
 *
 * @remarks
 * This component is rendered inside Deckgl. Its passive effect intentionally
 * runs after Deckgl's layout-effect `configure` call in fiber 1.4.0.
 */
export function OverlayBridge({
  children,
  interleaved = true,
  ...props
}: OverlayBridgeProps): ReactNode {
  const map = useContext(MapInstanceContext);
  const overlayProps = { interleaved, ...props };
  const propsRef = useRef(overlayProps);
  const [reconcileGeneration, setReconcileGeneration] = useState(0);

  propsRef.current = overlayProps;

  useEffect(
    function attachOverlay() {
      if (!map) {
        return;
      }

      const fiberStore = useStore as unknown as FiberStoreRuntime;
      const { setDeckgl } = getFiberStoreState(fiberStore.getState());
      const overlay = new MapLibreOverlay(propsRef.current);

      setDeckgl(overlay as unknown as FiberDeckgl);
      map.addControl(overlay);

      // Fiber 1.4.0 configures its temporary MapboxOverlay in Deckgl's layout
      // effect, then commits JSX-derived layers before this passive effect swaps
      // the store to the attached MapLibreOverlay. A local state update is an
      // explicit React/fiber reconciliation trigger: its next commit reads the
      // current store.deckgl and replays the already-derived layer list through
      // MapLibreOverlay.setProps. The effect does not depend on this state, so
      // the replay cannot construct another overlay or attach another control.
      setReconcileGeneration((generation) => generation + 1);

      return function detachOverlay() {
        map.removeControl(overlay);
      };
    },
    [map],
  );

  return <Fragment key={reconcileGeneration}>{children}</Fragment>;
}
