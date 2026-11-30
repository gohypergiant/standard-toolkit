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

/**
 * Camera Store
 *
 * Manages camera state (position, zoom, pitch, rotation, projection, view) per map instance.
 * State is updated via bus events or direct actions.
 *
 * @example
 * ```tsx
 * import { cameraStore } from '@accelint/map-toolkit/camera';
 *
 * function MapInfo({ mapId }) {
 *   const { state } = cameraStore.use(mapId);
 *   return (
 *     <div>
 *       Lat: {state.latitude.toFixed(2)}, Lon: {state.longitude.toFixed(2)}
 *     </div>
 *   );
 * }
 * ```
 */

import { Broadcast } from '@accelint/bus';
import { clamp } from '@accelint/math';
import { fitBounds } from '@math.gl/web-mercator';
import { createMapStore } from '../shared/create-map-store';
import { CameraEventTypes } from './events';
import type { UniqueId } from '@accelint/core';
import type {
  CameraEvent,
  ProjectionType,
  TransitionEasing,
  ViewType,
} from './types';

const cameraBus = Broadcast.getInstance<CameraEvent>();

/**
 * Camera state for 2D view
 */
type CameraState2D = {
  latitude: number;
  longitude: number;
  zoom: number;
  pitch: 0;
  rotation: number;
  projection: 'mercator';
  view: '2D';
  transitionDuration?: number;
  transitionEasing?: TransitionEasing;
};

/**
 * Camera state for 3D view
 */
type CameraState3D = {
  latitude: number;
  longitude: number;
  zoom: number;
  pitch: 0;
  rotation: number;
  projection: 'globe';
  view: '3D';
  transitionDuration?: number;
  transitionEasing?: TransitionEasing;
};

/**
 * Camera state for 2.5D view
 */
type CameraState2Point5D = {
  latitude: number;
  longitude: number;
  zoom: number;
  pitch: number;
  rotation: number;
  projection: 'mercator';
  view: '2.5D';
  transitionDuration?: number;
  transitionEasing?: TransitionEasing;
};

/**
 * Union type for all camera states
 */
export type CameraState = CameraState2D | CameraState3D | CameraState2Point5D;

/**
 * Actions for camera management
 */
type CameraActions = {
  /** Update camera state directly */
  setCameraState: (state: Partial<CameraState>) => void;
};

/**
 * Storage for initial camera state per instance.
 * Used for reset operations to restore to initial values.
 *
 * @internal These caches live outside the store factory because reset operations
 * need access to the original initial values. They are cleaned up via `onCleanup`
 * hook when the store instance is destroyed, and via `clearCameraState()` for
 * manual cleanup. Do NOT use `cameraStore.clear()` directly in tests - use
 * `clearCameraState()` instead to ensure proper cleanup.
 */
const initialStateCache = new Map<UniqueId, CameraStateInput>();

/**
 * Track which instances have been initialized.
 * @internal See note on initialStateCache about cleanup.
 */
const initializedInstances = new Set<UniqueId>();

/**
 * Maximum pitch (degrees) the camera can tilt to in 2.5D, matching MapLibre's
 * `maxPitch`. The camera store clamps pitch to `[0, MAX_PITCH]`, so a stored
 * value never exceeds what the renderer can honor — a mouse tilt drag that
 * overshoots stores the clamped angle, not the raw drag value.
 *
 * Exported so consumers can bound their own pitch UI (e.g. a slider's max)
 * to the value the camera accepts, instead of hardcoding `85`.
 *
 * @example
 * ```tsx
 * import { MAX_PITCH } from '@accelint/map-toolkit/camera';
 *
 * <Slider minValue={0} maxValue={MAX_PITCH} value={pitch} />;
 * ```
 */
export const MAX_PITCH = 85;

/**
 * Input type for building camera state - simpler than union type
 */
type CameraStateInput = {
  latitude?: number;
  longitude?: number;
  zoom?: number;
  pitch?: number;
  rotation?: number;
  projection?: ProjectionType;
  view?: ViewType;
  transitionDuration?: number;
  transitionEasing?: TransitionEasing;
};

