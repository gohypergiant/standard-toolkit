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

import { radiansToDegrees } from '@turf/helpers';
import { destination } from '@turf/turf';
import type { DistanceUnit } from '@accelint/constants/units';
import type {
  Handler,
  HandlerResult,
  LngLatLike,
  Map as MaplibreMap,
  Point,
} from 'maplibre-gl';

const DISTANCE_THRESHOLD = 3; // pixels

/**
 * Visual style options for the RBZ selection rectangle.
 */
export type RbzStyleOptions = {
  /** CSS color string for the rectangle border (e.g. `'#39b7fa'`). */
  borderColor: string;
  /** Border width in pixels. */
  borderWidth: number;
  /**
   * CSS color string for the rectangle fill.
   * Include alpha for transparency (e.g. `'rgba(57, 183, 250, 0.1)'`).
   */
  fillColor: string;
};

/**
 * The origin point from which the selection rectangle grows during a drag.
 *
 * - `'topLeft'` — The mousedown position anchors the top-left corner;
 *   the rectangle expands toward the cursor.
 * - `'center'` — The mousedown position anchors the center; the rectangle
 *   expands outward in all directions symmetrically.
 */
export type RbzOrigin = 'topLeft' | 'center';

/**
 * Geographic buffer applied around the selection bounds before fitting the
 * viewport. Useful for adding a margin around the selected area.
 */
export type RbzBuffer = {
  /** Numeric distance to expand each side. */
  amount: number;
  /** Distance unit compatible with Turf.js (e.g. `'nauticalmiles'`). */
  unit: DistanceUnit;
};

/**
 * Configuration options for {@link RbzHandler}.
 */
export type RbzOptions = {
  /**
   * Determines the origin point of the selection rectangle during drag.
   * @default 'topLeft'
   */
  origin?: RbzOrigin;
  /**
   * When `true`, the selection rectangle is constrained to the viewport's
   * aspect ratio. When `false`, any freeform rectangle is allowed.
   * @default false
   */
  constrainAspectRatio?: boolean;
  /**
   * Optional geographic buffer to expand the selection area before fitting
   * the viewport. When omitted, no buffer is applied.
   */
  buffer?: RbzBuffer;
  /**
   * Visual style overrides for the selection rectangle.
   * Unspecified properties fall back to {@link DEFAULT_RBZ_STYLE}.
   */
  style?: Partial<RbzStyleOptions>;
  /**
   * Called before enabling on Shift press. Return `true` to allow activation,
   * `false` to skip. Useful for multi-map layouts where only the active map
   * should respond to keyboard shortcuts.
   *
   * When omitted, the handler always activates on Shift press.
   *
   * Only consulted while {@link RbzHandler.startListening} is active;
   * direct calls to {@link RbzHandler.enable} bypass this check.
   */
  shouldActivate?: () => boolean;
};

/**
 * Default visual style for the RBZ selection rectangle. Applied to any
 * {@link RbzStyleOptions} properties not overridden via {@link RbzOptions.style}.
 *
 * The values match the `outline-accent-primary-bold` semantic token from
 * `@accelint/design-foundation` (resolves to `#39b7fa` in the dark theme).
 * They are hardcoded as static hex/rgba rather than referencing the CSS
 * custom property because `RbzHandler` writes these values directly to
 * inline `style` attributes on a DOM element and runs outside React — it
 * has no access to the component's theme context or computed style. If you
 * need theme-reactive RBZ colors, read the CSS variable yourself (via
 * `getComputedStyle`) and pass the resolved value in through
 * {@link RbzOptions.style}.
 */
export const DEFAULT_RBZ_STYLE: RbzStyleOptions = {
  borderColor: '#39b7fa',
  borderWidth: 2,
  fillColor: 'rgba(57, 183, 250, 0.1)',
};

/**
 * A MapLibre GL handler that implements rubber-band zoom (RBZ): the user drags
 * a selection rectangle on the map and, on mouse release, the viewport fits to
 * that rectangle (plus an optional geographic buffer).
 *
 * Activation is **external** — call {@link enable} to arm the handler for one
 * gesture. The handler disables itself automatically after the gesture
 * completes or is cancelled via `Escape`.
 *
 * The handler creates its own absolutely-positioned overlay `<div>` and
 * appends it to the map container. No pre-existing HTML elements are required.
 *
 * @example
 * ```ts
 * import { addMapHandler } from '../deckgl/base-map/map-internals';
 *
 * // addMapHandler confines MapLibre's private, version-pinned
 * // _handlerManager._add API. It supports maplibre-gl ~6.19 only.
 * const rbz = new RbzHandler(map, {
 *   origin: 'topLeft',
 *   buffer: { amount: 10, unit: 'nauticalmiles' },
 *   style: { borderColor: '#FF8C00' },
 * });
 *
 * // Register through map-internals.ts, which confines MapLibre's private API.
 * addMapHandler(map, 'customRbz', rbz);
 *
 * // Let the handler manage Shift key + dragPan internally.
 * rbz.startListening();
 *
 * // BaseMap teardown order: destroy RBZ, remove the map, then clear stores.
 * rbz.destroy();
 * map.remove();
 * // BaseMap next calls clearAllMapStores(id).
 * ```
 */
