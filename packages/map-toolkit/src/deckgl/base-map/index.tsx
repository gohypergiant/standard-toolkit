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

import { useEffectEvent, useEmit } from '@accelint/bus/react';
import { Deckgl, useDeckgl } from '@deckgl-fiber-renderer/dom';
import type { PickingInfo, ViewStateChangeParameters } from '@deck.gl/core';
import 'client-only';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RbzHandler } from '@/maplibre';
import { isActiveMap, setActiveMap } from '@/maplibre/active-map-store';
import { toLonLat } from '@/shared/coordinates';
import { useMapCamera } from '../../camera';
import { CameraEventTypes } from '../../camera/events';
import { cameraStore, MAX_PITCH } from '../../camera/store';
import { getCursor } from '../../map-cursor/store';
import { DEFAULT_VIEW_STATE } from '../../shared/constants';
import { DARK_BASE_MAP_STYLE, PARAMETERS, PICKING_RADIUS } from './constants';
import { MapControls } from './controls';
import { deckAccess } from './deck-access';
import { MapEvents } from './events';
import { addMapHandler } from './map-internals';
import { OverlayBridge } from './overlay-bridge';
import { MapProvider } from './provider';
import {
  isTiltGesture,
  MOUSE_TILT_SENSITIVITY,
  type TiltBaseline,
  type TiltGesture,
  tiltCommandFor,
} from './tilt-gesture';
import { LOCKED_MAP_LIBRE_OPTION_KEYS } from './types';
import { MapInstanceContext, useMapInstance } from './use-map-instance';
import type { UniqueId } from '@accelint/core';
import type {
  Map as MapLibre,
  MapOptions,
  WebGLContextAttributesWithType,
} from 'maplibre-gl';
import type { MjolnirGestureEvent, MjolnirPointerEvent } from 'mjolnir.js';
import type { CameraSetViewEvent } from '../../camera/types';
import type {
  BaseMapProps,
  MapClickEvent,
  MapDragEndEvent,
  MapDragEvent,
  MapDragPayload,
  MapDragStartEvent,
  MapHoverEvent,
  MapLibreOptions,
  MapViewportEvent,
  SerializablePickingInfo,
} from './types';

const CANVAS_CONTEXT_ATTRIBUTES: WebGLContextAttributesWithType = {
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: false,
  failIfMajorPerformanceCaveat: false,
  desynchronized: false,
  contextType: 'webgl2',
} as const;

const DEFAULT_ATTRIBUTION_CONTROL: MapOptions['attributionControl'] = {
  compact: true,
};

const LOCKED_MAP_LIBRE_OPTION_KEY_SET: ReadonlySet<string> = new Set(
  LOCKED_MAP_LIBRE_OPTION_KEYS,
);
const CAMERA_EPSILON = 0.000001;

// MapLibre sizes its canvas from its container, so the inner element it mounts
// into must fill the wrapper that carries the consumer's `className`.
const MAP_CONTAINER_STYLE = { height: '100%', width: '100%' } as const;

// MapLibre v6's globe depth handling hides deck layers that write depth. The
// default `PARAMETERS` pair `depthTest: false` with `depthWriteEnabled: true`,
// so the globe view turns depth writes off. Consumer `parameters` still win.
const GLOBE_PARAMETERS = { depthWriteEnabled: false } as const;

// Stable defaults so omitted props keep one identity across the re-render that
// every camera `move` triggers, instead of allocating a fresh object per render.
const EMPTY_PARAMETERS = {} as const;
const EMPTY_WIDGETS: NonNullable<BaseMapProps['widgets']> = [];

const RESIZE_DEBOUNCE_MS = 200;

