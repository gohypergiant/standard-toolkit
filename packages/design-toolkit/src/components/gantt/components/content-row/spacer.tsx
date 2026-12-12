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

import { Range, type RangeProps } from '../base-elements/range';
import styles from './styles.module.css';
import { useElapsedPercentage } from './use-elapsed-percentage';
import type { ReactElement } from 'react';

/** Props for the GanttSpacer component. Inherits RangeProps except className. */
export type GanttSpacerProps = Omit<RangeProps, 'className'>;

/**
 * Time-range connector line between visible elements on the timeline.
 *
 * Render inside a `GanttContentRow`, typically between two blocks or markers.
 *
 * @example
 * ```tsx
 * <GanttContentRow>
 *   <GanttBlock startTimeMs={firstStartMs} endTimeMs={firstEndMs} />
 *   <GanttSpacer startTimeMs={firstEndMs} endTimeMs={secondStartMs} />
 *   <GanttBlock startTimeMs={secondStartMs} endTimeMs={secondEndMs} />
 * </GanttContentRow>
 * ```
 */
export function GanttSpacer(props: GanttSpacerProps): ReactElement {
  const elapsedPct = useElapsedPercentage({
    startMs: props.startTimeMs,
    endMs: props.endTimeMs,
  });

  return (
    <Range
      {...props}
      className={styles['row-spacer']}
      data-elapsed-pct={elapsedPct}
    />
  );
}
