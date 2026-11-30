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

// __private-exports

import type { Handler, Map as MapLibre } from 'maplibre-gl';

type MapHandlerManager = {
  _add(name: string, handler: Handler): void;
};

type MapInternals = {
  _handlerManager?: unknown;
};

/**
 * Determines whether an unknown private MapLibre handler manager exposes the
 * registration method required by RBZ.
 *
 * @param value - The private handler manager value read from the map.
 * @returns Whether the value supports custom handler registration.
 *
 * @remarks pure function
 */
function isMapHandlerManager(value: unknown): value is MapHandlerManager {
  if (!value || typeof value !== 'object') {
    return false;
  }

  return '_add' in value && typeof value._add === 'function';
}

/**
 * Registers a custom MapLibre interaction handler using the version-pinned
 * private handler manager.
 *
 * @param map - The MapLibre map that owns the handler.
 * @param name - The handler's unique registration name.
 * @param handler - The MapLibre interaction handler to register.
 * @returns Nothing.
 * @throws {Error} When MapLibre does not expose `_handlerManager._add`, which
 * indicates an unsupported MapLibre version.
 */
export function addMapHandler(
  map: MapLibre,
  name: string,
  handler: Handler,
): void {
  // MapLibre does not expose public custom-handler registration. This is the
  // sole typed escape hatch for its private, version-pinned handler manager.
  const { _handlerManager } = map as unknown as MapInternals;

  if (!isMapHandlerManager(_handlerManager)) {
    throw new Error(
      'MapLibre private field "_handlerManager._add" is unavailable. Custom handlers require maplibre-gl ~6.19.',
    );
  }

  _handlerManager._add(name, handler);
}