export class RbzHandler implements Handler {
  private readonly _map: MaplibreMap;
  private readonly _rbzBox: HTMLElement;
  private readonly _style: RbzStyleOptions;
  private readonly _origin: RbzOrigin;
  private readonly _constrainAspectRatio: boolean;
  private readonly _buffer: RbzBuffer | undefined;
  private readonly _shouldActivate: (() => boolean) | undefined;

  private _enabled: boolean;
  private _startPos: Point | undefined;
  private _rbzBounds: [[number, number], [number, number]] | undefined;
  private _aspectRatio: number;
  private _aspectRatioAngle: number;
  private _isDrawing: boolean;
  private _isSuppressingScrollZoom: boolean;
  private _animationFrameId: number | null;
  private _isListening: boolean;

  constructor(map: MaplibreMap, options: RbzOptions = {}) {
    this._map = map;
    this._style = { ...DEFAULT_RBZ_STYLE, ...options.style };
    this._origin = options.origin ?? 'topLeft';
    this._constrainAspectRatio = options.constrainAspectRatio ?? false;
    this._buffer = options.buffer;
    this._shouldActivate = options.shouldActivate;

    this._enabled = false;
    this._startPos = undefined;
    this._rbzBounds = undefined;
    this._aspectRatio = 1;
    this._aspectRatioAngle = 45;
    this._isDrawing = false;
    this._isSuppressingScrollZoom = false;
    this._animationFrameId = null;
    this._isListening = false;

    this._rbzBox = this._createSelectionBox();
    this._map.getContainer().appendChild(this._rbzBox);
  }

  /**
   * Checks whether the handler is armed and ready to activate on mousedown.
   *
   * @returns True if the handler will respond to the next drag gesture, false otherwise.
   *
   * @example
   * ```typescript
   * if (rbzHandler.isEnabled()) {
   *   console.log('RBZ will activate on next Shift+drag');
   * }
   * ```
   */
  isEnabled(): boolean {
    return this._enabled;
  }

  /**
   * Checks whether a rubber-band selection is currently in progress.
   *
   * @returns True if user is actively dragging a selection rectangle, false otherwise.
   *
   * @example
   * ```typescript
   * if (rbzHandler.isActive()) {
   *   console.log('User is drawing selection box');
   * }
   * ```
   */
  isActive(): boolean {
    return this._isDrawing;
  }

  /**
   * Arms the handler for one drag gesture. After the gesture completes (or is
   * cancelled with `Escape`), the handler disables itself automatically.
   */
  enable(): void {
    this._enabled = true;
  }

  /**
   * Disarms the handler immediately, restoring any suppressed scroll zoom and
   * hiding the selection rectangle.
   */
  disable(): void {
    this._enabled = false;
    this._restoreScrollZoom();
    this.reset();
  }

  /**
   * Starts listening for Shift key events on the window to automatically
   * enable/disable the handler. Manages dragPan state internally.
   *
   * When a `shouldActivate` callback was provided in options, it is checked
   * on each Shift press — the handler only arms if the callback returns `true`.
   * This supports multi-map layouts where only the active map should respond.
   */
  startListening(): void {
    if (this._isListening) {
      return;
    }
    this._isListening = true;
    window.addEventListener('keydown', this._onWindowKeyDown);
    window.addEventListener('keyup', this._onWindowKeyUp);
  }

  /**
   * Removes the keyboard listeners installed by {@link startListening} and
   * disables the handler if armed, restoring `dragPan` that the Shift keydown
   * suspended. Idempotent — safe to call when not listening. Invoked
   * automatically by {@link destroy}.
   */
  stopListening(): void {
    if (!this._isListening) {
      return;
    }
    this._isListening = false;
    window.removeEventListener('keydown', this._onWindowKeyDown);
    window.removeEventListener('keyup', this._onWindowKeyUp);

    // The keyup listener is gone, so a Shift still held when listening stops
    // would otherwise leave dragPan disabled.
    if (this._enabled) {
      this._map.dragPan?.enable();
    }

    this.disable();
  }

