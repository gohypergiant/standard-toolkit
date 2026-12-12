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

import { GANTT_ROW_ELEMENT_HEIGHT_PX } from '../../constants';
import { Point, type PointProps } from '../base-elements/point';
import styles from './styles.module.css';
import { useIsElapsed } from './use-is-elapsed';
import type { PropsWithChildren, ReactElement } from 'react';

type GanttIconMarkerProps = PropsWithChildren<PointProps>;

/**
 * Point marker that displays a custom icon at a specific timestamp. Pass an icon element as `children`.
 *
 * Render inside a `GanttContentRow`.
 *
 * @example
 * ```tsx
 * <GanttContentRow>
 *   <GanttIconMarker timeMs={event.timeMs} color='critical'>
 *     <Icon>
 *       <Warning />
 *     </Icon>
 *   </GanttIconMarker>
 * </GanttContentRow>
 * ```
 */
export function GanttIconMarker({
  children,
  color = 'accent',
  ...rest
}: GanttIconMarkerProps): ReactElement {
  const isElapsed = useIsElapsed({ timeMs: rest.timeMs });

  return (
    <Point
      className={styles['marker-container']}
      data-height={GANTT_ROW_ELEMENT_HEIGHT_PX}
      data-elapsed={isElapsed || undefined}
      color={color}
      {...rest}
    >
      <span
        className={styles['marker-icon']}
        data-color={color}
        data-elapsed={isElapsed || undefined}
      >
        {children}
      </span>
    </Point>
  );
}
