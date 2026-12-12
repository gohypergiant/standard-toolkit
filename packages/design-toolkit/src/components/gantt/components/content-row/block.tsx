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

import { clsx } from '@accelint/design-foundation/lib/utils';
import { Range, type RangeProps } from '../base-elements/range';
import styles from './styles.module.css';
import { useElapsedPercentage } from './use-elapsed-percentage';
import type { ReactElement } from 'react';

/**
 * Time-range element rendered as a filled bar on the timeline. Supports elapsed-percentage styling and child content.
 *
 * The elapsed portion (relative to the Gantt's `currentTimeMs`) is exposed via
 * `data-elapsed-pct` for styling. Render inside a `GanttContentRow`.
 *
 * @example
 * ```tsx
 * <GanttContentRow>
 *   <GanttBlock startTimeMs={task.startMs} endTimeMs={task.endMs} color='serious'>
 *     {task.name}
 *   </GanttBlock>
 * </GanttContentRow>
 * ```
 */
export function GanttBlock({
  children,
  startTimeMs,
  endTimeMs,
  className,
  ...rest
}: RangeProps): ReactElement {
  const elapsedPct = useElapsedPercentage({
    startMs: startTimeMs,
    endMs: endTimeMs,
  });

  return (
    <Range
      {...rest}
      startTimeMs={startTimeMs}
      endTimeMs={endTimeMs}
      className={clsx(styles['row-block'], className)}
      data-elapsed-pct={elapsedPct}
    >
      {children}
    </Range>
  );
}