const EASINGS: Record<string, (t: number) => number> = {
  'ease-in': (t) => t * t,
  'ease-out': (t) => t * (2 - t),
  'ease-in-out': (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  linear: (t) => t,
};

type CameraPosition = {
  latitude: number;
  longitude: number;
  pitch: number;
  rotation: number;
  zoom: number;
};

/**
 * Determines whether two cameras are the same within `CAMERA_EPSILON`.
 *
 * @param a - The first camera.
 * @param b - The second camera.
 * @returns Whether every camera field matches.
 *
 * @remarks pure function
 */
function isSameCamera(a: CameraPosition, b: CameraPosition): boolean {
  return (
    Math.abs(a.latitude - b.latitude) <= CAMERA_EPSILON &&
    Math.abs(a.longitude - b.longitude) <= CAMERA_EPSILON &&
    Math.abs(a.zoom - b.zoom) <= CAMERA_EPSILON &&
    Math.abs(a.pitch - b.pitch) <= CAMERA_EPSILON &&
    Math.abs(a.rotation - b.rotation) <= CAMERA_EPSILON
  );
}

type MapInteractionKey =
  | 'boxZoom'
  | 'dragPan'
  | 'keyboard'
  | 'scrollZoom'
  | 'touchPitch'
  | 'touchZoomRotate';

/**
 * Keeps one MapLibre interaction handler in sync with its boolean option.
 *
 * Each handler gets its own effect that depends on the option's value, so a
 * parent re-render that recreates `mapLibreOptions` with the same values leaves
 * the handler alone. Re-applying it would undo a `map:disableZoom` or
 * `map:disablePan` event that is still in effect.
 *
 * @param map - The mounted MapLibre map, or `null` before it exists.
 * @param key - The MapLibre handler to update.
 * @param enabled - The option value. Only booleans apply here; handler option
 * objects are consumed when the map is constructed.
 */
function useMapInteraction(
  map: MapLibre | null,
  key: MapInteractionKey,
  enabled: unknown,
): void {
  const desired = typeof enabled === 'boolean' ? enabled : undefined;

  useEffect(() => {
    if (!map || desired === undefined) {
      return;
    }

    if (desired) {
      map[key].enable();
    } else {
      map[key].disable();
    }
  }, [desired, key, map]);
}

/**
 * Creates the rubber band zoom handler and registers it with MapLibre.
 *
 * RBZ is optional. Registration reads a private MapLibre field and throws on a
 * version that does not have it. The handler appends a DOM node to the map
 * container when it is created, so a failed registration destroys it rather
 * than leaving it behind, and the failure is reported without stopping the
 * map from finishing its load.
 *
 * @param map - The MapLibre map to register the handler on.
 * @param id - The map id, used to gate activation to the active map.
 * @param rbzOptions - The consumer's RBZ options.
 * @returns The registered handler, or `null` when registration is unsupported.
 */
function registerRbz(
  map: MapLibre,
  id: UniqueId,
  rbzOptions: BaseMapProps['rbzOptions'],
): RbzHandler | null {
  const rbz = new RbzHandler(map, {
    ...rbzOptions,
    shouldActivate: () =>
      isActiveMap(id) && (rbzOptions?.shouldActivate?.() ?? true),
  });

  try {
    addMapHandler(map, 'customRbz', rbz);
  } catch (error) {
    rbz.destroy();
    console.error(error);

    return null;
  }

  return rbz;
}

/**
 * Removes locked keys from `mapLibreOptions` before they reach the underlying
 * MapLibre instance. Locked keys are either derived from BaseMap's camera/view
 * state, required by Deck.gl picking/interaction, or already exposed as
 * dedicated BaseMap props.
 *
 * @param options - The consumer's `mapLibreOptions`, or `undefined` when omitted.
 * @returns A new options object without locked keys; `{}` when `options` is `undefined`.
 *
 * @internal Exported solely for unit testing. Not part of the public API.
 */
export function stripLockedMapLibreOptions(
  options: MapLibreOptions | undefined,
): MapLibreOptions {
  if (!options) {
    return {};
  }
  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(options)) {
    if (!LOCKED_MAP_LIBRE_OPTION_KEY_SET.has(key)) {
      result[key] = value;
    }
  }

  return result as MapLibreOptions;
}

/**
 * Serializes PickingInfo for event bus transmission by removing non-cloneable properties.
 * Omits viewport, layer, and sourceLayer (contain functions) but preserves layer IDs.
 *
 * @param info - The PickingInfo object from Deck.gl.
 * @returns Serializable picking info with layer IDs extracted.
 */
function serializePickingInfo(info: PickingInfo): SerializablePickingInfo {
  const { viewport, layer, sourceLayer, ...infoRest } = info;

  return {
    layerId: layer?.id,
    sourceLayerId: sourceLayer?.id,
    ...infoRest,
  };
}

/**
 * Strips non-serializable properties from Mjolnir events for event bus transmission.
 * Overloaded to handle both GestureEvent and PointerEvent types.
 * Removes functions, DOM elements, and PointerEvent objects that cannot be cloned.
 *
 * @param event - The MjolnirGestureEvent from Deck.gl.
 * @returns Serializable gesture event with non-cloneable properties removed.
 */
function serializeMjolnirEvent(
  event: MjolnirGestureEvent,
): Omit<
  MjolnirGestureEvent,
  | 'stopPropagation'
  | 'preventDefault'
  | 'stopImmediatePropagation'
  | 'srcEvent'
  | 'rootElement'
  | 'target'
  | 'changedPointers'
  | 'pointers'
>;
/**
 * Strips non-serializable properties from Mjolnir events for event bus transmission.
 * Overloaded to handle both GestureEvent and PointerEvent types.
 * Removes functions and DOM elements that cannot be cloned.
 *
 * @param event - The MjolnirPointerEvent from Deck.gl.
 * @returns Serializable pointer event with non-cloneable properties removed.
 */
function serializeMjolnirEvent(
  event: MjolnirPointerEvent,
): Omit<
  MjolnirPointerEvent,
  | 'stopPropagation'
  | 'preventDefault'
  | 'stopImmediatePropagation'
  | 'srcEvent'
  | 'rootElement'
  | 'target'
>;
function serializeMjolnirEvent(
  event: MjolnirGestureEvent | MjolnirPointerEvent,
) {
  const {
    stopImmediatePropagation,
    stopPropagation,
    preventDefault,
    srcEvent,
    rootElement,
    target,
    ...rest
  } = event;

  // Remove pointer arrays if present (only on MjolnirGestureEvent)
  if ('changedPointers' in rest) {
    const { changedPointers, pointers, ...gestureRest } = rest;

    return gestureRest;
  }

  return rest;
}

