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

import { Point, type PointProps } from '../base-elements/point';
import styles from './styles.module.css';
import { useIsElapsed } from './use-is-elapsed';
import type { ReactElement } from 'react';

type BracketBaseProps = PointProps & {
  direction: 'open' | 'close';
};

function BracketBase({ direction, ...rest }: BracketBaseProps) {
  const isElapsed = useIsElapsed({ timeMs: rest.timeMs });
  const rotate = direction === 'open' ? '0' : '180';

  return (
    <Point
      className={styles['bracket-container']}
      data-rotate={rotate}
      data-elapsed={isElapsed || undefined}
      {...rest}
    >
      <div className={styles.bracket} />
    </Point>
  );
}

/**
 * Opening bracket marker at a specific timestamp, indicating the start of a grouped range.
 *
 * Pair with `GanttBracketClose`. Render inside a `GanttContentRow`.
 *
 * @example
 * ```tsx
 * <GanttContentRow>
 *   <GanttBracketOpen timeMs={group.startMs} />
 *   <GanttBlock startTimeMs={group.startMs} endTimeMs={group.endMs} />
 *   <GanttBracketClose timeMs={group.endMs} />
 * </GanttContentRow>
 * ```
 */
export function GanttBracketOpen(props: PointProps): ReactElement {
  return <BracketBase direction='open' {...props} />;
}

/**
 * Closing bracket marker at a specific timestamp, indicating the end of a grouped range.
 *
 * Pair with `GanttBracketOpen`. Render inside a `GanttContentRow`.
 *
 * @example
 * ```tsx
 * <GanttContentRow>
 *   <GanttBracketOpen timeMs={group.startMs} />
 *   <GanttBracketClose timeMs={group.endMs} color='critical' />
 * </GanttContentRow>
 * ```
 */
export function GanttBracketClose(props: PointProps): ReactElement {
  return <BracketBase direction='close' {...props} />;
}
