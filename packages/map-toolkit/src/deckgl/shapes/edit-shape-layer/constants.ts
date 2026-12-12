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

import { Keycode } from '@accelint/hotkey-manager';
import { ShapeFeatureType } from '../shared/types';
import type { CSSCursorType } from '@/map-cursor/types';
import type { EditMode } from './types';

// Re-export edit event type sets from shared constants
export {
  COMPLETION_EDIT_TYPES,
  CONTINUOUS_EDIT_TYPES,
} from '../shared/constants';

/**
 * Mode name for the map-mode integration
 */
export const EDIT_SHAPE_MODE = 'edit-shape';

/**
 * Identifier for the edit shape layer.
 * Used as the owner for map-mode/cursor and as the default layer ID.
 */
export const EDIT_SHAPE_LAYER_ID = 'edit-shape-layer';

/**
 * Cursor mapping for each edit mode
 */
export const EDIT_CURSOR_MAP: Record<EditMode, CSSCursorType> = {
  view: 'default',
  'bounding-transform': 'crosshair',
  'rectangle-transform': 'crosshair',
  'ellipse-transform': 'crosshair',
  'locked-bounding-transform': 'crosshair',
  'vertex-transform': 'crosshair',
  'circle-transform': 'crosshair',
  translate: 'crosshair',
  'point-translate': 'crosshair',
};

/**
 * Defaults for EditShapeLayer hotkeys.
 */
export const DEFAULT_HOTKEY_CONFIG: {
  panning: { code: typeof Keycode.Space };
} = {
  panning: { code: Keycode.Space },
};

/**
 * Maps shape types to the `properties.shape` value required by editable-layers modes.
 * - ResizeCircleMode requires `shape: 'Circle'`
 * - RectangleScaleMode (rectangle-transform) requires `shape: 'Rectangle'`
 * - EllipseScaleMode (ellipse-transform) requires `shape: 'Ellipse'`
 */
export const SHAPE_PROPERTY_MAP: Partial<Record<ShapeFeatureType, string>> = {
  [ShapeFeatureType.Circle]: 'Circle',
  [ShapeFeatureType.Rectangle]: 'Rectangle',
  [ShapeFeatureType.Ellipse]: 'Ellipse',
};
