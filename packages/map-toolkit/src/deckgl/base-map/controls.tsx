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

import 'client-only';
import { useOn } from '@accelint/bus/react';
import { MapEvents } from './events';
import type { UniqueId } from '@accelint/core';
import type { RefObject } from 'react';
import type { MapRef } from 'react-map-gl/maplibre';
import type { RbzHandler } from '@/maplibre/rbz-handler';
import type {
  MapDisablePanEvent,
  MapDisableZoomEvent,
  MapEnablePanEvent,
  MapEnableZoomEvent,
} from './types';

/**
 * Props for the MapControls component.
 */
type MapControlsProps = {
  /** Unique identifier for the map instance */
  id: UniqueId;
  /** Reference to the MapLibre map instance */
  mapRef: RefObject<MapRef | null>;
  /** Reference to the RBZ handler instance */
  rbzRef?: RefObject<RbzHandler | null>;
  /**
   * Whether MapLibre's native box zoom is configured on for this map. `enableZoom`
   * only restores box zoom when it was on to begin with. BaseMap passes its
   * derived value (off while `enableRbz` is set); the default only matters when
   * rendering `MapControls` directly.
   *
   * @default true
   */
  boxZoom?: boolean;
};

/**
 * Headless component that listens for map control events and applies them to the MapLibre instance.
 *
 * This component is rendered inside BaseMap to wire up event listeners
 * for pan and zoom control events.
 *
 * @param props - Component props.
 * @param props.id - Unique identifier for the map instance.
 * @param props.mapRef - Reference to the MapLibre map instance.
 * @param props.rbzRef - Optional reference to the RBZ handler instance.
 * @param props.boxZoom - Whether MapLibre's native box zoom is configured on; `enableZoom` only restores it when true. BaseMap passes its derived value; defaults to `true` when rendering `MapControls` directly.
 * @returns null (headless component).
 *
 * @example
 * ```tsx
 * import { MapControls } from '@accelint/map-toolkit/deckgl/base-map/controls';
 *
 * // Rendered alongside the map; responds to enable/disable pan and zoom
 * // events whose payload `id` matches this map.
 * <MapControls id={mapId} mapRef={mapRef} rbzRef={rbzRef} />
 * ```
 */
export function MapControls({
  id,
  mapRef,
  rbzRef,
  boxZoom = true,
}: MapControlsProps): null {
  useOn<MapEnablePanEvent>(MapEvents.enablePan, (event) => {
    if (event.payload.id === id) {
      mapRef.current?.getMap().dragPan.enable();
    }
  });

  useOn<MapDisablePanEvent>(MapEvents.disablePan, (event) => {
    if (event.payload.id === id) {
      mapRef.current?.getMap().dragPan.disable();
    }
  });

  useOn<MapEnableZoomEvent>(MapEvents.enableZoom, (event) => {
    if (event.payload.id !== id) {
      return;
    }

    mapRef.current?.getMap().scrollZoom.enable();

    if (boxZoom) {
      mapRef.current?.getMap().boxZoom.enable();
    }

    rbzRef?.current?.startListening();
  });

  useOn<MapDisableZoomEvent>(MapEvents.disableZoom, (event) => {
    if (event.payload.id !== id) {
      return;
    }

    mapRef.current?.getMap().scrollZoom.disable();
    mapRef.current?.getMap().boxZoom.disable();
    // RBZ re-arms itself on every Shift keydown while listening, so a tool that
    // needs Shift+drag has to stop the listening entirely, not just disarm once.
    rbzRef?.current?.stopListening();
  });

  return null;
}