/**
 * Build a complete camera state from partial input.
 * Returns the appropriate discriminated union variant based on view/projection.
 *
 * This function ensures type-safe camera states by constructing the correct
 * discriminated union variant (2D, 2.5D, or 3D) based on view and projection
 * settings, applying appropriate defaults and constraints.
 *
 * @param partial - Optional partial camera state input
 * @returns Complete camera state matching one of the discriminated union variants
 *
 * @example
 * ```typescript
 * // Build 2D state (default)
 * const state2D = buildCameraState({
 *   latitude: 40.7128,
 *   longitude: -74.0060,
 *   zoom: 10,
 * });
 * // Result: { ..., view: '2D', projection: 'mercator', pitch: 0 }
 *
 * // Build 2.5D state
 * const state2Point5D = buildCameraState({
 *   latitude: 37.7749,
 *   longitude: -122.4194,
 *   zoom: 12,
 *   view: '2.5D',
 * });
 * // Result: { ..., view: '2.5D', projection: 'mercator', pitch: 60 }
 *
 * // Build 3D state
 * const state3D = buildCameraState({
 *   view: '3D',
 *   zoom: 2,
 * });
 * // Result: { ..., view: '3D', projection: 'globe', pitch: 0, rotation: 0 }
 * ```
 */
function buildCameraState(partial?: CameraStateInput): CameraState {
  const latitude = partial?.latitude ?? 0;
  const longitude = partial?.longitude ?? 0;
  const zoom = partial?.zoom ?? 0;
  const rotation = partial?.rotation ?? 0;

  // Determine which variant to build based on view/projection
  const is3D = partial?.view === '3D' || partial?.projection === 'globe';
  const is2Point5D = partial?.view === '2.5D';

  // Build base state for the appropriate view type
  let state: CameraState;

  if (is3D) {
    // 3D view: globe projection, no pitch, no rotation
    state = {
      latitude,
      longitude,
      zoom,
      pitch: 0,
      rotation: 0,
      projection: 'globe',
      view: '3D',
    } satisfies CameraState3D;
  } else if (is2Point5D) {
    // 2.5D view: mercator projection, variable pitch clamped to [0, MAX_PITCH].
    state = {
      latitude,
      longitude,
      zoom,
      pitch: clamp(0, MAX_PITCH, partial?.pitch ?? 60),
      rotation,
      projection: 'mercator',
      view: '2.5D',
    } satisfies CameraState2Point5D;
  } else {
    // Default: 2D view, mercator projection, no pitch
    state = {
      latitude,
      longitude,
      zoom,
      pitch: 0,
      rotation,
      projection: 'mercator',
      view: '2D',
    } satisfies CameraState2D;
  }

  // Always handle transition properties - either set or clear them
  if (partial?.transitionDuration !== undefined) {
    state.transitionDuration = partial.transitionDuration;
  }

  if (partial?.transitionEasing !== undefined) {
    state.transitionEasing = partial.transitionEasing;
  }

  return state;
}

/**
 * Determines whether two camera states hold the same values.
 *
 * Compares every own key, so an optional transition property that is present on
 * one state and absent on the other counts as a difference.
 *
 * @param a - The first camera state.
 * @param b - The second camera state.
 * @returns Whether both states have the same keys with identical values.
 *
 * @remarks pure function
 */
