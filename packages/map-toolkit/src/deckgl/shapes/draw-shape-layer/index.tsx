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

import { type ReactElement, useContext, useEffect } from 'react';
import { MapContext } from '../../base-map/provider';
import {
  DEFAULT_TENTATIVE_COLORS,
  EMPTY_FEATURE_COLLECTION,
} from '../shared/constants';
import { useShiftZoomDisable } from '../shared/hooks/use-shift-zoom-disable';
import { getDefaultEditableLayerProps } from '../shared/utils/layer-config';
import { DRAW_SHAPE_LAYER_ID } from './constants';
import { getModeInstance } from './modes';
import {
  cancelDrawingFromLayer,
  completeDrawingFromLayer,
  drawStore,
  setDrawDistanceUnit,
} from './store';
import type {
  EditAction,
  FeatureCollection,
} from '@deck.gl-community/editable-layers';
import type { DrawShapeLayerProps } from './types';
import './fiber';

/**
 * DrawShapeLayer - A React component for drawing shapes on the map.
 *
 * This component wraps the EditableGeoJsonLayer from @deck.gl-community/editable-layers
 * and integrates with the map-mode and map-cursor systems for proper coordination.
 *
 * Key features:
 * - Renders only when actively drawing (returns null otherwise)
 * - Uses cached mode instances to prevent deck.gl assertion errors
 * - Integrates with the drawing store for state management
 * - Protected drawing mode (rejects mode change requests while drawing)
 * - Distance/area tooltips during drawing
 *
 * ## Fiber Registration
 * Unlike `DisplayShapeLayer` (a deck.gl layer class), `DrawShapeLayer` is a React
 * component that handles its own fiber registration internally. You do **not** need to
 * import `draw-shape-layer/fiber` — but you **do** still need to import
 * `display-shape-layer/fiber` if you use `<displayShapeLayer>` in the same tree.
 *
 * @example
 * ```tsx
 * function Map({ mapId }) {
 *   return (
 *     <BaseMap id={mapId}>
 *       <displayShapeLayer data={shapes} mapId={mapId} />
 *       <DrawShapeLayer mapId={mapId} />
 *     </BaseMap>
 *   );
 * }
 * ```
 */
export function DrawShapeLayer({
  id = DRAW_SHAPE_LAYER_ID,
  mapId,
  unit,
}: DrawShapeLayerProps): ReactElement | null {
  // Get mapId from context if not provided
  const contextId = useContext(MapContext);
  const actualMapId = mapId ?? contextId;

  if (!actualMapId) {
    throw new Error(
      'DrawShapeLayer requires either a mapId prop or to be used within a MapProvider',
    );
  }

  // Subscribe to drawing state using the v2 store API
  const { state: drawingState } = drawStore.use(actualMapId);

  // Sync the unit prop to the draw store so convertFeatureToShape
  // can compute circle properties in the correct distance unit.
  useEffect(() => {
    setDrawDistanceUnit(actualMapId, unit ?? null);

    return () => {
      setDrawDistanceUnit(actualMapId, null);
    };
  }, [actualMapId, unit]);

  const activeShapeType = drawingState?.activeShapeType ?? null;

  // Disable zoom while Shift is held during rectangle drawing
  // This prevents boxZoom (Shift+drag) from interfering with Shift-to-square constraint
  useShiftZoomDisable(actualMapId, activeShapeType === 'Rectangle');

  // If not drawing, return null (don't render the editable layer)
  if (!activeShapeType) {
    return null;
  }

  const styleDefaults = drawingState?.styleDefaults ?? null;

  // Get the cached mode instance
  const mode = getModeInstance(activeShapeType);

  // Handle edit events from EditableGeoJsonLayer
  const handleEdit = ({
    updatedData,
    editType,
  }: EditAction<FeatureCollection>) => {
    // Only process addFeature (drawing complete) and cancelFeature (ESC pressed)
    if (editType === 'addFeature') {
      const feature = updatedData.features.at(-1);
      if (feature) {
        // Type assertion: editable-layers Feature type differs slightly from geojson Feature
        // but they are structurally compatible for our conversion purposes
        completeDrawingFromLayer(
          actualMapId,
          feature as Parameters<typeof completeDrawingFromLayer>[1],
        );
      }
    } else if (editType === 'cancelFeature') {
      cancelDrawingFromLayer(actualMapId);
    }
    // Ignore other edit types during drawing (tentative updates, etc.)
  };

  // Get colors from style defaults or use tentative defaults
  const fillColor = styleDefaults?.fillColor ?? DEFAULT_TENTATIVE_COLORS.fill;
  const lineColor = styleDefaults?.lineColor ?? DEFAULT_TENTATIVE_COLORS.line;

  return (
    <editableGeoJsonLayer
      id={id}
      data={EMPTY_FEATURE_COLLECTION}
      mode={mode}
      selectedFeatureIndexes={[]}
      onEdit={handleEdit}
      getTentativeFillColor={fillColor}
      getTentativeLineColor={lineColor}
      {...getDefaultEditableLayerProps(unit)}
    />
  );
}
