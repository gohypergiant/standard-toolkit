// __private-exports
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
  Children,
  type ComponentProps,
  type PropsWithChildren,
  type ReactElement,
} from 'react';
import { useGanttContext } from '@/components/gantt/context';
import { useRootElementHeight } from '@/components/gantt/hooks/use-root-element-height';
import { useTotalDataRegionThresholds } from '@/components/gantt/hooks/use-total-data-region-thresholds';
import { GANTT_HEADER_HEIGHT_PX } from '../../constants';
import { useTemporalDataContext } from '../../context/temporal-data';
import styles from './styles.module.css';
import { useRenderedRows } from './use-rendered-rows';
import { useScrollSync } from './use-scroll-sync';

type RowsVirtualizerRootProps = ComponentProps<'div'>;

function RowsVirtualizerRoot({
  children,
  role,
  ...rest
}: RowsVirtualizerRootProps) {
  const rootElementHeight = useRootElementHeight();

  const { height, renderedRows } = useRenderedRows({
    children,
    heightPx: rootElementHeight - GANTT_HEADER_HEIGHT_PX,
  });

  return (
    <div
      className={styles.container}
      data-height={rootElementHeight - GANTT_HEADER_HEIGHT_PX}
      {...rest}
    >
      <div
        className={styles['inner-container']}
        data-height={height}
        role={role}
      >
        {renderedRows}
      </div>
    </div>
  );
}

/**
 * Virtualizes the content-side rows and sizes them to the full timeline width.
 *
 * Also drives threshold notifications for the content area and restores the
 * horizontal scroll position when the data bounds or timescale change. Must be
 * rendered inside a `Gantt`.
 *
 * @example
 * ```tsx
 * <ContentRowsVirtualizer>
 *   {rows.map((row) => (
 *     <GanttContentRow key={row.id}>{row.elements}</GanttContentRow>
 *   ))}
 * </ContentRowsVirtualizer>
 * ```
 */
export function ContentRowsVirtualizer({
  children,
}: PropsWithChildren): ReactElement {
  const { ganttContentElement } = useGanttContext();
  const { totalBounds, msPerPx } = useTemporalDataContext();

  const width = (totalBounds.endMs - totalBounds.startMs) / msPerPx;

  useTotalDataRegionThresholds({
    totalRowsCount: Children.count(children),
    verticalScrollElement: ganttContentElement,
  });

  useScrollSync({
    horizontalScrollElement: ganttContentElement,
  });

  return (
    <RowsVirtualizerRoot data-width={width}>{children}</RowsVirtualizerRoot>
  );
}

/**
 * Virtualizes the panel-side rows, exposing them as an accessible list.
 *
 * Must be rendered inside a `Gantt`.
 *
 * @example
 * ```tsx
 * <PanelRowsVirtualizer>
 *   {rows.map((row) => (
 *     <GanttPanelRow key={row.id}>{row.name}</GanttPanelRow>
 *   ))}
 * </PanelRowsVirtualizer>
 * ```
 */
export function PanelRowsVirtualizer({
  children,
}: PropsWithChildren): ReactElement {
  return <RowsVirtualizerRoot role='list'>{children}</RowsVirtualizerRoot>;
}
