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
import { Broadcast } from '@accelint/bus';
import { useOn } from '@accelint/bus/react';
import { useMapCamera } from '@accelint/map-toolkit/camera';
import { MapEvents } from '@accelint/map-toolkit/deckgl';
import { useEffect } from 'react';
import type { Payload } from '@accelint/bus';
import type { UniqueId } from '@accelint/core';
import type { CameraEvent, CameraState } from '@accelint/map-toolkit/camera';
import type {
  MapClickEvent,
  MapDisableZoomEvent,
  MapDragEndEvent,
  MapDragEvent,
  MapDragStartEvent,
  MapEnableZoomEvent,
  MapEventType,
  MapHoverEvent,
} from '@accelint/map-toolkit/deckgl';
import type { ReactElement } from 'react';

export type MapTestViewport = {
  latitude: number;
  longitude: number;
  zoom: number;
  width: number;
  height: number;
  bounds?: [number, number, number, number];
  id: string;
};

/** Minimal, structured-cloneable snapshot of a map camera. */
export type MapTestCamera = Pick<
  CameraState,
  | 'latitude'
  | 'longitude'
  | 'zoom'
  | 'pitch'
  | 'rotation'
  | 'projection'
  | 'view'
>;

/** Minimal, structured-cloneable snapshot of a picked feature. */
export type MapTestPick = {
  /** id of the deck.gl (sub)layer that was picked, if any. */
  layerId: string | null;
  /** `id` of the picked datum, if the click hit a feature. */
  objectId: string | number | null;
  /** Picked object index within the layer, or -1 when nothing was hit. */
  index: number;
};

/** Serializable pointer-event payload emitted by BaseMap's public event bus. */
export type MapTestPointerEvent =
  | Pick<MapClickEvent['payload'], 'event' | 'id' | 'info'>
  | Pick<MapHoverEvent['payload'], 'event' | 'id' | 'info'>;

/** Serializable drag event emitted by BaseMap's public event bus. */
export type MapTestDragEvent = {
  type:
    | typeof MapEvents.dragStart
    | typeof MapEvents.drag
    | typeof MapEvents.dragEnd;
  payload:
    | MapDragStartEvent['payload']
    | MapDragEvent['payload']
    | MapDragEndEvent['payload'];
};

/** Zoom-control event emitted on the public map bus. */
export type MapTestZoomControlEvent = {
  type: typeof MapEvents.disableZoom | typeof MapEvents.enableZoom;
  payload: MapDisableZoomEvent['payload'] | MapEnableZoomEvent['payload'];
};

type MapTestEvent = CameraEvent | MapEventType;

type MapTestEmit = <Event extends MapTestEvent['type']>(
  event: Event,
  payload: Extract<MapTestEvent, { type: Event }>['payload'],
) => void;

export type MapTestHandle = {
  /** BaseMap's own MapLibre `load` event has fired for the primary map. */
  loaded: boolean;
  /** Restored by Slice 3 once the first Deck viewport event arrives. */
  ready: boolean;
  camera: MapTestCamera | null;
  cameras: Record<string, MapTestCamera>;
  cameraUpdateCount: number;
  emit: MapTestEmit;
  viewport: MapTestViewport | null;
  viewportCount: number;
  /** Most recent click pick, populated by routes that wire BaseMap `onClick`. */
  lastPick: MapTestPick | null;
  /** Most recent `map:click` payload, retained verbatim for browser assertions. */
  lastClick: MapTestPointerEvent | null;
  /** Most recent `map:hover` payload, retained verbatim for browser assertions. */
  lastHover: MapTestPointerEvent | null;
  /** Ordered `map:drag*` payloads, retained verbatim for browser assertions. */
  dragEvents: MapTestDragEvent[];
  /** Ordered zoom-control events, retained for measurement/RBZ coordination tests. */
  zoomControlEvents: MapTestZoomControlEvent[];
};

declare global {
  interface Window {
    __mapTest?: MapTestHandle;
  }
}

type MapTestBridgeProps = {
  id: UniqueId;
  ids?: readonly UniqueId[];
  loaded: boolean;
};

type MapViewportBusEvent = Payload<typeof MapEvents.viewport, MapTestViewport>;

const emitMapEvent: MapTestEmit = (event, payload) => {
  // The generic payload cannot be correlated with `event` by the bus overloads.
  Broadcast.getInstance<MapTestEvent>().emit(event, payload as never);
};

const EMPTY_HANDLE: Omit<MapTestHandle, 'loaded'> = {
  ready: false,
  camera: null,
  cameras: {},
  cameraUpdateCount: 0,
  emit: emitMapEvent,
  viewport: null,
  viewportCount: 0,
  lastPick: null,
  lastClick: null,
  lastHover: null,
  dragEvents: [],
  zoomControlEvents: [],
};

