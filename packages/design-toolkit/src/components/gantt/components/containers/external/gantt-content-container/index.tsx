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

import { CurrentTime } from '@/components/gantt/components/current-time';
import { ContentHeader } from '@/components/gantt/components/header';
import { ContentRowsVirtualizer } from '@/components/gantt/components/rows-virtualizer';
import { Timeline } from '@/components/gantt/components/timeline';
import { useGanttContext } from '@/components/gantt/context';
import { useTemporalDataContext } from '@/components/gantt/context/temporal-data';
import { useHorizontalScrollUpdate } from '@/components/gantt/hooks/use-horizontal-scroll-update';
import styles from '../styles.module.css';
import type { PropsWithChildren, ReactElement } from 'react';

/**
 * Scrollable content area of the Gantt chart containing the timeline header and virtualized content rows.
 *
 * Horizontal scrolling here drives the timeline position. Render one
 * `GanttContentRow` per row, in the same order as the `GanttPanelRow`s in
 * `GanttPanelContainer`.
 *
 * @example
 * ```tsx
 * <GanttContentContainer>
 *   {rows.map((row) => (
 *     <GanttContentRow key={row.id}>
 *       <GanttBlock startTimeMs={row.startMs} endTimeMs={row.endMs} />
 *     </GanttContentRow>
 *   ))}
 * </GanttContentContainer>
 * ```
 */
export function GanttContentContainer({
  children,
}: PropsWithChildren): ReactElement {
  const { assignGanttContentElementRef } = useGanttContext();
  const { currentTimeMs } = useTemporalDataContext();
  const { onScroll } = useHorizontalScrollUpdate();

  return (
    <div
      ref={assignGanttContentElementRef}
      className={styles['gantt-content']}
      onScroll={onScroll}
    >
      <ContentHeader>
        {currentTimeMs && <CurrentTime currentTimeMs={currentTimeMs} />}
        <Timeline />
      </ContentHeader>
      <ContentRowsVirtualizer>{children}</ContentRowsVirtualizer>
    </div>
  );
}