function isSameCameraState(a: CameraState, b: CameraState): boolean {
  const aRecord: Record<string, unknown> = a;
  const bRecord: Record<string, unknown> = b;
  const keys = Object.keys(aRecord);

  if (keys.length !== Object.keys(bRecord).length) {
    return false;
  }

  for (const key of keys) {
    if (
      !(Object.hasOwn(bRecord, key) && Object.is(aRecord[key], bRecord[key]))
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Default camera state
 */
const DEFAULT_CAMERA_STATE: CameraState = {
  latitude: 0,
  longitude: 0,
  zoom: 0,
  pitch: 0,
  rotation: 0,
  projection: 'mercator',
  view: '2D',
};

/**
 * Camera store instance
 */
export const cameraStore = createMapStore<CameraState, CameraActions>({
  defaultState: DEFAULT_CAMERA_STATE,

  actions: (_mapId, { get, replace }) => ({
    setCameraState: (updates: Partial<CameraState>) => {
      const currentState = get();
      // Use buildCameraState to ensure proper discriminated union type
      const nextState = buildCameraState({ ...currentState, ...updates });

      // A write that normalizes to the current state (e.g. a tilt drag held at
      // the pitch limit, clamped back to the stored value) must not replace the
      // state object: that would re-render every subscriber for no change.
      if (isSameCameraState(currentState, nextState)) {
        return;
      }

      replace(nextState);
    },
  }),

  bus: (mapId, { get, replace }) => {
    const unsubReset = cameraBus.on(CameraEventTypes.reset, ({ payload }) => {
      if (payload.id !== mapId) {
        return;
      }

      const state = get();
      const initialState = initialStateCache.get(mapId);
      const newState = buildCameraState({
        latitude: state.latitude,
        longitude: state.longitude,
        projection: state.projection,
        view: state.view,
        zoom: payload.zoom === false ? state.zoom : (initialState?.zoom ?? 0),
        pitch:
          payload.pitch === false ? state.pitch : (initialState?.pitch ?? 0),
        rotation:
          payload.rotation === false
            ? state.rotation
            : (initialState?.rotation ?? 0),
      });

      replace(newState);
    });

    const unsubSetCenter = cameraBus.on(
      CameraEventTypes.setCenter,
      ({ payload }) => {
        if (payload.id !== mapId) {
          return;
        }

        const state = get();
        const newState = buildCameraState({
          ...state,
          latitude: payload.latitude,
          longitude: payload.longitude,
          zoom: payload.zoom ?? state.zoom,
          rotation: payload.heading ?? state.rotation,
          pitch: payload.pitch ?? state.pitch,
          transitionDuration: payload.transitionDuration,
          transitionEasing: payload.transitionEasing,
        });

        replace(newState);
      },
    );

    const unsubFitBounds = cameraBus.on(
      CameraEventTypes.fitBounds,
      ({ payload }) => {
        if (payload.id !== mapId) {
          return;
        }

        const state = get();
        const { longitude, latitude, zoom } = fitBounds({
          width: payload.width,
          height: payload.height,
          bounds: [
            [payload.bounds[0], payload.bounds[1]],
            [payload.bounds[2], payload.bounds[3]],
          ],
          padding: payload.padding,
        });

        replace(
          buildCameraState({
            ...state,
            latitude,
            longitude,
            zoom,
            rotation: payload.heading ?? state.rotation,
            pitch: payload.pitch ?? state.pitch,
          }),
        );
      },
    );

    const unsubSetProjection = cameraBus.on(
      CameraEventTypes.setProjection,
      ({ payload }) => {
        if (payload.id !== mapId) {
          return;
        }

        const state = get();
        const newState = { ...state };
        newState.projection = payload.projection;
        newState.pitch = 0;
        if (payload.projection === 'globe') {
          newState.view = '3D';
        } else {
          newState.view = '2D';
        }
        replace(newState);
      },
    );

    const unsubSetView = cameraBus.on(
      CameraEventTypes.setView,
      ({ payload }) => {
        if (payload.id !== mapId) {
          return;
        }

        const state = get();

        // Rebuild through `buildCameraState` so the view's invariants hold on
        // this path too: 2D and 3D are locked to pitch 0 (leaving 2.5D must
        // flatten the map), 3D is globe, and 2.5D enters at its default tilt.
        replace(
          buildCameraState({
            ...state,
            view: payload.view,
            projection: payload.view === '3D' ? 'globe' : 'mercator',
            pitch: payload.view === '2.5D' ? 60 : 0,
          }),
        );
      },
    );

    const unsubSetZoom = cameraBus.on(
      CameraEventTypes.setZoom,
      ({ payload }) => {
        if (payload.id !== mapId) {
          return;
        }

        const state = get();
        replace({ ...state, zoom: payload.zoom });
      },
    );

    const unsubSetRotation = cameraBus.on(
      CameraEventTypes.setRotation,
      ({ payload }) => {
        if (payload.id !== mapId) {
          return;
        }

        const state = get();
        if (state.view !== '3D') {
          replace({ ...state, rotation: payload.rotation });
        }
      },
    );

    const unsubSetPitch = cameraBus.on(
      CameraEventTypes.setPitch,
      ({ payload }) => {
        if (payload.id !== mapId) {
          return;
        }

        const state = get();
        if (state.view === '2.5D') {
          replace({ ...state, pitch: clamp(0, MAX_PITCH, payload.pitch) });
        }
      },
    );

    return () => {
      unsubReset();
      unsubSetCenter();
      unsubFitBounds();
      unsubSetProjection();
      unsubSetView();
      unsubSetZoom();
      unsubSetRotation();
      unsubSetPitch();
    };
  },

  onCleanup: (mapId) => {
    initializedInstances.delete(mapId);
    initialStateCache.delete(mapId);
  },
});

// =============================================================================
// Convenience exports
// =============================================================================

/**
 * Initialize camera state for a map instance with optional initial values.
 * Should be called before using the camera store for a given mapId.
 *
 * @param mapId - Unique identifier for the map instance
 * @param initialState - Optional initial camera state
 * @returns void
 *
 * @example
 * ```typescript
 * import { uuid } from '@accelint/core';
 * import { initializeCameraState } from '@accelint/map-toolkit/camera';
 *
 * const mapId = uuid();
 *
 * // Initialize with default state
 * initializeCameraState(mapId);
 *
 * // Initialize with custom state
 * initializeCameraState(mapId, {
 *   latitude: 37.7749,
 *   longitude: -122.4194,
 *   zoom: 10,
 *   view: '2.5D',
 *   pitch: 45,
 * });
 * ```
 */
export function initializeCameraState(
  mapId: UniqueId,
  initialState?: CameraStateInput,
): void {
  if (initializedInstances.has(mapId)) {
    return; // Already initialized
  }

  initializedInstances.add(mapId);
  if (initialState) {
    initialStateCache.set(mapId, initialState);
  }
  const builtState = buildCameraState(initialState);
  // Set initial state BEFORE getInstance is called by useSyncExternalStore
  // This ensures any code path that creates the instance uses this state
  cameraStore.setInitialState(mapId, builtState);
}

/**
 * Hook to subscribe to camera state changes for a specific map.
 *
 * @param mapId - Unique identifier for the map instance
 * @param initialCameraState - Optional initial camera state (only used on first call)
 * @returns Camera state and setCameraState action
 *
 * @example
 * ```tsx
 * function MapInfo({ mapId }) {
 *   const { cameraState, setCameraState } = useMapCamera(mapId);
 *   return (
 *     <div>
 *       Lat: {cameraState.latitude.toFixed(2)}, Lon: {cameraState.longitude.toFixed(2)}
 *     </div>
 *   );
 * }
 * ```
 */
export function useMapCamera(
  mapId: UniqueId,
  initialCameraState?: CameraStateInput,
): {
  cameraState: CameraState;
  setCameraState: (state: Partial<CameraState>) => void;
} {
  // Initialize BEFORE subscribing to ensure first render has correct state.
  // This prevents MapLibre from rendering at default (0,0,0) and firing onMove
  // events that would overwrite the initialized state.
  // This is safe because initializeCameraState is idempotent (checks initializedInstances first).
  if (initialCameraState && !initializedInstances.has(mapId)) {
    initializeCameraState(mapId, initialCameraState);
  }

  const { state, setCameraState } = cameraStore.use(mapId);

  return { cameraState: state, setCameraState };
}

/**
 * Manually clear camera state for a specific map instance.
 *
 * Removes all cached state including initial values and subscription tracking.
 * Useful for cleanup when dynamically destroying map instances.
 *
 * @param mapId - The unique identifier for the map instance to clear
 * @returns void
 *
 * @example
 * ```typescript
 * import { clearCameraState } from '@accelint/map-toolkit/camera';
 *
 * // Clean up when removing a map
 * function removeMap(mapId: UniqueId) {
 *   clearCameraState(mapId);
 *   // ... remove map component
 * }
 * ```
 *
 * @example
 * ```typescript
 * import { clearCameraState } from '@accelint/map-toolkit/camera';
 * import { afterEach } from 'vitest';
 *
 * // Clean up in tests
 * afterEach(() => {
 *   clearCameraState('test-map-id');
 * });
 * ```
 */
export function clearCameraState(mapId: UniqueId): void {
  initializedInstances.delete(mapId);
  initialStateCache.delete(mapId);
  cameraStore.clear(mapId);
}