type MapTestCameraSnapshotProps = {
  id: UniqueId;
  primary: boolean;
};

function MapTestCameraSnapshot({
  id,
  primary,
}: MapTestCameraSnapshotProps): null {
  const { cameraState } = useMapCamera(id);

  useEffect(() => {
    const current = window.__mapTest ?? { ...EMPTY_HANDLE, loaded: false };
    const camera = { ...cameraState };

    window.__mapTest = {
      ...current,
      camera: primary ? camera : current.camera,
      cameras: { ...current.cameras, [id]: camera },
      cameraUpdateCount: current.cameraUpdateCount + 1,
    };
  }, [cameraState, id, primary]);

  return null;
}

/**
 * Test-only bridge that mirrors BaseMap readiness and public camera-store
 * snapshots onto `window.__mapTest` for Playwright integration tests.
 *
 * It also offers an `emit` function limited to the public map event union, so
 * tests exercise the real bus instead of reaching into map internals. This
 * component renders nothing and is only used by the example app test routes.
 *
 * @param props - The primary map identity, optional additional map identities, and load state.
 * @returns Camera snapshot subscribers for each map identity.
 */
export function MapTestBridge({
  id,
  ids = [],
  loaded,
}: MapTestBridgeProps): ReactElement {
  const mapIds = [id, ...ids.filter((candidate) => candidate !== id)];

  useEffect(() => {
    const current = window.__mapTest ?? { ...EMPTY_HANDLE, loaded: false };

    window.__mapTest = { ...current, loaded, emit: emitMapEvent };
  }, [loaded]);

  useOn<MapViewportBusEvent>(MapEvents.viewport, (event) => {
    const current = window.__mapTest ?? { ...EMPTY_HANDLE, loaded: false };

    window.__mapTest = {
      ...current,
      ready: true,
      viewport: event.payload,
      viewportCount: current.viewportCount + 1,
    };
  });

  useOn<MapClickEvent>(MapEvents.click, (event) => {
    const current = window.__mapTest ?? { ...EMPTY_HANDLE, loaded: false };
    const { info } = event.payload;

    window.__mapTest = {
      ...current,
      lastPick: {
        layerId: info.layerId ?? null,
        objectId: (info.object as { id?: string | number })?.id ?? null,
        index: info.index,
      },
      lastClick: event.payload,
    };
  });

  useOn<MapHoverEvent>(MapEvents.hover, (event) => {
    const current = window.__mapTest ?? { ...EMPTY_HANDLE, loaded: false };

    window.__mapTest = {
      ...current,
      lastHover: event.payload,
    };
  });

  useOn<MapDisableZoomEvent | MapEnableZoomEvent>(
    MapEvents.disableZoom,
    (event) => {
      const current = window.__mapTest ?? { ...EMPTY_HANDLE, loaded: false };

      window.__mapTest = {
        ...current,
        zoomControlEvents: [
          ...current.zoomControlEvents,
          { type: event.type, payload: event.payload },
        ],
      };
    },
  );
  useOn<MapDisableZoomEvent | MapEnableZoomEvent>(
    MapEvents.enableZoom,
    (event) => {
      const current = window.__mapTest ?? { ...EMPTY_HANDLE, loaded: false };

      window.__mapTest = {
        ...current,
        zoomControlEvents: [
          ...current.zoomControlEvents,
          { type: event.type, payload: event.payload },
        ],
      };
    },
  );

  useOn<MapDragStartEvent | MapDragEvent | MapDragEndEvent>(
    MapEvents.dragStart,
    (event) => {
      const current = window.__mapTest ?? { ...EMPTY_HANDLE, loaded: false };

      window.__mapTest = {
        ...current,
        dragEvents: [
          ...current.dragEvents,
          { type: event.type, payload: event.payload },
        ],
      };
    },
  );
  useOn<MapDragStartEvent | MapDragEvent | MapDragEndEvent>(
    MapEvents.drag,
    (event) => {
      const current = window.__mapTest ?? { ...EMPTY_HANDLE, loaded: false };

      window.__mapTest = {
        ...current,
        dragEvents: [
          ...current.dragEvents,
          { type: event.type, payload: event.payload },
        ],
      };
    },
  );
  useOn<MapDragStartEvent | MapDragEvent | MapDragEndEvent>(
    MapEvents.dragEnd,
    (event) => {
      const current = window.__mapTest ?? { ...EMPTY_HANDLE, loaded: false };

      window.__mapTest = {
        ...current,
        dragEvents: [
          ...current.dragEvents,
          { type: event.type, payload: event.payload },
        ],
      };
    },
  );

  return (
    <>
      {mapIds.map((mapId) => (
        <MapTestCameraSnapshot id={mapId} key={mapId} primary={mapId === id} />
      ))}
    </>
  );
}
