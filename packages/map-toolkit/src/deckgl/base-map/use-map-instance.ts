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
import { Map as MapLibre } from 'maplibre-gl';
import { createContext, useEffect, useRef, useState } from 'react';
import { clearAllMapStores } from '@/shared/cleanup';
import type { UniqueId } from '@accelint/core';
import type { MapOptions, WebGLContextAttributesWithType } from 'maplibre-gl';
import type { RefObject } from 'react';
import type { RbzHandler } from '@/maplibre/rbz-handler';
import type { CameraState } from '../../camera';
import type { MapHandle } from './types';

type MapInstanceOptions = {
  id: UniqueId;
  styleUrl: string;
  mapLibreOptions: Omit<
    Partial<MapOptions>,
    | 'container'
    | 'style'
    | 'center'
    | 'zoom'
    | 'bearing'
    | 'pitch'
    | 'canvasContextAttributes'
  >;
  cameraState: CameraState;
  canvasContextAttributes: WebGLContextAttributesWithType;
  rbzRef: RefObject<RbzHandler | null>;
};

type MapInstance = {
  containerRef: RefObject<HTMLDivElement | null>;
  map: MapLibre | null;
  mapRef: RefObject<MapHandle | null>;
};

/**
 * The MapLibre instance owned by BaseMap, provided to internal map children.
 */
export const MapInstanceContext = createContext<MapLibre | null>(null);

/**
 * Constructs a MapLibre map from the initial options and camera state.
 *
 * @param options - The style URL, MapLibre construction options, initial camera state, and canvas context attributes. The `id` and `rbzRef` fields are unused here.
 * @param container - The DOM element the map renders into.
 * @returns The newly constructed MapLibre instance.
 * @throws When MapLibre fails to construct, e.g. WebGL is unavailable.
 */
function createMapInstance(
  options: MapInstanceOptions,
  container: HTMLDivElement,
): MapLibre {
  const { cameraState } = options;

  return new MapLibre({
    ...options.mapLibreOptions,
    container,
    style: options.styleUrl,
    canvasContextAttributes: options.canvasContextAttributes,
    center: [cameraState.longitude, cameraState.latitude],
    zoom: cameraState.zoom,
    bearing: cameraState.rotation,
    pitch: cameraState.pitch,
  });
}

/**
 * Creates and owns a MapLibre map instance for BaseMap.
 *
 * The creation effect is owned by BaseMap, above MapProvider's cleanup effect,
 * so the map and its RBZ handler are destroyed before the per-map stores.
 *
 * Only `id` and `rbzRef` re-create the map. The other options are read once,
 * when the map is created.
 *
 * @param options - The map identity, initial construction options, and lifecycle refs.
 * @returns The container and map refs plus the mounted map instance.
 * @example
 * ```typescript
 * const { containerRef, map, mapRef } = useMapInstance({
 *   id,
 *   styleUrl,
 *   mapLibreOptions: {},
 *   cameraState,
 *   canvasContextAttributes,
 *   rbzRef,
 * });
 *
 * return <div ref={containerRef} />;
 * ```
 */
export function useMapInstance({
  id,
  styleUrl,
  mapLibreOptions,
  cameraState,
  canvasContextAttributes,
  rbzRef,
}: MapInstanceOptions): MapInstance {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapHandle | null>(null);
  const [map, setMap] = useState<MapLibre | null>(null);
  const optionsRef = useRef<MapInstanceOptions | null>(null);

  optionsRef.current = {
    id,
    styleUrl,
    mapLibreOptions,
    cameraState,
    canvasContextAttributes,
    rbzRef,
  };

  useEffect(() => {
    const container = containerRef.current;
    const options = optionsRef.current;

    if (!(container && options)) {
      return;
    }

    let instance: MapLibre;

    try {
      instance = createMapInstance(options, container);
    } catch (error) {
      console.error(error);
      return;
    }

    mapRef.current = { getMap: () => instance };
    setMap(instance);

    return () => {
      // MapLibre v6 destroys handlers as part of remove(), so RBZ must be
      // destroyed first.
      rbzRef.current?.destroy();
      rbzRef.current = null;
      instance.remove();
      mapRef.current = null;
      setMap(null);
      clearAllMapStores(id);
    };
  }, [id, rbzRef]);

  return { containerRef, map, mapRef };
}
