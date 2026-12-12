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
  DISTANCE_UNIT_SYMBOLS,
  type DistanceUnit,
} from '@accelint/constants/units';
import {
  type ClickEvent,
  DrawLineStringMode,
  type FeatureCollection,
  type ModeProps,
  type PointerMoveEvent,
  type SimpleFeatureCollection,
  type Tooltip,
} from '@deck.gl-community/editable-layers';
import { type Coord, distance } from '@turf/turf';
import { DEFAULT_DISTANCE_UNITS } from '@/shared/units';
import { formatDistanceTooltip } from '../../shared/constants';

/**
 * Extends DrawLineStringMode to display distance tooltip between points.
 *
 * Shows the distance from the last clicked point to the current cursor position
 * while drawing a line string. The tooltip updates in real-time as the cursor moves.
 *
 * ## Drawing Flow
 * 1. Click to add first point
 * 2. Move cursor (tooltip shows distance from last point)
 * 3. Click to add more points
 * 4. Double-click to finish the line string
 *
 *
 * @example
 * ```typescript
 * import { DrawLineStringModeWithTooltip } from '@accelint/map-toolkit/deckgl/shapes/draw-shape-layer/modes';
 *
 * // Used internally by DrawShapeLayer
 * const mode = new DrawLineStringModeWithTooltip();
 * ```
 */
export class DrawLineStringModeWithTooltip extends DrawLineStringMode {
  /** Current tooltip state (null when not drawing) */
  private tooltip: Tooltip | null = null;

  /**
   * Finish drawing the line string.
   *
   * Creates a LineString geometry from the click sequence and emits an edit action.
   * Requires at least 2 points to create a valid line string.
   * Extracted to share between double-click workaround and parent class logic.
   *
   * @param props - Mode properties with onEdit callback
   */
  override finishDrawing(props: ModeProps<SimpleFeatureCollection>): void {
    const clickSequence = this.getClickSequence();
    if (clickSequence.length <= 1) {
      return;
    }

    const lineStringToAdd = {
      type: 'LineString' as const,
      coordinates: [...clickSequence],
    };

    this.resetClickSequence();
    this.tooltip = null;

    const editAction = this.getAddFeatureAction(lineStringToAdd, props.data);
    if (editAction) {
      props.onEdit(editAction);
    }
  }

  /**
   * Override handleClick to store props for double-click workaround.
   *
   * Caches the mode props so that the external double-click handler can
   * access them when finishing the drawing.
   *
   * @param event - Click event with map coordinates
   * @param props - Mode properties including onEdit callback
   */
  override handleClick(
    event: ClickEvent,
    props: ModeProps<SimpleFeatureCollection>,
  ): void {
    super.handleClick(event, props);
  }

  /**
   * Handle pointer move events to update the tooltip with distance.
   *
   * Calculates the distance from the last clicked point to the current
   * cursor position and displays it in the configured distance units.
   *
   * @param event - Pointer move event with cursor position
   * @param props - Mode properties including distance units configuration
   */
  override handlePointerMove(
    event: PointerMoveEvent,
    props: ModeProps<FeatureCollection>,
  ): void {
    super.handlePointerMove(event, props);

    const clickSequence = this.getClickSequence();
    if (!clickSequence.length) {
      this.tooltip = null;
      return;
    }

    const { mapCoords } = event;
    const distanceUnits =
      (props.modeConfig?.distanceUnits as DistanceUnit) ??
      DEFAULT_DISTANCE_UNITS;

    const lastPoint = clickSequence.at(-1) as Coord;
    const currentPoint = mapCoords as Coord;

    const dist = distance(lastPoint, currentPoint, { units: distanceUnits });
    const unitAbbrev = DISTANCE_UNIT_SYMBOLS[distanceUnits];

    this.tooltip = {
      position: mapCoords,
      text: formatDistanceTooltip(dist, unitAbbrev),
    };
  }

  /**
   * Get the current tooltip array for rendering.
   *
   * @returns Array containing the tooltip if one is active, empty array otherwise
   */
  override getTooltips(): Tooltip[] {
    return this.tooltip ? [this.tooltip] : [];
  }

  /**
   * Reset the click sequence and clear the tooltip together.
   *
   * The mode instance is cached and reused across draw sessions, so without
   * this override `this.tooltip` would persist from one session into the next
   * and flash before `handlePointerMove` overwrites it.
   */
  override resetClickSequence(): void {
    super.resetClickSequence();
    this.tooltip = null;
  }
}
