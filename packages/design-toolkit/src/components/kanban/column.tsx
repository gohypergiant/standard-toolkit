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

import { clsx } from '@accelint/design-foundation/lib/utils';
import { useColumnInteractions } from '../../hooks/kanban';
import styles from './styles.module.css';
import type { ReactElement } from 'react';
import type { KanbanColProps } from './types';

/**
 * KanbanColumn - Individual column that contains cards
 *
 * Handles drop target highlighting and card positioning.
 *
 * @param props - {@link KanbanColProps}
 * @param props.children - Column content (header, cards).
 * @param props.className - Optional CSS class name.
 * @param props.column - Column data.
 * @returns The rendered KanbanColumn component.
 *
 * @example
 * ```tsx
 * <KanbanColumn column={columnData}>
 *   <KanbanColumnHeader>...</KanbanColumnHeader>
 *   <KanbanColumnContent column={columnData}>...</KanbanColumnContent>
 * </KanbanColumn>
 * ```
 */
export function KanbanColumn({
  children,
  className,
  column,
  ...rest
}: KanbanColProps): ReactElement {
  const { ref, isActive, isHighlighted } = useColumnInteractions(column);

  return (
    <ol
      {...rest}
      data-focus-visible={isHighlighted || undefined}
      data-drop-target={isActive || undefined}
      className={clsx(styles.column, className)}
      ref={ref}
    >
      {children}
    </ol>
  );
}
