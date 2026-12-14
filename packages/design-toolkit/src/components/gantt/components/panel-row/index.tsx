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

import { useGanttContext } from '../../context';
import styles from './styles.module.css';
import type { PropsWithChildren, ReactElement } from 'react';

/**
 * Row wrapper for the panel side, typically containing a row label. Paired 1:1 with `GanttContentRow`.
 *
 * Renders as a list item with the Gantt's `rowHeightPx`. Render as a direct
 * child of `GanttPanelContainer` so the virtualizer can position it.
 *
 * @example
 * ```tsx
 * <GanttPanelContainer>
 *   {rows.map((row) => (
 *     <GanttPanelRow key={row.id}>{row.name}</GanttPanelRow>
 *   ))}
 * </GanttPanelContainer>
 * ```
 */
export function GanttPanelRow({
  children,
  ...rest
}: PropsWithChildren): ReactElement {
  const { rowHeightPx } = useGanttContext();

  return (
    // biome-ignore lint/a11y/useSemanticElements: <parent div role list>
    <div
      className={styles.row}
      role='listitem'
      data-height={rowHeightPx}
      // spread props, including virtualizer-augmented style prop, if used
      {...rest}
    >
      {children}
    </div>
  );
}