/**
 * Projects a Deck.gl gesture event onto the {@link TiltGesture} shape the tilt
 * handlers need: the mouse buttons, cumulative drag deltas, and the modifier
 * key (which lives on the wrapped `srcEvent`, not the gesture event itself).
 *
 * @param event - The Deck.gl/Mjolnir gesture event from `onDragStart`/`onDrag`.
 * @returns The button + delta + modifier subset used to classify and map the drag.
 */
function toTiltGesture(event: MjolnirGestureEvent): TiltGesture {
  return {
    leftButton: event.leftButton,
    rightButton: event.rightButton,
    deltaX: event.deltaX,
    deltaY: event.deltaY,
    ctrlKey: event.srcEvent.ctrlKey,
  };
}

/**
 * Builds the serializable payload for the `map:drag*` bus events. Bus consumers
 * such as `useMeasurement` need the modifier-key state to decide whether to
 * claim the drag (e.g. alt+drag measures, plain drag pans), so it travels with
 * the coordinate instead of requiring consumers to track key state themselves.
 *
 * @template Coordinate - `[number, number]` for start/move, or nullable for end.
 * @param id - The map instance id included in the payload.
 * @param coordinate - The `[lng, lat]` at the pointer, or `null` when off the globe.
 * @param srcEvent - The wrapped DOM event, read only for its shift/ctrl/alt flags.
 * @returns The drag payload with `coordinate` kept as `Coordinate`, plus the modifier flags.
 */
function toDragPayload<Coordinate extends [number, number] | null>(
  id: UniqueId,
  coordinate: Coordinate,
  srcEvent: Pick<MouseEvent, 'shiftKey' | 'ctrlKey' | 'altKey'>,
): Omit<MapDragPayload, 'coordinate'> & { coordinate: Coordinate } {
  return {
    id,
    coordinate,
    shiftKey: srcEvent.shiftKey,
    ctrlKey: srcEvent.ctrlKey,
    altKey: srcEvent.altKey,
  };
}

/**
 * A React component that provides a Deck.gl-powered base map with MapLibre GL integration.
 *
 * This component serves as the foundation for building interactive map applications with
 * support for click and hover events through a centralized event bus. It integrates
 * Deck.gl for 3D visualizations with MapLibre GL for the base map tiles.
 *
 * **Map Mode Integration**: BaseMap automatically creates a `MapProvider` internally,
 * which sets up the map mode state management for this instance.
 * - **Children**: Only Deck.gl layer components can be rendered as children. Custom Deck.gl
 *   layers can use `useMapMode()` without parameters to access context.
 * - **Siblings**: UI components (buttons, toolbars, etc.) must be rendered as siblings
 *   and pass `id` to `useMapMode(id)`.
 *
 * **Event Bus**: Click and hover events are emitted through the event bus with the `id`
 * included in the payload, allowing multiple map instances to coexist without interference.
 *
 * @param props - BaseMap props, which extend the Deck.gl props except `onLoad` and `useDevicePixels`.
 * @param props.id - Required unique map id; scopes camera state, map mode and every bus event payload.
 * @param props.className - Applied to a wrapper element, not the element MapLibre mounts into.
 * @param props.onClick - Called with the full `PickingInfo` and gesture event before `map:click` is emitted.
 * @param props.onHover - Called before `map:hover` is emitted; also marks this map as the active map.
 * @param props.onLoad - Fires once per map from MapLibre's `load` event, after BaseMap applies the projection and registers RBZ. It is not forwarded to deck's `onLoad`.
 * @param props.enableRbz - Enables rubber band zoom. Also defaults `boxZoom` to `false`.
 * @param props.rbzOptions - Options for rubber band zoom. Only applies when `enableRbz` is `true`.
 * @param props.boxZoom - Native MapLibre box zoom. Defaults to `!enableRbz`.
 * @param props.mapLibreOptions - Extra MapLibre options. Locked keys are stripped.
 * @returns A map component with Deck.gl and MapLibre GL integration
 *
 * @remarks
 * Right-drag (or ctrl + left-drag) rotates and pitches the camera through the
 * camera store and promotes a `'2D'` view to `'2.5D'`; plain left-drag pans and
 * emits `map:drag*` events. The globe view turns off deck depth writes.
 *
 * @example
 * ```tsx
 * // Basic usage with id (recommended: module-level constant)
 * import { BaseMap } from '@accelint/map-toolkit/deckgl';
 * import { uuid } from '@accelint/core';
 *
 * // Create id at module level for stability and easy sharing
 * const MAIN_MAP_ID = uuid();
 *
 * export function MapView() {
 *   return <BaseMap className="w-full h-full" id={MAIN_MAP_ID} />;
 * }
 * ```
 *
 * @example
 * ```tsx
 * // With map mode and event handlers
 * import { BaseMap } from '@accelint/map-toolkit/deckgl';
 * import { useMapMode } from '@accelint/map-toolkit/map-mode';
 * import { uuid } from '@accelint/core';
 * import type { PickingInfo } from '@deck.gl/core';
 * import type { MjolnirGestureEvent } from 'mjolnir.js';
 *
 * // Module-level constant - stable and shareable across all components
 * const MAIN_MAP_ID = uuid();
 *
 * function Toolbar() {
 *   // Access map mode using the shared id
 *   const { mode, requestModeChange } = useMapMode(MAIN_MAP_ID);
 *   return <div>Current mode: {mode}</div>;
 * }
 *
 * export function InteractiveMap() {
 *   const handleClick = (info: PickingInfo, event: MjolnirGestureEvent) => {
 *     console.log('Clicked:', info.object);
 *   };
 *
 *   return (
 *     <div className="relative w-full h-full">
 *       <BaseMap
 *         className="absolute inset-0"
 *         id={MAIN_MAP_ID}
 *         onClick={handleClick}
 *       />
 *       <Toolbar />
 *     </div>
 *   );
 * }
 * ```
 */
