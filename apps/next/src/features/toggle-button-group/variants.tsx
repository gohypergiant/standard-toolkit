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

import ZoomInIcon from '@accelint/icons/zoom-in';
import ZoomOutIcon from '@accelint/icons/zoom-out';
import ZoomToIcon from '@accelint/icons/zoom-to';
import type { ToggleButtonGroupProps } from '@accelint/design-toolkit/components/toggle-button-group/types';

export const OPTIONS: ToggleButtonGroupProps['options'] = [
  { value: 'zoom-in', label: 'Zoom in', icon: <ZoomInIcon /> },
  { value: 'zoom-out', label: 'Zoom out', icon: <ZoomOutIcon /> },
  { value: 'zoom-to', label: 'Zoom to', icon: <ZoomToIcon /> },
];

export const LABEL_ONLY_OPTIONS: ToggleButtonGroupProps['options'] = [
  { value: 'zoom-in', label: 'Zoom in' },
  { value: 'zoom-out', label: 'Zoom out' },
  { value: 'zoom-to', label: 'Zoom to' },
];

export const PARTIALLY_DISABLED_OPTIONS: ToggleButtonGroupProps['options'] = [
  { value: 'zoom-in', label: 'Zoom in', icon: <ZoomInIcon />, disabled: true },
  { value: 'zoom-out', label: 'Zoom out', icon: <ZoomOutIcon /> },
  { value: 'zoom-to', label: 'Zoom to', icon: <ZoomToIcon /> },
];

export const PROP_COMBOS: ToggleButtonGroupProps[] = [
  { options: OPTIONS },
  { options: OPTIONS, size: 'xsmall' },
  { options: OPTIONS, size: 'small' },
  { options: OPTIONS, size: 'large' },
  { options: OPTIONS, orientation: 'vertical' },
  { options: OPTIONS, defaultSelectedKeys: ['zoom-out'] },
  {
    options: OPTIONS,
    orientation: 'vertical',
    defaultSelectedKeys: ['zoom-out'],
  },
  {
    options: OPTIONS,
    selectionMode: 'multiple',
    defaultSelectedKeys: ['zoom-in', 'zoom-to'],
  },
  { options: OPTIONS, isIconOnly: true, defaultSelectedKeys: ['zoom-in'] },
  { options: LABEL_ONLY_OPTIONS, defaultSelectedKeys: ['zoom-to'] },
  { options: PARTIALLY_DISABLED_OPTIONS },
  { options: OPTIONS, isDisabled: true, defaultSelectedKeys: ['zoom-out'] },
];