  /**
   * Cancels the in-progress gesture and restores its input state.
   *
   * MapLibre calls this when it cancels input, including when an earlier active
   * handler blocks RBZ or the window blurs. MapLibre v6 does not call `reset`
   * for programmatic camera moves, so gesture completion also clears this state
   * from its own mouseup and Escape paths.
   *
   * DOM writes are synchronous: `reset` can fire multiple times in rapid
   * succession, and a deferred hide via `requestAnimationFrame` can end up
   * cancelled mid-flight, leaving the box visible after the gesture.
   */
  reset(): void {
    this._enabled = false;
    this._restoreScrollZoom();
    this._clearGestureState();
  }

  /**
   * Handles mousedown events to initiate rubber-band selection.
   * Part of the MapLibre Handler interface - called automatically by the map.
   *
   * @param e - The mousedown event from the browser.
   * @param point - The map-space point where the mousedown occurred.
   *
   * @internal
   */
  mousedown(e: MouseEvent, point: Point): void {
    if (!this._enabled || e.button !== 0) {
      return;
    }

    this._startPos = point;
    this._isDrawing = false;

    // Recalculate aspect ratios here as a simple way to handle window resizes,
    // since no resize event exists in the MapLibre handler spec.
    if (this._constrainAspectRatio) {
      this._calculateAspectRatios();
    }

    this._suppressScrollZoom();
  }

  /**
   * Handles mousemove events to update the selection rectangle during drag.
   * Part of the MapLibre Handler interface - called automatically by the map.
   *
   * @param _e - The mousemove event from the browser (unused).
   * @param point - The current map-space point of the mouse cursor.
   *
   * @internal
   */
  mousemove(_e: MouseEvent, point: Point): void {
    if (!this._enabled) {
      return;
    }

    if (!this._startPos) {
      return;
    }

    const p0 = this._startPos;
    const p1 = point;

    if (!this._isDrawing) {
      this._isDrawing = !p0.equals(p1) && p1.dist(p0) > DISTANCE_THRESHOLD;
    }

    const { left, top, width, height } = this._computeBoxGeometry(p0, p1);

    // Store bounds in screen-pixel space; unproject to LngLat on mouseup to
    // avoid per-frame geo calculations. MapLibre fitBounds expects [sw, ne].
    this._rbzBounds = [
      [left, top + height], // SW: bottom-left pixel
      [left + width, top], // NE: top-right pixel
    ];

    // Cancel previous frame if mousemove fires faster than 60fps
    if (this._animationFrameId !== null) {
      cancelAnimationFrame(this._animationFrameId);
    }

    this._animationFrameId = requestAnimationFrame(() => {
      this._rbzBox.style.display = 'block';
      this._rbzBox.style.opacity = this._isDrawing ? '1' : '0';
      this._rbzBox.style.transform = `translate(${left}px, ${top}px)`;
      this._rbzBox.style.width = `${width}px`;
      this._rbzBox.style.height = `${height}px`;
      this._animationFrameId = null;
    });
  }

  /**
   * Handles mouseup events to complete the selection and fit viewport to bounds.
   * Part of the MapLibre Handler interface - called automatically by the map.
   *
   * @param e - The mouseup event from the browser.
   * @param _point - The map-space point where mouseup occurred (unused).
   * @returns Camera animation instructions for MapLibre, or undefined if no selection made.
   *
   * @internal
   */
  mouseup(e: MouseEvent, _point: Point): HandlerResult | undefined {
    if (e.button !== 0) {
      return;
    }

    const bounds = this._rbzBounds;
    const isDrawing = this._enabled && this._isDrawing;

    // Complete or cancel any interrupted gesture. MapLibre v6 does not reset
    // handlers when programmatic camera moves occur mid-drag.
    this.reset();

    if (!(isDrawing && bounds)) {
      return;
    }

    const sw = this._map.unproject(bounds[0]);
    const ne = this._map.unproject(bounds[1]);
    const [fitSw, fitNe] = this._applyBuffer(sw, ne);
    const camera = this._map.cameraForBounds([fitSw, fitNe]);

    if (!camera) {
      return;
    }

    return {
      easeTo: {
        ...camera,
        essential: true,
      },
    };
  }

  /**
   * Handles keydown events to cancel selection with Escape key.
   * Part of the MapLibre Handler interface - called automatically by the map.
   *
   * @param e - The keydown event from the browser.
   *
   * @internal
   */
  keydown(e: KeyboardEvent): void {
    if (e.code === 'Escape') {
      this.reset();
    }
  }

  private _clearGestureState(): void {
    this._startPos = undefined;
    this._rbzBounds = undefined;
    this._isDrawing = false;

    if (this._animationFrameId !== null) {
      cancelAnimationFrame(this._animationFrameId);
      this._animationFrameId = null;
    }

    this._rbzBox.style.display = 'none';
    this._rbzBox.style.transform = 'translate(0px, 0px)';
    this._rbzBox.style.width = '0px';
    this._rbzBox.style.height = '0px';
  }

