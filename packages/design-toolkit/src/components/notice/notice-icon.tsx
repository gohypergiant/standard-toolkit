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

import 'client-only';

import Information from '@accelint/icons/information';
import Problem from '@accelint/icons/problem';
import Success from '@accelint/icons/success';
import Warning from '@accelint/icons/warning';
import { Icon } from '../icon';
import type { ReactElement } from 'react';
import type { NoticeIconProps } from './types';

/**
 * NoticeIcon - Color-mapped icon for Notice components
 *
 * Automatically renders the appropriate icon based on color variant:
 * - info/advisory: Information icon
 * - normal: Success icon
 * - serious: Warning icon
 * - critical: Problem icon
 *
 * @example
 * ```tsx
 * <NoticeIcon color="serious" size="small" />
 * ```
 *
 * @param props - {@link NoticeIconProps}
 * @param props.color - Color variant determining which icon to display.
 * @param props.size - Size of the icon.
 * @returns The rendered NoticeIcon component.
 */
export function NoticeIcon({
  color = 'info',
  size,
}: NoticeIconProps): ReactElement {
  return (
    <Icon size={size === 'small' ? 'medium' : 'large'}>
      {color === 'info' && <Information />}
      {color === 'advisory' && <Information />}
      {color === 'normal' && <Success />}
      {color === 'serious' && <Warning />}
      {color === 'critical' && <Problem />}
    </Icon>
  );
}
