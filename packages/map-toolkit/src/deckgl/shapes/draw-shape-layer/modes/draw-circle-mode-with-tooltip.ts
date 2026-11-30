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
  DrawCircleFromCenterMode,
  type ModeProps,
  type PointerMoveEvent,
  type SimpleFeatureCollection,
  type Tooltip,
} from '@deck.gl-community/editable-layers';
import { DEFAULT_DISTANCE_UNITS } from '@/shared/units';
import { formatCircleTooltip } from '../../shared/constants';
import { computeCircleMeasurements } from '../../shared/utils/geometry-measurements';

/**
 * Extends DrawCircleFromCenterMode to display radius and area tooltip.
 *
 * Shows the radius and area of the circle being drawn based on the radius
 * from center point to cursor position. The tooltip updates in real-time as
 * the cursor moves, displaying measurements in the configured distance units.
 *
 * ## Usage
 * This mode is automatically used by DrawShapeLayer when drawing circles.
 * The mode is cached at module level to prevent deck.gl assertion failures.
 *
 * ## Drawing Flow
 * 1. Click to set center point
 * 2. Move cursor to set radius (tooltip shows radius and area)
 * 3. Click to finish the circle
 *
 * @example
 * ```typescript
 * import { DrawCircleModeWithTooltip } from '@accelint/map-toolkit/deckgl/shapes/draw-shape-layer/modes';
 *
 * // Used internally by DrawShapeLayer
 * const mode = new DrawCircleModeWithTooltip();
 * ```
 */
export class DrawCircleModeWithTooltip extends DrawCircleFromCenterMode {
  /** Current tooltip state (null when not drawing) */
  private tooltip: Tooltip | null = null;

  /**
   * Handle pointer move events to update the tooltip with circle measurements.
   * Calculates radius and area based on the distance from center to cursor.
   *
   * @param event - Pointer move event with cursor position
   * @param props - Mode properties including distance units configuration
   */
  override handlePointerMove(
    event: PointerMoveEvent,
    props: ModeProps<SimpleFeatureCollection>,
  ) {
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

    const centerPoint = clickSequence.at(-1) as [number, number];
    const edgePoint = mapCoords as [number, number];

    const { radius, area } = computeCircleMeasurements(
      centerPoint,
      edgePoint,
      distanceUnits,
    );
    const unitAbbrev = DISTANCE_UNIT_SYMBOLS[distanceUnits];

    this.tooltip = {
      position: mapCoords,
      text: formatCircleTooltip(radius, area, unitAbbrev),
    };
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

  /**
   * Get the current tooltip array for rendering.
   *
   * @returns Array containing the tooltip if one is active, empty array otherwise
   */
  override getTooltips(): Tooltip[] {
    return this.tooltip ? [this.tooltip] : [];
  }
}