  private _createSelectionBox(): HTMLElement {
    const { borderColor, borderWidth, fillColor } = this._style;
    const box = document.createElement('div');

    box.dataset.rbzSelection = 'true';
    box.style.position = 'absolute';
    box.style.top = '0px';
    box.style.left = '0px';
    box.style.pointerEvents = 'none';
    box.style.display = 'none';
    box.style.border = `${borderWidth}px solid ${borderColor}`;
    box.style.backgroundColor = fillColor;
    box.style.boxSizing = 'border-box';

    return box;
  }

  /**
   * Computes the CSS box geometry (position and size) for the selection
   * rectangle given the drag start and current cursor positions.
   */
  private _computeBoxGeometry(
    start: Point,
    current: Point,
  ): { left: number; top: number; width: number; height: number } {
    const deltaX = Math.abs(current.x - start.x);
    const deltaY = Math.abs(current.y - start.y);

    let width: number;
    let height: number;

    if (this._constrainAspectRatio) {
      const pointerAngle = radiansToDegrees(Math.atan2(deltaY, deltaX));

      if (pointerAngle >= this._aspectRatioAngle) {
        width = Math.round(deltaY * this._aspectRatio);
        height = Math.round(deltaY);
      } else {
        width = Math.round(deltaX);
        height = Math.round(deltaX / this._aspectRatio);
      }
    } else {
      width = Math.round(deltaX);
      height = Math.round(deltaY);
    }

    if (this._origin === 'center') {
      // For center origin, input width/height represent half-dimensions;
      // the box grows symmetrically from the start point.
      return {
        left: start.x - width,
        top: start.y - height,
        width: width * 2,
        height: height * 2,
      };
    }

    // topLeft origin: anchor the closest corner to the drag start, expand
    // toward the current cursor position in all four quadrants.
    return {
      left: current.x < start.x ? start.x - width : start.x,
      top: current.y < start.y ? start.y - height : start.y,
      width,
      height,
    };
  }

  /**
   * Expands a SW/NE bounding box outward by the configured buffer distance.
   * Returns the original pair unmodified when no buffer is configured.
   */
  private _applyBuffer(
    sw: { lng: number; lat: number },
    ne: { lng: number; lat: number },
  ): [LngLatLike, LngLatLike] {
    if (!this._buffer) {
      return [sw, ne];
    }

    const { amount, unit } = this._buffer;

    const expandedSw = destination([sw.lng, sw.lat], amount, 225, {
      units: unit,
    });
    const expandedNe = destination([ne.lng, ne.lat], amount, 45, {
      units: unit,
    });

    const [swLng, swLat] = expandedSw.geometry.coordinates as [number, number];
    const [neLng, neLat] = expandedNe.geometry.coordinates as [number, number];

    return [
      { lng: swLng, lat: swLat },
      { lng: neLng, lat: neLat },
    ];
  }

  private _calculateAspectRatios(): void {
    const container = this._map.getContainer();
    const width = container.clientWidth;
    const height = container.clientHeight;

    this._aspectRatio = width / height;
    this._aspectRatioAngle = 90 - radiansToDegrees(Math.atan(width / height));
  }

  private _suppressScrollZoom(): void {
    if (!this._isSuppressingScrollZoom) {
      this._map.scrollZoom?.disable();
      this._isSuppressingScrollZoom = true;
    }
  }

  private _restoreScrollZoom(): void {
    if (this._isSuppressingScrollZoom) {
      this._map.scrollZoom?.enable();
      this._isSuppressingScrollZoom = false;
    }
  }

  // Arrow properties preserve `this` without explicit binding, so the same
  // reference can be used for add/removeEventListener on the window.
  // Distinct from the MapLibre Handler interface's `keydown` method, which
  // is invoked by the map for in-map keyboard events.
  private readonly _onWindowKeyDown = (e: KeyboardEvent): void => {
    // A held Shift fires key-repeat keydowns; only the first press may arm the
    // handler, otherwise a tool that disarmed it is overridden a few ms later.
    if (e.key !== 'Shift' || e.repeat) {
      return;
    }

    if (this._shouldActivate && !this._shouldActivate()) {
      return;
    }

    this.enable();
    this._map.dragPan?.disable();
  };

  private readonly _onWindowKeyUp = (e: KeyboardEvent): void => {
    if (e.key !== 'Shift') {
      return;
    }

    this.disable();
    this._map.dragPan?.enable();
  };

  /**
   * Removes the selection overlay element from the map container and stops
   * keyboard listeners. Call this when the handler will no longer be used
   * to avoid memory leaks.
   */
  destroy(): void {
    this.stopListening();
    this.reset();
    this._rbzBox.remove();
  }
}