export function BaseMap({
  id,
  className,
  children,
  controller = true,
  enableControlEvents = true,
  interleaved = true,
  parameters = EMPTY_PARAMETERS,
  styleUrl = DARK_BASE_MAP_STYLE,
  useDevicePixels = false,
  widgets: widgetsProp = EMPTY_WIDGETS,
  defaultView = '2D',
  initialViewState,
  onClick,
  onHover,
  onDragStart,
  onDrag,
  onDragEnd,
  onViewStateChange,
  onLoad,
  pickingRadius,
  enableRbz = false,
  rbzOptions,
  boxZoom: boxZoomProp,
  mapLibreOptions,
  ...rest
}: BaseMapProps) {
  const deckglInstance = useDeckgl();
  const rbzRef = useRef<RbzHandler | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  // Camera rotation/pitch captured at the start of a tilt drag; the gesture's
  // (per-drag, resets-to-zero) delta is applied on top so each new drag
  // continues from the current angle instead of snapping to an absolute.
  // Captured in `handleDragStart`, cleared in `handleDragEnd`; non-null only
  // while a tilt drag is in flight.
  const tiltBaselineRef = useRef<TiltBaseline | null>(null);
  // Latest rotation/pitch a drag frame wants applied, plus the rAF handle that
  // will apply it. `onDrag` fires once per raw pointermove (often several per
  // animation frame); writing the camera on each one forces a MapLibre repaint
  // per event and starves the next pointermove, which is the drag stutter. We
  // instead stash the newest target and let one rAF coalesce them into a single
  // `setCameraState` per frame — the same one-repaint-per-frame cadence
  // MapLibre's own handlers use.
  const pendingTiltRef = useRef<TiltBaseline | null>(null);
  const tiltFrameRef = useRef<number | null>(null);
  // MapLibre can dispatch a synchronous `move` before `jumpTo` has committed
  // its camera. Suppress only that synchronous echo; delayed events still use
  // the value comparison in the move handler below.
  const isProgrammaticCameraUpdateRef = useRef(false);

  // The last camera the move handler wrote to the store. While the map is in
  // motion the store trails the live camera, so a store value equal to this is
  // the map's own echo rather than a request to move it.
  const lastMapCameraRef = useRef<CameraPosition | null>(null);

  // Derive boxZoom: disable when RBZ is enabled to avoid conflicts
  const boxZoom = boxZoomProp ?? !enableRbz;

  const { cameraState, setCameraState } = useMapCamera(id, {
    view: defaultView,
    zoom: initialViewState?.zoom ?? DEFAULT_VIEW_STATE.zoom,
    latitude: initialViewState?.latitude ?? DEFAULT_VIEW_STATE.latitude,
    longitude: initialViewState?.longitude ?? DEFAULT_VIEW_STATE.longitude,
  });

  const filteredMapLibreOptions = useMemo(
    () => stripLockedMapLibreOptions(mapLibreOptions),
    [mapLibreOptions],
  );

  // Spread order: default → consumer overrides → locked keys (last wins).
  // Projection is applied only after the style has loaded.
  const mapOptions = useMemo(
    () => ({
      attributionControl: DEFAULT_ATTRIBUTION_CONTROL,
      ...filteredMapLibreOptions,
      doubleClickZoom: false,
      dragRotate: false,
      pitchWithRotate: false,
      rollEnabled: false,
      maxPitch: MAX_PITCH,
      boxZoom,
    }),
    [boxZoom, filteredMapLibreOptions],
  );

  const { containerRef, map, mapRef } = useMapInstance({
    id,
    styleUrl,
    mapLibreOptions: mapOptions,
    cameraState,
    canvasContextAttributes: CANVAS_CONTEXT_ATTRIBUTES,
    rbzRef,
  });

  // Cancel a scheduled tilt frame if the map unmounts mid-drag, and drop a
  // pending resize debounce so it cannot emit a viewport for a torn-down map.
  useEffect(() => {
    return () => {
      if (tiltFrameRef.current !== null) {
        cancelAnimationFrame(tiltFrameRef.current);
      }

      if (resizeTimeoutRef.current !== null) {
        clearTimeout(resizeTimeoutRef.current);
        resizeTimeoutRef.current = null;
      }
    };
  }, []);

  // `setProjection` throws until the style has been parsed, and needs nothing
  // more. `getStyle()` is `undefined` until then, whereas `isStyleLoaded()` also
  // stays false while tiles load, which would drop a change made mid-pan. A
  // change made before the style is parsed is applied by the `style.load`
  // listener below. Initial application happens in `handleMapLoad`.
  useEffect(() => {
    if (!map?.getStyle()) {
      return;
    }

    map.setProjection({ type: cameraState.projection });
  }, [cameraState.projection, map]);

  // Every style application ends in `style.load`, as a diff or as a full load,
  // and resets the projection to the new style's own (usually none, so
  // mercator). Re-assert the camera store's projection each time. One listener
  // for the map's lifetime also leaves nothing behind when a diff changes
  // nothing and so never fires, which a per-swap `once` listener would.
  useEffect(() => {
    if (!map) {
      return;
    }

    const restoreProjection = () => {
      map.setProjection({ type: cameraStore.get(id).projection });
    };

    map.on('style.load', restoreProjection);

    return () => {
      map.off('style.load', restoreProjection);
    };
  }, [id, map]);

  // Run store-requested transitions through MapLibre's `easeTo` so MapLibre owns
  // the animation; the store is only cleared on `moveend` (see below).
  useEffect(() => {
    if (cameraState.transitionDuration && map && !isTransitioning) {
      setIsTransitioning(true);

      // Clear transition properties when the animation completes. Using moveend
      // ensures we wait for the actual animation to finish rather than guessing
      // with setTimeout. This handles interruptions correctly (user drag cancels
      // the animation and immediately fires moveend).
      const handleMoveEnd = () => {
        setIsTransitioning(false);
        setCameraState({
          latitude: cameraState.latitude,
          longitude: cameraState.longitude,
          zoom: cameraState.zoom,
          pitch: cameraState.pitch,
          rotation: cameraState.rotation,
          transitionDuration: undefined,
          transitionEasing: undefined,
        });
        map.off('moveend', handleMoveEnd);
      };

      map.once('moveend', handleMoveEnd);

      map.easeTo({
        center: [cameraState.longitude, cameraState.latitude],
        zoom: cameraState.zoom,
        bearing: cameraState.rotation,
        pitch: cameraState.pitch,
        duration: cameraState.transitionDuration,
        easing:
          EASINGS[cameraState.transitionEasing ?? 'ease-out'] ??
          EASINGS['ease-out'],
      });
    }
  }, [
    cameraState.transitionDuration,
    cameraState.latitude,
    cameraState.longitude,
    cameraState.zoom,
    cameraState.pitch,
    cameraState.rotation,
    cameraState.transitionEasing,
    setCameraState,
    isTransitioning,
    map,
  ]);

  // A transition's `moveend` never fires when its map is torn down mid-flight
  // (id change, Activity hide, StrictMode remount), which would leave the flag
  // set and block every later transition and store-to-map sync. This is its own
  // effect because the transition effect above lists `isTransitioning` in its
  // dependencies: a cleanup there would run the moment the flag flips and
  // cancel the transition it just started.
  useEffect(() => {
    if (!map) {
      return;
    }

    return () => {
      setIsTransitioning(false);
    };
  }, [map]);

  const emitClick = useEmit<MapClickEvent>(MapEvents.click);
  const emitHover = useEmit<MapHoverEvent>(MapEvents.hover);
  const emitViewport = useEmit<MapViewportEvent>(MapEvents.viewport);
  const emitSetView = useEmit<CameraSetViewEvent>(CameraEventTypes.setView);
  const emitDragStart = useEmit<MapDragStartEvent>(MapEvents.dragStart);
  const emitDrag = useEmit<MapDragEvent>(MapEvents.drag);
  const emitDragEnd = useEmit<MapDragEndEvent>(MapEvents.dragEnd);

  const resizeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const loadedMapRef = useRef<typeof map>(null);
  const previousStyleUrlRef = useRef(styleUrl);

  const handleClick = useCallback(
    (info: PickingInfo, event: MjolnirGestureEvent) => {
      // send full pickingInfo and event to user-defined onClick
      onClick?.(info, event);

      emitClick({
        info: serializePickingInfo(info),
        event: serializeMjolnirEvent(event),
        id,
      });
    },
    [emitClick, id, onClick],
  );

  const handleHover = useCallback(
    (info: PickingInfo, event: MjolnirPointerEvent) => {
      // Mark this map as the active instance for keyboard shortcuts (e.g. Shift for RBZ)
      setActiveMap(id);

      // send full pickingInfo and event to user-defined onHover
      onHover?.(info, event);

      emitHover({
        info: serializePickingInfo(info),
        event: serializeMjolnirEvent(event),
        id,
      });
    },
    [emitHover, id, onHover],
  );

  // Apply the latest coalesced tilt target (if any) to the camera and clear it.
  // Shared by the rAF callback (per-frame) and `handleDragEnd` (final flush).
  const flushPendingTilt = useEffectEvent(() => {
    const pending = pendingTiltRef.current;

    if (pending) {
      setCameraState({ rotation: pending.rotation, pitch: pending.pitch });
      pendingTiltRef.current = null;
    }
  });

  const handleDragStart = useEffectEvent(
    (info: PickingInfo, event: MjolnirGestureEvent) => {
      // send full pickingInfo and event to user-defined onDragStart first
      onDragStart?.(info, event);

      // Plain left-drag is a pan: forward it to the bus and leave the camera
      // alone. Tilt gestures (right-drag or ctrl + left-drag) belong to the
      // camera, so they never reach the bus.
      if (!isTiltGesture(toTiltGesture(event))) {
        const coordinate = toLonLat(info.coordinate);

        if (coordinate) {
          emitDragStart(toDragPayload(id, coordinate, event.srcEvent));
        }

        return;
      }

      // Tilt: drive the camera store directly so it remains the single source of
      // truth — MapLibre's own rotate/pitch handlers are off.
      //
      // Capture the baseline once, here, from the live store — `onDragStart`
      // fires exactly once per gesture, so each new drag continues from the
      // current camera angle instead of snapping to an absolute derived from the
      // (per-gesture, resets-to-zero) drag delta. Reading the store rather than
      // the render closure avoids a stale `cameraState` when the bus has updated
      // the camera without re-rendering BaseMap.
      const liveCamera = cameraStore.get(id);
      tiltBaselineRef.current = {
        rotation: liveCamera.rotation,
        pitch: liveCamera.pitch,
      };

      // Promote a flat 2D view to 2.5D so pitch can apply: the store locks 2D to
      // pitch 0, so tilt deltas only stick once the view is 2.5D. Doing it here
      // (not in `handleDrag`) flips the view once per gesture, before the first
      // tilt delta arrives.
      if (liveCamera.view === '2D') {
        emitSetView({ id, view: '2.5D' });
      }
    },
  );

  const handleDrag = useEffectEvent(
    (info: PickingInfo, event: MjolnirGestureEvent) => {
      // send full pickingInfo and event to user-defined onDrag first
      onDrag?.(info, event);

      // No baseline means `handleDragStart` classified this as a pan, not a
      // tilt: forward it to the bus and leave the camera untouched.
      if (!tiltBaselineRef.current) {
        const coordinate = toLonLat(info.coordinate);

        if (coordinate) {
          emitDrag(toDragPayload(id, coordinate, event.srcEvent));
        }

        return;
      }

      const command = tiltCommandFor(
        toTiltGesture(event),
        MOUSE_TILT_SENSITIVITY,
        tiltBaselineRef.current,
      );

      // Coalesce to one camera update per animation frame. Record the newest
      // target and, if no frame is already scheduled, schedule one. The rAF
      // callback applies whatever the latest target is and clears the handle, so
      // a burst of pointermoves within a frame collapses to a single
      // `setCameraState` (one MapLibre repaint) instead of one per event.
      pendingTiltRef.current = command;

      tiltFrameRef.current ??= requestAnimationFrame(() => {
        tiltFrameRef.current = null;
        flushPendingTilt();
      });
    },
  );

  const handleDragEnd = useEffectEvent(
    (info: PickingInfo, event: MjolnirGestureEvent) => {
      // send full pickingInfo and event to user-defined onDragEnd first
      onDragEnd?.(info, event);

      // dragEnd is a plain drag's terminator, so it always fires for one (with a
      // null coordinate if the release position is off the globe); consumers
      // that suppressed pan on dragStart rely on it to restore pan. A tilt has a
      // baseline and never reached the bus, so it ends silently.
      if (!tiltBaselineRef.current) {
        emitDragEnd(
          toDragPayload(id, toLonLat(info.coordinate), event.srcEvent),
        );
      }

      // Flush the last pending target so the camera lands exactly where the drag
      // ended (a frame may have been scheduled but not yet fired), then cancel
      // the pending frame and drop the baseline so the next gesture re-captures.
      if (tiltFrameRef.current !== null) {
        cancelAnimationFrame(tiltFrameRef.current);
        tiltFrameRef.current = null;
      }

      flushPendingTilt();
      tiltBaselineRef.current = null;
    },
  );

  const handleGetCursor = useCallback(() => {
    return getCursor(id);
  }, [id]);

  const handleViewStateChange = useEffectEvent(
    (params: ViewStateChangeParameters) => {
      onViewStateChange?.(params);

      const {
        viewId,
        viewState: { latitude, longitude, zoom },
      } = params;

      const viewport = deckAccess(deckglInstance)
        .getViewports()
        .find((vp) => vp.id === viewId);

      if (!viewport) {
        return;
      }

      emitViewport({
        id,
        bounds: viewport.getBounds(),
        latitude,
        longitude,
        zoom,
        width: viewport.width,
        height: viewport.height,
      });
    },
  );

  const handleResize = useEffectEvent(
    (params: { width: number; height: number }) => {
      // Debounce: only the final size of a resize burst should emit a viewport.
      if (resizeTimeoutRef.current) {
        clearTimeout(resizeTimeoutRef.current);
      }

      resizeTimeoutRef.current = setTimeout(() => {
        for (const vp of deckAccess(deckglInstance).getViewports()) {
          handleViewStateChange({
            viewId: vp.id,
            viewState: {
              latitude: vp.latitude,
              longitude: vp.longitude,
              zoom: vp.zoom,
              id: vp.id,
              bounds: vp.getBounds(),
              width: params.width,
              height: params.height,
            },
          } as ViewStateChangeParameters);
        }
      }, RESIZE_DEBOUNCE_MS);
    },
  );

  useEffect(() => {
    if (!map) {
      return;
    }

    const handleTiltMouseDown = (event: {
      originalEvent: MouseEvent;
      preventDefault: () => void;
    }) => {
      const gesture = {
        leftButton: event.originalEvent.button === 0,
        rightButton: event.originalEvent.button === 2,
        deltaX: 0,
        deltaY: 0,
        ctrlKey: event.originalEvent.ctrlKey,
      };

      if (
        cameraState.view === '2.5D' &&
        gesture.leftButton &&
        isTiltGesture(gesture)
      ) {
        event.preventDefault();
      }
    };

    map.on('mousedown', handleTiltMouseDown);
    return () => {
      map.off('mousedown', handleTiltMouseDown);
    };
  }, [cameraState.view, map]);

  useEffect(() => {
    if (!map) {
      return;
    }

    const handleMove = () => {
      if (isProgrammaticCameraUpdateRef.current) {
        return;
      }

      const center = map.getCenter();
      const nextCamera = {
        latitude: center.lat,
        longitude: center.lng,
        zoom: map.getZoom(),
        pitch: map.getPitch(),
        rotation: map.getBearing(),
      };

      if (isSameCamera(cameraStore.get(id), nextCamera)) {
        return;
      }

      lastMapCameraRef.current = nextCamera;
      setCameraState(nextCamera);
    };

    map.on('move', handleMove);
    return () => {
      map.off('move', handleMove);
      lastMapCameraRef.current = null;
    };
  }, [id, map, setCameraState]);

  useEffect(() => {
    if (!map || isTransitioning || cameraState.transitionDuration) {
      return;
    }

    // While the map is moving, a store value that equals what the move handler
    // last wrote is the map's own echo, and acting on it would fight the user's
    // gesture. Any other store value is a programmatic request and wins:
    // `jumpTo` interrupts the in-flight motion.
    if (
      map.isMoving() &&
      lastMapCameraRef.current &&
      isSameCamera(lastMapCameraRef.current, cameraState)
    ) {
      return;
    }

    const center = map.getCenter();
    const differs =
      Math.abs(center.lng - cameraState.longitude) > CAMERA_EPSILON ||
      Math.abs(center.lat - cameraState.latitude) > CAMERA_EPSILON ||
      Math.abs(map.getZoom() - cameraState.zoom) > CAMERA_EPSILON ||
      Math.abs(map.getBearing() - cameraState.rotation) > CAMERA_EPSILON ||
      Math.abs(map.getPitch() - cameraState.pitch) > CAMERA_EPSILON;

    if (differs) {
      isProgrammaticCameraUpdateRef.current = true;
      map.jumpTo({
        center: [cameraState.longitude, cameraState.latitude],
        zoom: cameraState.zoom,
        bearing: cameraState.rotation,
        pitch: cameraState.pitch,
      });
      queueMicrotask(() => {
        isProgrammaticCameraUpdateRef.current = false;
      });
    }
  }, [cameraState, isTransitioning, map]);

  // The map is constructed with these options, so each one below only needs to
  // re-apply when its own value changes. A parent that passes an inline
  // `mapLibreOptions` object gets a new identity every render; keying on the
  // values keeps unchanged options from being re-applied.
  const {
    dragPan,
    keyboard,
    maxBounds,
    maxZoom,
    minPitch,
    minZoom,
    renderWorldCopies,
    scrollZoom,
    touchPitch,
    touchZoomRotate,
  } = filteredMapLibreOptions;

  useEffect(() => {
    if (map && minZoom !== undefined) {
      map.setMinZoom(minZoom);
    }
  }, [map, minZoom]);

  useEffect(() => {
    if (map && maxZoom !== undefined) {
      map.setMaxZoom(maxZoom);
    }
  }, [map, maxZoom]);

  useEffect(() => {
    if (map && minPitch !== undefined) {
      map.setMinPitch(minPitch);
    }
  }, [map, minPitch]);

  // `maxBounds` is an object, so it re-applies when its identity changes.
  // `setMaxBounds` with equal bounds changes nothing but a repaint request.
  useEffect(() => {
    if (map && maxBounds !== undefined) {
      map.setMaxBounds(maxBounds);
    }
  }, [map, maxBounds]);

  useEffect(() => {
    if (map && renderWorldCopies !== undefined) {
      map.setRenderWorldCopies(renderWorldCopies);
    }
  }, [map, renderWorldCopies]);

  useMapInteraction(map, 'boxZoom', boxZoom);
  useMapInteraction(map, 'dragPan', dragPan);
  useMapInteraction(map, 'scrollZoom', scrollZoom);
  useMapInteraction(map, 'keyboard', keyboard);
  useMapInteraction(map, 'touchPitch', touchPitch);
  useMapInteraction(map, 'touchZoomRotate', touchZoomRotate);

  useEffect(() => {
    if (!map || previousStyleUrlRef.current === styleUrl) {
      return;
    }

    previousStyleUrlRef.current = styleUrl;
    map.setStyle(styleUrl, { diff: true });
  }, [map, styleUrl]);

  // First point at which `setProjection` is safe (after `style.load`).
  //
  // BaseMap's own load work and the consumer's `onLoad` also run from here, not
  // from deck's `onLoad` prop. deck's MapLibre overlay wraps `onLoad` to install
  // the listener that copies the map camera into deck, then re-sends every
  // overlay prop on each `setProps`. An `onLoad` among those props overwrites
  // the wrapper whenever a fiber commit lands before deck initializes, which
  // leaves deck's picking viewport frozen at the initial frame. Specifically,
  // this works around `@deck.gl/maplibre`'s `MapLibreOverlay` `setProps`
  // re-sending `onLoad` over the wrapper installed by `getDeckInstance`; the
  // workaround can be retired once an upstream fix lands.
  const handleMapLoad = useEffectEvent(() => {
    if (!map || loadedMapRef.current === map) {
      return;
    }

    const deck = deckAccess(deckglInstance);

    loadedMapRef.current = map;
    map.setProjection({ type: cameraState.projection });

    if (deck.isInitialized) {
      for (const viewport of deck.getViewports()) {
        emitViewport({
          id,
          bounds: viewport.getBounds(),
          latitude: viewport.latitude,
          longitude: viewport.longitude,
          zoom: viewport.zoom,
          width: viewport.width,
          height: viewport.height,
        });
      }
    }

    if (enableRbz && mapRef.current) {
      const rbz = registerRbz(mapRef.current.getMap(), id, rbzOptions);

      if (rbz) {
        rbzRef.current = rbz;
        rbz.startListening();

        // Ensure window has focus for keyboard events (critical in iframes like Storybook)
        window.focus();
      }
    }

    onLoad?.();
  });

  useEffect(() => {
    if (!map) {
      return;
    }

    const logError = (event: unknown) => {
      console.error(event);
    };
    map.on('error', logError);
    map.on('load', handleMapLoad);

    // A cached style can finish loading before React commits this listener
    // effect. `loaded()` closes that race without changing the once-per-map
    // contract enforced by `loadedMapRef`.
    if (map.loaded()) {
      handleMapLoad();
    }

    return () => {
      map.off('error', logError);
      map.off('load', handleMapLoad);
    };
  }, [handleMapLoad, map]);

  // Spread order: defaults → globe adjustment → consumer overrides (last wins).
  // Memoized so the object keeps its identity across the per-`move` re-renders.
  const isGlobe = cameraState.projection === 'globe';
  const deckParameters = useMemo(
    () => ({
      ...PARAMETERS,
      ...(isGlobe ? GLOBE_PARAMETERS : undefined),
      ...parameters,
    }),
    [isGlobe, parameters],
  );

  return (
    // `className` stays on a wrapper rather than the element MapLibre mounts
    // into. MapLibre's stylesheet gives `.maplibregl-map` an unlayered
    // `position: relative`, which beats layered utilities such as Tailwind's
    // `absolute`, and React rewriting `class` would strip MapLibre's own classes.
    <div className={className}>
      <div ref={containerRef} style={MAP_CONTAINER_STYLE} />
      {enableControlEvents && (
        <MapControls
          id={id}
          mapRef={mapRef}
          rbzRef={rbzRef}
          boxZoom={boxZoom}
        />
      )}
      <MapInstanceContext.Provider value={map}>
        <MapProvider cleanupOnUnmount={false} id={id}>
          <Deckgl
            {...rest}
            controller={controller}
            interleaved={interleaved}
            getCursor={handleGetCursor}
            useDevicePixels={useDevicePixels}
            onClick={handleClick}
            pickingRadius={pickingRadius ?? PICKING_RADIUS}
            onHover={handleHover}
            onDragStart={handleDragStart}
            onDrag={handleDrag}
            onDragEnd={handleDragEnd}
            onResize={handleResize}
            onViewStateChange={handleViewStateChange}
            widgets={widgetsProp}
            // @ts-expect-error - DeckglProps parameters type is overly strict for WebGL parameter spreading.
            // The merged object is valid at runtime but TypeScript cannot verify all possible parameter combinations.
            parameters={deckParameters}
          >
            <OverlayBridge
              {...rest}
              controller={controller}
              interleaved={interleaved}
              getCursor={handleGetCursor}
              useDevicePixels={useDevicePixels}
              onClick={handleClick}
              pickingRadius={pickingRadius ?? PICKING_RADIUS}
              onHover={handleHover}
              onDragStart={handleDragStart}
              onDrag={handleDrag}
              onDragEnd={handleDragEnd}
              onResize={handleResize}
              onViewStateChange={handleViewStateChange}
              widgets={widgetsProp}
              // @ts-expect-error - MapLibreOverlay's parameter type is overly strict for WebGL parameter spreading.
              // The merged object is valid at runtime but TypeScript cannot verify all possible parameter combinations.
              parameters={deckParameters}
            >
              {children}
            </OverlayBridge>
          </Deckgl>
        </MapProvider>
      </MapInstanceContext.Provider>
    </div>
  );
}
